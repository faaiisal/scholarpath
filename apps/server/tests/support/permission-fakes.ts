import type { ClientSession } from "mongodb";

import type { Account, Role } from "../../src/auth/account.js";
import {
  AuditPersistenceError,
  type AccountLookup,
  type AdminPermissionAssignment,
  type AssignmentRepository,
  type AuditLogEntryInput,
  type AuditLogRepository,
  type RevokeAssignmentInput,
  type TransactionRunner,
  type UpsertAssignmentInput,
} from "../../src/permissions/assignment.js";

export function fakeAccount(
  id: string,
  role: Role,
  accountStatus = "active"
): Account {
  return {
    id,
    email: `${id}@example.test`,
    name: id,
    emailVerified: true,
    role,
    accountStatus: accountStatus as Account["accountStatus"],
  };
}

export class MemoryAssignmentRepository implements AssignmentRepository {
  private readonly rows = new Map<string, AdminPermissionAssignment>();
  private counter = 0;

  private key(userId: string, permission: string): string {
    return `${userId}\u0000${permission}`;
  }

  async findOne(userId: string, permission: string) {
    return this.rows.get(this.key(userId, permission)) ?? null;
  }

  async findActive(userId: string, permission: string) {
    const row = await this.findOne(userId, permission);
    return row && row.revokedAt === null ? row : null;
  }

  async listActiveByUser(userId: string) {
    return [...this.rows.values()]
      .filter((row) => row.userId === userId && row.revokedAt === null)
      .sort((a, b) => a.permission.localeCompare(b.permission));
  }

  async upsertActive(input: UpsertAssignmentInput) {
    const key = this.key(input.userId, input.permission);
    const existing = this.rows.get(key);
    const row: AdminPermissionAssignment = {
      id: existing?.id ?? `assignment_${++this.counter}`,
      userId: input.userId,
      permission: input.permission,
      grantedBy: input.grantedBy,
      grantedAt: input.grantedAt,
      revokedAt: null,
      revokedBy: null,
      reason: input.reason,
      createdAt: existing?.createdAt ?? input.grantedAt,
      updatedAt: input.grantedAt,
    };
    this.rows.set(key, row);
    return row;
  }

  async revoke(input: RevokeAssignmentInput) {
    const key = this.key(input.userId, input.permission);
    const existing = this.rows.get(key);
    if (!existing || existing.revokedAt !== null) return null;
    const row: AdminPermissionAssignment = {
      ...existing,
      revokedAt: input.revokedAt,
      revokedBy: input.revokedBy,
      reason: input.reason,
      updatedAt: input.revokedAt,
    };
    this.rows.set(key, row);
    return row;
  }

  // Used by the fake transaction runner to roll back a simulated transaction.
  snapshot(): AdminPermissionAssignment[] {
    return structuredClone([...this.rows.values()]);
  }

  restore(snapshot: AdminPermissionAssignment[]): void {
    this.rows.clear();
    for (const row of snapshot) {
      this.rows.set(this.key(row.userId, row.permission), structuredClone(row));
    }
  }
}

export class MemoryAuditRepository implements AuditLogRepository {
  readonly entries: AuditLogEntryInput[] = [];
  failNextAppend = false;

  async append(entry: AuditLogEntryInput): Promise<void> {
    if (this.failNextAppend) {
      this.failNextAppend = false;
      throw new AuditPersistenceError();
    }
    this.entries.push(structuredClone(entry));
  }

  snapshot(): AuditLogEntryInput[] {
    return structuredClone(this.entries);
  }

  restore(snapshot: AuditLogEntryInput[]): void {
    this.entries.length = 0;
    this.entries.push(...structuredClone(snapshot));
  }
}

export class TestTransactionRunner implements TransactionRunner {
  // "fail-before" simulates a server without transaction support.
  // "fail-commit" simulates a commit failure after callback writes.
  mode: "ok" | "fail-before" | "fail-commit" = "ok";

  constructor(
    private readonly assignments: MemoryAssignmentRepository,
    private readonly audit: MemoryAuditRepository
  ) {}

  async run<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
    if (this.mode === "fail-before") {
      throw new Error("transactions unavailable");
    }

    const assignmentSnapshot = this.assignments.snapshot();
    const auditSnapshot = this.audit.snapshot();

    try {
      const result = await fn({} as ClientSession);
      if (this.mode === "fail-commit") {
        throw new Error("transaction commit failed");
      }
      return result;
    } catch (err) {
      this.assignments.restore(assignmentSnapshot);
      this.audit.restore(auditSnapshot);
      throw err;
    }
  }
}

export class MemoryAccountLookup implements AccountLookup {
  private readonly users = new Map<
    string,
    { id: string; role: Role; accountStatus: string }
  >();

  set(user: { id: string; role: Role; accountStatus: string }): void {
    this.users.set(user.id, { ...user });
  }

  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
}
