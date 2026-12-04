import type { ClientSession } from "mongodb";
import type { Account } from "../auth/account.js";
import type { Logger } from "../utils/logger.js";
import {
  AuditPersistenceError,
  type AccountLookup,
  type AdminPermissionAssignment,
  type AssignmentRepository,
  type AuditLogRepository,
  type TransactionRunner,
  type TransactionalAccountLookup,
} from "./assignment.js";
import {
  isPermission,
  PERMISSIONS,
  PERMISSION_REGISTRY,
  type Permission,
} from "./registry.js";

// Every permission a super admin implicitly holds, except the restricted
// sensitive-content marker. Used only as an audit snapshot.
const SUPER_ADMIN_AUDIT_PERMISSIONS: readonly Permission[] = PERMISSIONS.filter(
  (permission) => !PERMISSION_REGISTRY[permission].requiresSensitiveGrant
);

export class PermissionServiceError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "PermissionServiceError";
  }
}

export interface RequestMetadata {
  ip?: string;
  userAgent?: string;
}

export interface GrantPermissionInput extends RequestMetadata {
  targetUserId: string;
  permission: string;
  reason: string;
}

export interface RevokePermissionInput extends RequestMetadata {
  targetUserId: string;
  permission: string;
  reason: string;
}

export interface GrantResult {
  assignment: AdminPermissionAssignment;
  alreadyActive: boolean;
}

export interface RevokeResult {
  assignment: AdminPermissionAssignment;
}

export interface PromoteAdminInput extends RequestMetadata {
  targetUserId: string;
  reason: string;
}

export interface PromoteAdminResult {
  userId: string;
  previousRole: "applicant";
  newRole: "admin";
}

export interface PermissionService {
  hasActiveAssignment(userId: string, permission: Permission): Promise<boolean>;
  effectivePermissions(account: Account): Promise<Permission[]>;
  grant(actor: Account, input: GrantPermissionInput): Promise<GrantResult>;
  revoke(actor: Account, input: RevokePermissionInput): Promise<RevokeResult>;
  listActive(actor: Account, targetUserId: string): Promise<AdminPermissionAssignment[]>;
  promoteAdmin(actor: Account, input: PromoteAdminInput): Promise<PromoteAdminResult>;
}

interface PermissionServiceDeps {
  assignments: AssignmentRepository;
  audit: AuditLogRepository;
  transactions: TransactionRunner;
  accounts: AccountLookup;
  transactionalAccounts: TransactionalAccountLookup;
  updateUserRole: (
    userId: string,
    role: "applicant" | "admin" | "super_admin",
    session: ClientSession
  ) => Promise<void>;
  logger?: Logger;
}

function requireSuperAdmin(actor: Account): void {
  if (actor.role !== "super_admin") {
    throw new PermissionServiceError(
      "actor_not_super_admin",
      403,
      "Only a Super Admin may manage permissions."
    );
  }
}

function validateReason(reason: string): string {
  if (typeof reason !== "string") {
    throw new PermissionServiceError("invalid_request", 400, "A reason is required.");
  }
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 500) {
    throw new PermissionServiceError(
      "invalid_request",
      400,
      "Reason must be between 3 and 500 characters."
    );
  }
  return trimmed;
}

function validatePermission(value: string): Permission {
  if (!isPermission(value)) {
    throw new PermissionServiceError(
      "invalid_permission",
      400,
      "Unknown permission."
    );
  }
  if (
    !PERMISSION_REGISTRY[value].assignableToAdmin ||
    PERMISSION_REGISTRY[value].superAdminOnly ||
    PERMISSION_REGISTRY[value].requiresSensitiveGrant
  ) {
    throw new PermissionServiceError(
      "permission_not_assignable",
      400,
      "This permission cannot be assigned through the management API."
    );
  }
  return value;
}

