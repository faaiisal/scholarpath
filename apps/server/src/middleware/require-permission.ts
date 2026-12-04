import type { RequestHandler, Response } from "express";

import type { Auth } from "../auth/auth.js";
import type { PermissionService } from "../permissions/service.js";
import {
  isPermission,
  PERMISSION_REGISTRY,
  type Permission,
} from "../permissions/registry.js";
import { requireActiveAccount, requireAuth } from "./require-auth.js";

function sendError(
  res: Response,
  status: number,
  error: string,
  message: string,
  reason?: string
): void {
  res.status(status).json({
    success: false,
    error,
    ...(reason ? { reason } : {}),
    message,
  });
}

function deny(res: Response, reason = "permission_denied"): void {
  sendError(
    res,
    403,
    "forbidden",
    "You do not have permission to perform this action.",
    reason
  );
}

// Permission checks are derived only from the validated session account and a
// fresh database lookup. Nothing is cached in the session, cookie, or module
// state, so a revocation takes effect on the next request.
export function requirePermission(
  service: PermissionService,
  permission: Permission
): RequestHandler {
  if (!isPermission(permission)) {
    throw new Error(`Unknown permission: ${String(permission)}`);
  }
  const definition = PERMISSION_REGISTRY[permission];

  return async (req, res, next) => {
    try {
      const account = req.account;
      if (!account) {
        sendError(res, 401, "unauthenticated", "Authentication required.");
        return;
      }

      if (account.role === "applicant") {
        deny(res);
        return;
      }

      if (account.role === "super_admin") {
        // Sensitive document content is never an automatic super-admin grant.
        if (definition.requiresSensitiveGrant) {
          deny(res, "sensitive_access_required");
          return;
        }
        next();
        return;
      }

      if (account.role !== "admin") {
        deny(res);
        return;
      }

      if (definition.superAdminOnly || definition.requiresSensitiveGrant) {
        deny(
          res,
          definition.requiresSensitiveGrant
            ? "sensitive_access_required"
            : "permission_denied"
        );
        return;
      }

      const granted = await service.hasActiveAssignment(account.id, permission);
      if (!granted) {
        deny(res);
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export const requireSuperAdmin: RequestHandler = (req, res, next) => {
  const account = req.account;
  if (!account) {
    sendError(res, 401, "unauthenticated", "Authentication required.");
    return;
  }
  if (account.role !== "super_admin") {
    deny(res);
    return;
  }
  next();
};

// Routes must use this composite. It makes the active-account check
// mandatory, so pending, suspended, and deactivated accounts can never reach
// a permission-protected handler.
export function authorize(
  auth: Auth,
  service: PermissionService,
  permission: Permission
): RequestHandler[] {
  return [
    requireAuth(auth),
    requireActiveAccount,
    requirePermission(service, permission),
  ];
}
