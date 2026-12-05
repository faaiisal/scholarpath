import { authOrigin } from "./auth-client";

export interface AuthenticatedAccount {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: "applicant" | "admin" | "super_admin";
  accountStatus:
    | "pending_verification"
    | "active"
    | "suspended"
    | "deactivated";
}

// Uses the validated /api/me contract instead of trusting client session data.
// Returns null on any failure so callers fail closed.
export async function getAuthenticatedAccount(): Promise<AuthenticatedAccount | null> {
  try {
    const res = await fetch(`${authOrigin()}/api/me`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      success?: boolean;
      account?: AuthenticatedAccount;
    };
    if (!body.success || !body.account || typeof body.account.id !== "string") {
      return null;
    }
    return body.account;
  } catch {
    return null;
  }
}