// Shared by pre-transaction validation and in-transaction revalidation so both
// paths return the same error response for the same account state.
function assertEligibleTarget(
  target: { role: string; accountStatus: string } | null
): void {
  if (!target) {
    throw new PermissionServiceError("account_not_found", 404, "Account not found.");
  }
  if (target.role !== "admin") {
    throw new PermissionServiceError(
      "target_not_admin",
      400,
      "Permissions can only be assigned to an admin account."
    );
  }
  if (target.accountStatus !== "active") {
    throw new PermissionServiceError(
      "target_not_active",
      409,
      "Permissions can only be changed for an active admin account."
    );
  }
}

async function loadInitialTarget(
  accounts: AccountLookup,
  targetUserId: string
): Promise<void> {
  assertEligibleTarget(await accounts.findById(targetUserId));
}

export function createPermissionService({
  assignments,
  audit,
  transactions,
  accounts,
  transactionalAccounts,
  updateUserRole,
  logger,
}: PermissionServiceDeps): PermissionService {
  // No fallback path exists: a mutation is only reported as successful after
  // both the assignment write and its audit record commit in one transaction.
  function failure(err: unknown): never {
    if (err instanceof PermissionServiceError) throw err;
    if (err instanceof AuditPersistenceError) {
      logger?.error("permission_audit_failed", {
        error: err instanceof Error ? err.message : "unknown",
      });
      throw new PermissionServiceError(
        "audit_write_failed",
        500,
        "The permission change could not be audited. No change was applied."
      );
    }
    logger?.error("permission_transaction_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    throw new PermissionServiceError(
      "transaction_failed",
      500,
      "The permission change could not be completed. No change was applied."
    );
  }

  return {
    async hasActiveAssignment(userId, permission) {
      const assignment = await assignments.findActive(userId, permission);
      return assignment !== null;
    },

    async effectivePermissions(account) {
      if (account.role === "super_admin") {
        return [...SUPER_ADMIN_AUDIT_PERMISSIONS];
      }
      if (account.role !== "admin") return [];
      const rows = await assignments.listActiveByUser(account.id);
      return rows.map((row) => row.permission);
    },

    async grant(actor, input) {
      requireSuperAdmin(actor);
      const permission = validatePermission(input.permission);
      const targetUserId = input.targetUserId.trim();
      if (!targetUserId) {
        throw new PermissionServiceError("invalid_request", 400, "Target is required.");
      }
      if (actor.id === targetUserId) {
        throw new PermissionServiceError(
          "self_management_forbidden",
          403,
          "You cannot grant permissions to yourself."
        );
      }
      const reason = validateReason(input.reason);
      await loadInitialTarget(accounts, targetUserId);

      try {
        return await transactions.run(async (session) => {
          // Revalidate inside the transaction, using the same session as the
          // assignment write and audit insert. A target changed after the
          // initial check must not receive a mutation or a success audit.
          assertEligibleTarget(
            await transactionalAccounts.findByIdInTransaction(targetUserId, session)
          );

          const existing = await assignments.findOne(targetUserId, permission, session);
          const previousState =
            existing === null
              ? "none"
              : existing.revokedAt === null
                ? "active"
                : "revoked";

          const assignment = await assignments.upsertActive(
            {
              userId: targetUserId,
              permission,
              grantedBy: actor.id,
              grantedAt: new Date(),
              reason,
            },
            session
          );

          await audit.append(
            {
              actorId: actor.id,
              actorRole: actor.role,
              actorPermissions: [...SUPER_ADMIN_AUDIT_PERMISSIONS],
              action: "permission.grant",
              targetType: "user",
              targetId: targetUserId,
              permission,
              outcome: "success",
              reason,
              metadata: { previousState, permissionAssignmentId: assignment.id },
              ip: input.ip,
              userAgent: input.userAgent,
              createdAt: new Date(),
            },
            session
          );

          return { assignment, alreadyActive: previousState === "active" };
        });
      } catch (err) {
        return failure(err);
      }
    },

    async revoke(actor, input) {
      requireSuperAdmin(actor);
      const permission = validatePermission(input.permission);
      const targetUserId = input.targetUserId.trim();
      if (!targetUserId) {
        throw new PermissionServiceError("invalid_request", 400, "Target is required.");
      }
      if (actor.id === targetUserId) {
        throw new PermissionServiceError(
          "self_management_forbidden",
          403,
          "You cannot revoke your own permissions."
        );
      }
      const reason = validateReason(input.reason);
      await loadInitialTarget(accounts, targetUserId);

      try {
        return await transactions.run(async (session) => {
          // Same transaction-scoped revalidation as grant. Revocation also
          // requires the target to still be an active admin.
          assertEligibleTarget(
            await transactionalAccounts.findByIdInTransaction(targetUserId, session)
          );

          const revoked = await assignments.revoke(
            {
              userId: targetUserId,
              permission,
              revokedBy: actor.id,
              revokedAt: new Date(),
              reason,
            },
            session
          );
          if (!revoked) {
            throw new PermissionServiceError(
              "assignment_not_found",
              404,
              "No active assignment to revoke."
            );
          }

          await audit.append(
            {
              actorId: actor.id,
              actorRole: actor.role,
              actorPermissions: [...SUPER_ADMIN_AUDIT_PERMISSIONS],
              action: "permission.revoke",
              targetType: "user",
              targetId: targetUserId,
              permission,
              outcome: "success",
              reason,
              metadata: { permissionAssignmentId: revoked.id },
              ip: input.ip,
              userAgent: input.userAgent,
              createdAt: new Date(),
            },
            session
          );

          return { assignment: revoked };
        });
      } catch (err) {
        return failure(err);
      }
    },

    async listActive(actor, targetUserId) {
      requireSuperAdmin(actor);
      const id = targetUserId.trim();
      if (!id) {
        throw new PermissionServiceError("invalid_request", 400, "Target is required.");
      }
      await loadInitialTarget(accounts, id);
      return assignments.listActiveByUser(id);
    },

    async promoteAdmin(actor, input) {
      requireSuperAdmin(actor);
      const targetUserId = input.targetUserId.trim();
      if (!targetUserId) {
        throw new PermissionServiceError("invalid_request", 400, "Target is required.");
      }
      if (actor.id === targetUserId) {
        throw new PermissionServiceError(
          "self_management_forbidden",
          403,
          "You cannot promote yourself."
        );
      }
      const reason = validateReason(input.reason);

      // Pre-validation: target must exist and be an active, verified applicant.
      const initial = await accounts.findById(targetUserId);
      if (!initial) {
        throw new PermissionServiceError("account_not_found", 404, "Account not found.");
      }
      if (initial.role !== "applicant") {
        throw new PermissionServiceError(
          "target_not_applicant",
          400,
          "Only applicant accounts can be promoted to admin."
        );
      }
      if (initial.accountStatus !== "active") {
        throw new PermissionServiceError(
          "target_not_active",
          409,
          "Target account must be active to be promoted."
        );
      }

      try {
        return await transactions.run(async (session: ClientSession) => {
          // Revalidate inside the transaction using the same session.
          const target = await transactionalAccounts.findByIdInTransaction(
            targetUserId,
            session
          );
          assertEligibleTarget(target);
          if (target?.role !== "applicant") {
            throw new PermissionServiceError(
              "target_not_applicant",
              400,
              "Only applicant accounts can be promoted to admin."
            );
          }

          // Update the role on the Better Auth user document.
          await updateUserRole(targetUserId, "admin", session);

          await audit.append(
            {
              actorId: actor.id,
              actorRole: actor.role,
              actorPermissions: [...SUPER_ADMIN_AUDIT_PERMISSIONS],
              action: "admin.promote",
              targetType: "user",
              targetId: targetUserId,
              outcome: "success",
              reason,
              metadata: { previousRole: "applicant", newRole: "admin" },
              ip: input.ip,
              userAgent: input.userAgent,
              createdAt: new Date(),
            },
            session
          );

          return { userId: targetUserId, previousRole: "applicant", newRole: "admin" };
        });
      } catch (err) {
        return failure(err);
      }
    },
  };
}
