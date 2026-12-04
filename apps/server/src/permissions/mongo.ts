import {
  MongoServerError,
  ObjectId,
  type ClientSession,
  type Db,
  type Document,
} from "mongodb";

import { isAccountStatus, isRole, parseAccount } from "../auth/account.js";
import type { Auth } from "../auth/auth.js";
import type { Logger } from "../utils/logger.js";
import type {
  AccountLookup,
  AccountState,
  TransactionalAccountLookup,
} from "./assignment.js";
import { isPermission, type Permission } from "./registry.js";

export const ASSIGNMENT_COLLECTION = "adminPermissionAssignment";
export const AUDIT_COLLECTION = "auditLog";
export const USER_COLLECTION = "user";

interface AssignmentDocument extends Document {
  userId: string;
  permission: string;
  grantedBy: string;
  grantedAt: Date;
  revokedAt: Date | null;
  revokedBy: string | null;
  reason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function toPermission(value: string): Permission {
  if (!isPermission(value)) {
    // Stored data must never silently become an authorization grant.
    throw new Error(`Corrupt permission assignment value: ${value}`);
  }
  return value;
}

function mapAssignment(doc: AssignmentDocument) {
  return {
    id: String(doc._id),
    userId: doc.userId,
    permission: toPermission(doc.permission),
    grantedBy: doc.grantedBy,
    grantedAt: doc.grantedAt,
    revokedAt: doc.revokedAt,
    revokedBy: doc.revokedBy,
    reason: doc.reason,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function isDuplicateKeyError(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === 11000;
}

export class MongoAssignmentRepository {
  private readonly collection;

  constructor(db: Db) {
    this.collection = db.collection<AssignmentDocument>(ASSIGNMENT_COLLECTION);
  }

  async findOne(userId: string, permission: Permission, session?: ClientSession) {
    const doc = await this.collection.findOne(
      { userId, permission },
      { session }
    );
    return doc ? mapAssignment(doc) : null;
  }

  async findActive(userId: string, permission: Permission, session?: ClientSession) {
    const doc = await this.collection.findOne(
      { userId, permission, revokedAt: null },
      { session }
    );
    return doc ? mapAssignment(doc) : null;
  }

  async listActiveByUser(userId: string, session?: ClientSession) {
    const docs = await this.collection
      .find({ userId, revokedAt: null }, { session })
      .sort({ permission: 1 })
      .toArray();
    return docs.map(mapAssignment);
  }

  async upsertActive(
    input: {
      userId: string;
      permission: Permission;
      grantedBy: string;
      grantedAt: Date;
      reason: string;
    },
    session?: ClientSession
  ) {
    const { userId, permission, grantedBy, grantedAt, reason } = input;
    const now = grantedAt;

    try {
      const doc = await this.collection.findOneAndUpdate(
        { userId, permission },
        {
          $set: {
            permission,
            grantedBy,
            grantedAt: now,
            revokedAt: null,
            revokedBy: null,
            reason,
            updatedAt: now,
          },
          $setOnInsert: { userId, createdAt: now },
        },
        { upsert: true, returnDocument: "after", session }
      );

      if (!doc) {
        throw new Error("Permission assignment upsert returned no document.");
      }
      return mapAssignment(doc);
    } catch (err) {
      // Two concurrent grants of the same permission can race on the unique
      // index. Re-read the winner instead of reporting a duplicate mutation.
      if (isDuplicateKeyError(err)) {
        const existing = await this.findOne(userId, permission, session);
        if (existing) return existing;
      }
      throw err;
    }
  }

  async revoke(
    input: {
      userId: string;
      permission: Permission;
      revokedBy: string;
      revokedAt: Date;
      reason: string;
    },
    session?: ClientSession
  ) {
    const { userId, permission, revokedBy, revokedAt, reason } = input;
    const doc = await this.collection.findOneAndUpdate(
      { userId, permission, revokedAt: null },
      {
        $set: {
          revokedAt,
          revokedBy,
          reason,
          updatedAt: revokedAt,
        },
      },
      { returnDocument: "after", session }
    );
    return doc ? mapAssignment(doc) : null;
  }
}

export class MongoAuditLogRepository {
  private readonly collection;

  constructor(db: Db) {
    this.collection = db.collection<Document>(AUDIT_COLLECTION);
  }

  // Append-only: this repository intentionally exposes no update or delete.
  async append(entry: Document, session?: ClientSession): Promise<void> {
    await this.collection.insertOne({ ...entry }, { session });
  }
}

// All assignment changes and their audit record run in one MongoDB
// transaction. If transactions are unavailable, the first operation fails and
// the callback never reports success. There is no non-transactional fallback.
export class MongoTransactionRunner {
  constructor(private readonly db: Db) {}

  run<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
    return this.db.client.withSession((session) =>
      session.withTransaction(() => fn(session), {
        // Snapshot reads make the revalidation, assignment write, and audit
        // insert observe one consistent view. Majority writes ensure the
        // committed audit record is durable before success is reported.
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      })
    );
  }
}

// Reads Better Auth's `user` document with the mutation's ClientSession so a
// demotion or status change committed before the transaction snapshot is
// observed before any assignment write.
export function createMongoTransactionalAccountLookup(
  db: Db
): TransactionalAccountLookup {
  const users = db.collection<Document>(USER_COLLECTION);

  return {
    async findByIdInTransaction(userId, session): Promise<AccountState | null> {
      const candidateFilters: Document[] = [];
      if (ObjectId.isValid(userId)) {
        candidateFilters.push({ _id: new ObjectId(userId) });
      }
      candidateFilters.push({ id: userId });

      let user: Document | null = null;
      for (const filter of candidateFilters) {
        user = await users.findOne(filter, { session });
        if (user) break;
      }
      if (!user) return null;

      const role = user.role;
      const accountStatus = user.accountStatus;
      if (!isRole(role) || !isAccountStatus(accountStatus)) return null;
      return { role, accountStatus };
    },
  };
}

// Resolves the target account through the same Better Auth adapter that owns
// the `user` collection. No role or status is taken from request input.
export function createAuthAccountLookup(auth: Auth): AccountLookup {
  return {
    async findById(userId: string) {
      const ctx = await auth.$context;
      const user = await ctx.internalAdapter.findUserById(userId);
      if (!user) return null;

      const parsed = parseAccount(user);
      if (parsed) {
        return {
          id: parsed.id,
          role: parsed.role,
          accountStatus: parsed.accountStatus,
        };
      }

      // Better Auth exposes `id`; the raw adapter document may expose `_id`.
      // Accept either, but never infer role or status.
      const record = user as unknown as Record<string, unknown>;
      const id =
        typeof record.id === "string"
          ? record.id
          : record._id !== undefined
            ? String(record._id)
            : null;
      if (
        !id ||
        typeof record.role !== "string" ||
        typeof record.accountStatus !== "string"
      ) {
        return null;
      }
      return {
        id,
        role: record.role as "applicant" | "admin" | "super_admin",
        accountStatus: record.accountStatus,
      };
    },
  };
}

export async function ensurePermissionIndexes(
  db: Db,
  logger: Logger
): Promise<void> {
  const assignments = db.collection(ASSIGNMENT_COLLECTION);
  await assignments.createIndex(
    { userId: 1, permission: 1 },
    { unique: true, name: "uniq_user_permission" }
  );
  await assignments.createIndex(
    { userId: 1, revokedAt: 1 },
    { name: "user_active_assignments" }
  );
  await assignments.createIndex(
    { permission: 1, revokedAt: 1 },
    { name: "permission_active_assignments" }
  );

  const audit = db.collection<Document>(AUDIT_COLLECTION);
  await audit.createIndex({ createdAt: -1 }, { name: "audit_recent" });
  await audit.createIndex(
    { actorId: 1, createdAt: -1 },
    { name: "audit_actor_recent" }
  );
  await audit.createIndex(
    { targetType: 1, targetId: 1, createdAt: -1 },
    { name: "audit_target_recent" }
  );
  await audit.createIndex(
    { action: 1, createdAt: -1 },
    { name: "audit_action_recent" }
  );

  logger.info("permission_indexes_ready");
}
