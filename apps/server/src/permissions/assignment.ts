import type { ClientSession } from "mongodb";
import type { AccountStatus, Role } from "../auth/account.js";
import type { Permission } from "./registry.js";

// A single row per (userId, permission). Revocation is soft: the row remains
// for lookup history, while auditLog contains the immutable action history.
export interface AdminPermissionAssignment {
  readonly id: string;
  readonly userId: string;
  readonly permission: Permission;
  readonly grantedBy: string;
  readonly grantedAt: Date;
  readonly revokedAt: Date | null;
  readonly revokedBy: string | null;
  readonly reason: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface UpsertAssignmentInput {
  userId: string;
  permission: Permission;
  grantedBy: string;
  grantedAt: Date;
  reason: string;
}

export interface RevokeAssignmentInput {
  userId: string;
  permission: Permission;
  revokedBy: string;
  revokedAt: Date;
  reason: string;
}

export interface AssignmentRepository {
  findOne(
    userId: string,
    permission: Permission,
    session?: ClientSession
  ): Promise<AdminPermissionAssignment | null>;

  findActive(
    userId: string,
    permission: Permission,
    session?: ClientSession
  ): Promise<AdminPermissionAssignment | null>;

  listActiveByUser(
    userId: string,
    session?: ClientSession
  ): Promise<AdminPermissionAssignment[]>;

  // Idempotent by (userId, permission). If a revoked row exists it is
  // reactivated in place; no duplicate row is created.
  upsertActive(
    input: UpsertAssignmentInput,
    session?: ClientSession
  ): Promise<AdminPermissionAssignment>;

  // Returns null when there is no active assignment to revoke.
  revoke(
    input: RevokeAssignmentInput,
    session?: ClientSession
  ): Promise<AdminPermissionAssignment | null>;
}

export type AuditAction =
  | "permission.grant"
  | "permission.revoke"
  | "permission.grant.denied"
  | "permission.revoke.denied"
  | "applicant_data.read"
  | "applicant_data.update"
  | "super_admin.bootstrap"
  | "admin.promote";

export type AuditOutcome = "success" | "denied" | "failure";

export interface AuditLogEntryInput {
  actorId: string;
  actorRole: Role | "system";
  actorPermissions: Permission[];
  action: AuditAction;
  targetType: "user" | "permission_assignment" | "applicant_record";
  targetId: string;
  permission?: Permission;
  outcome: AuditOutcome;
  reason?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface AuditLogRepository {
  append(entry: AuditLogEntryInput, session?: ClientSession): Promise<void>;
}

// Thrown by the audit repository when the record cannot be persisted. The
// permission service converts this into a failed mutation, never a success.
export class AuditPersistenceError extends Error {
  constructor(message = "Audit record could not be persisted.") {
    super(message);
    this.name = "AuditPersistenceError";
  }
}

// All permission assignment writes and their audit record must run inside the
// callback. The production implementation uses a MongoDB transaction.
export interface TransactionRunner {
  run<T>(fn: (session: ClientSession) => Promise<T>): Promise<T>;
}

export interface AccountState {
  role: Role;
  accountStatus: AccountStatus;
}

export interface AccountLookup {
  findById(userId: string): Promise<{
    id: string;
    role: Role;
    accountStatus: string;
  } | null>;
}

// Reads target eligibility from the database using the same ClientSession as
// the assignment mutation and audit insert. This closes the gap where a
// target could be suspended or demoted after pre-transaction validation.
export interface TransactionalAccountLookup {
  findByIdInTransaction(
    userId: string,
    session: ClientSession
  ): Promise<AccountState | null>;
}
