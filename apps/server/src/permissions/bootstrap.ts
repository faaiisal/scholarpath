import { MongoServerError, ObjectId, type ClientSession, type Db, type Document } from "mongodb";

import { parseAccount, type Account } from "../auth/account.js";
import type { Logger } from "../utils/logger.js";
import type { AuditLogRepository, TransactionRunner } from "./assignment.js";

const USER_COLLECTION = "user";
const LOCK_COLLECTION = "superAdminBootstrapLock";
const LOCK_ID = "singleton";

export class BootstrapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BootstrapError";
  }
}

export interface BootstrapPreview {
  found: boolean;
  userId?: string;
  emailVerified?: boolean;
  accountStatus?: string;
  currentRole?: string;
  superAdminExists: boolean;
  lockExists: boolean;
  eligible: boolean;
  reason?: string;
}

export interface BootstrapResult {
  userId: string;
  previousRole: string;
}

export interface SuperAdminBootstrapService {
  preview(email: string): Promise<BootstrapPreview>;
  promote(email: string): Promise<BootstrapResult>;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function accountFromDocument(doc: Document | null): Account | null {
  if (!doc) return null;
  const id = doc._id instanceof ObjectId ? doc._id.toHexString() : String(doc._id);
  return parseAccount({ ...doc, id });
}

function isDuplicateKeyError(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === 11000;
}

// The bootstrap is a trusted operator action. It intentionally reads and
// writes the Better Auth `user` collection directly so the role change and its
// audit record can share one MongoDB transaction session. The Better Auth
// adapter does not expose a session-aware update API, so this is the safe
// atomic alternative; all role/status validation still uses parseAccount().
export function createSuperAdminBootstrapService({
  db,
  audit,
  transactions,
  logger,
}: {
  db: Db;
  audit: AuditLogRepository;
  transactions: TransactionRunner;
  logger: Logger;
}): SuperAdminBootstrapService {
  const users = db.collection<Document>(USER_COLLECTION);
  const locks = db.collection<{ _id: string; createdAt: Date; actor: string }>(
    LOCK_COLLECTION
  );

  return {
    async preview(email: string): Promise<BootstrapPreview> {
      const normalized = normalizeEmail(email);
      if (!normalized) throw new BootstrapError("An email address is required.");

      const lock = await locks.findOne({ _id: LOCK_ID });
      const superAdminCount = await users.countDocuments({ role: "super_admin" });
      const doc = await users.findOne({ email: normalized });
      const account = accountFromDocument(doc);

      const base: BootstrapPreview = {
        found: account !== null,
        superAdminExists: superAdminCount > 0,
        lockExists: lock !== null,
        eligible: false,
      };
      if (!account) return { ...base, reason: "Account not found." };
      if (lock || superAdminCount > 0) {
        return { ...base, reason: "Bootstrap is already complete or locked." };
      }
      if (!account.emailVerified) {
        return { ...base, reason: "Email address is not verified." };
      }
      if (account.accountStatus !== "active") {
        return { ...base, reason: "Account is not active." };
      }

      return {
        ...base,
        userId: account.id,
        emailVerified: account.emailVerified,
        accountStatus: account.accountStatus,
        currentRole: account.role,
        eligible: true,
      };
    },

    async promote(email: string): Promise<BootstrapResult> {
      const normalized = normalizeEmail(email);
      if (!normalized) throw new BootstrapError("An email address is required.");

      try {
        return await transactions.run(async (session: ClientSession) => {
          // The singleton lock makes concurrent bootstrap attempts fail closed.
          await locks.insertOne(
            { _id: LOCK_ID, createdAt: new Date(), actor: "cli" },
            { session }
          );

          const existingCount = await users.countDocuments(
            { role: "super_admin" },
            { session }
          );
          if (existingCount > 0) {
            throw new BootstrapError("A Super Admin already exists.");
          }

          const doc = await users.findOne({ email: normalized }, { session });
          const account = accountFromDocument(doc);
          if (!account) throw new BootstrapError("Account not found.");
          if (!account.emailVerified) {
            throw new BootstrapError("Email address is not verified.");
          }
          if (account.accountStatus !== "active") {
            throw new BootstrapError("Account is not active.");
          }

          const now = new Date();
          const result = await users.updateOne(
            { _id: new ObjectId(account.id), role: { $ne: "super_admin" } },
            { $set: { role: "super_admin", updatedAt: now } },
            { session }
          );
          if (result.modifiedCount !== 1) {
            throw new BootstrapError("Account could not be promoted.");
          }

          await audit.append(
            {
              actorId: "cli:super-admin-bootstrap",
              actorRole: "system",
              actorPermissions: [],
              action: "super_admin.bootstrap",
              targetType: "user",
              targetId: account.id,
              outcome: "success",
              reason: "One-time Super Admin bootstrap",
              metadata: { previousRole: account.role },
              createdAt: now,
            },
            session
          );

          logger.info("super_admin_bootstrap_success", {
            userId: account.id,
            previousRole: account.role,
          });
          return { userId: account.id, previousRole: account.role };
        });
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          throw new BootstrapError("Super Admin bootstrap is already locked.");
        }
        if (err instanceof BootstrapError) throw err;
        logger.error("super_admin_bootstrap_failed", {
          error: err instanceof Error ? err.name : "unknown",
        });
        throw new BootstrapError("Super Admin bootstrap failed safely; no change was applied.");
      }
    },
  };
}
