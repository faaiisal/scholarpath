import type { RequestHandler, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import type { Auth } from "../auth/auth.js";
import { parseAccount } from "../auth/account.js";

// This is the first server-side authorization middleware, not a second auth
// system. Better Auth still owns sessions and cookies; this layer only asks the
// existing instance for the current session and validates the account record.
//
// `disableCookieCache` is intentional: role/status must be read from the
// database on every protected request so an old session cookie cannot keep an
// `active` status after the account is suspended or deactivated.

function sendError(
  res: Response,
  status: number,
  error: string,
  message: string
): void {
  res.status(status).json({ success: false, error, message });
}

export function requireAuth(auth: Auth): RequestHandler {
  return async (req, res, next) => {
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
        query: { disableCookieCache: true, disableRefresh: true },
      });

      if (!session) {
        sendError(res, 401, "unauthenticated", "Authentication required.");
        return;
      }

      const account = parseAccount(session.user);
      if (!account) {
        // Missing, legacy, or malformed role/status values fail closed.
        sendError(
          res,
          403,
          "account_invalid",
          "This account is not permitted to use this resource."
        );
        return;
      }

      req.account = account;
      next();
    } catch (err) {
      // Fail closed: a database/session error is handled by the central error
      // handler as a 500 rather than being treated as an authenticated request.
      next(err);
    }
  };
}

// Use after requireAuth on applicant data and other protected application
// resources. `GET /api/me` deliberately uses requireAuth only so pending,
// suspended and deactivated users can read their own restriction status; it
// must never be used for applicant data.
export const requireActiveAccount: RequestHandler = (req, res, next) => {
  const account = req.account;

  if (!account) {
    sendError(res, 401, "unauthenticated", "Authentication required.");
    return;
  }

  if (account.accountStatus === "active") {
    next();
    return;
  }

  if (account.accountStatus === "pending_verification") {
    sendError(
      res,
      403,
      "email_verification_required",
      "Verify your email address to continue."
    );
    return;
  }

  sendError(res, 403, "account_inactive", "This account is not active.");
};
