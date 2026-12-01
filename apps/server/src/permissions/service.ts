import type { Account } from "../auth/account.js";
import type { Logger } from "../utils/logger.js";
import {
  AuditPersistenceError,
  type AccountLookup,
  type AdminPermissionAssignment,
  type AssignmentRepository,
  type AuditLogRepository,
  type TransactionRunner,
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

export interface PermissionService {
  hasActiveAssignment(userId: string, permission: Permission): Promise<boolean>;
  grant(actor: Account, input: GrantPermissionInput): Promise<GrantResult>;
  revoke(actor: Account, input: RevokePermissionInput): Promise<RevokeResult>;
  listActive(actor: Account, targetUserId: string): Promise<AdminPermissionAssignment[]>;
}

interface PermissionServiceDeps {
  assignments: AssignmentRepository;
  audit: AuditLogRepository;
  transactions: TransactionRunner;
  accounts: AccountLookup;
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

async function requireAdminTarget(
  accounts: AccountLookup,
  targetUserId: string
) {
  const target = await accounts.findById(targetUserId);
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
  return target;
}

export function createPermissionService({
  assignments,
  audit,
  transactions,
  accounts,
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
      const target = await requireAdminTarget(accounts, targetUserId);
      if (target.accountStatus !== "active") {
        throw new PermissionServiceError(
          "target_not_active",
          409,
          "Permissions can only be granted to an active admin account."
        );
      }

      try {
        return await transactions.run(async (session) => {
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
      await requireAdminTarget(accounts, targetUserId);

      try {
        return await transactions.run(async (session) => {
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
      await requireAdminTarget(accounts, id);
      return assignments.listActiveByUser(id);
    },
  };
}
