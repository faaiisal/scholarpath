import type { RequestHandler, Response } from "express";

import type { Role } from "../auth/account.js";

function deny(res: Response, status: number, error: string, message: string): void {
  res.status(status).json({ success: false, error, message });
}

// Use after requireAuth. Applicant self-service routes must reject staff
// accounts; administrative routes use Phase 3C permission middleware instead.
export function requireRole(role: Role): RequestHandler {
  return (req, res, next) => {
    const account = req.account;
    if (!account) {
      deny(res, 401, "unauthenticated", "Authentication required.");
      return;
    }
    if (account.role !== role) {
      deny(res, 403, "forbidden", "You do not have permission to perform this action.");
      return;
    }
    next();
  };
}

export const requireApplicantRole = requireRole("applicant");
