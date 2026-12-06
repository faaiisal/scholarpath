// Pure, testable classification of email-verification query params and
// authoritative account state. No token parsing; Better Auth verifies tokens
// server-side. No secrets/tokens/URLs are read, logged, or exposed.

import type { AuthenticatedAccount } from "./auth-state";

export type VerificationStatus = "checking" | "pending" | "success" | "expired" | "failed";

// Better Auth appends `?error=TOKEN_EXPIRED` / `INVALID_TOKEN` / `USER_NOT_FOUND`
// / `INVALID_USER`. We also accept `error=expired`. Anything else -> failed.
export function classifyVerificationError(raw: string | null | undefined): "expired" | "failed" | null {
  if (!raw) return null;
  const code = raw.toUpperCase();
  if (code === "TOKEN_EXPIRED" || code === "EXPIRED") return "expired";
  return "failed";
}

// A token handed to the web page is NOT trusted or decoded. We hand it back to
// Better Auth's own /api/auth/verify-email endpoint which verifies server-side.
export function hasVerificationToken(raw: string | null | undefined): boolean {
  return typeof raw === "string" && raw.length > 0;
}

export function verifiedParamRequested(raw: string | null | undefined): boolean {
  return raw === "1" || raw === "true";
}

// Success requires authoritative account state; never show success just because
// a query param says so. API unavailable -> not success.
export function isVerifiedAccount(account: AuthenticatedAccount | null): boolean {
  return Boolean(account && account.emailVerified === true && account.accountStatus === "active");
}
