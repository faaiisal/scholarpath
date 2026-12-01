import { Router } from "express";
import type { Auth } from "../auth/auth.js";
import { requireAuth } from "../middleware/require-auth.js";

// Minimal, sanitized account summary. This endpoint intentionally does NOT use
// requireActiveAccount: a pending-verification user needs their status to show
// the verification prompt, and suspended/deactivated users may read their own
// restriction status. It returns no applicant data.
export function createMeRouter(auth: Auth): Router {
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

  return router;
}
