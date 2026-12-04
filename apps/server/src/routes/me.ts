import { Router } from "express";
import type { Auth } from "../auth/auth.js";
import { requireActiveAccount, requireAuth } from "../middleware/require-auth.js";
import type { PermissionService } from "../permissions/service.js";

// Minimal, sanitized account summary. This endpoint intentionally does NOT use
// requireActiveAccount: a pending-verification user needs their status to show
// the verification prompt, and suspended/deactivated users may read their own
// restriction status. It returns no applicant data.
export function createMeRouter(
  auth: Auth,
  permissionService?: PermissionService
): Router {
  const router = Router();

  router.get("/me", requireAuth(auth), (req, res) => {
    const account = req.account;
    if (!account) {
      res.status(401).json({
        success: false,
        error: "unauthenticated",
        message: "Authentication required.",
      });
      return;
    }

    res.json({
      success: true,
      account: {
        id: account.id,
        email: account.email,
        name: account.name,
        emailVerified: account.emailVerified,
        role: account.role,
        accountStatus: account.accountStatus,
      },
    });
  });

  // Presentation helper only. The server still enforces every permission on
  // the actual admin routes; the client must never treat this as authorization.
  if (permissionService) {
    router.get(
      "/me/permissions",
      requireAuth(auth),
      requireActiveAccount,
      async (req, res, next) => {
        const account = req.account;
        if (!account) {
          res.status(401).json({
            success: false,
            error: "unauthenticated",
            message: "Authentication required.",
          });
          return;
        }
        try {
          res.json({
            success: true,
            permissions: await permissionService.effectivePermissions(account),
          });
        } catch (err) {
          next(err);
        }
      }
    );
  }

  return router;
}
