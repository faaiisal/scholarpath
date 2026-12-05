// Server-only session check for Next.js route handlers.
//
// This does NOT introduce a new authentication system. The Express API
// (apps/server) owns the single Better Auth instance; this helper asks it for the
// current session by forwarding the incoming request's cookies to the existing
// Better Auth endpoint `/api/auth/get-session`. No tokens, secrets or sessions
// are minted here.
//
// This module must never be imported by client components.

export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
  role?: "applicant" | "admin" | "super_admin";
  accountStatus?:
    | "pending_verification"
    | "active"
    | "suspended"
    | "deactivated";
}

export interface AuthSession {
  user: SessionUser;
}

// Origin of the API server, derived from NEXT_PUBLIC_API_URL (for example
// http://localhost:4000/api -> http://localhost:4000). Returns null when the
// variable is missing or malformed, so callers fail closed.
function authOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

// Returns the current Better Auth session, or null when the caller is not
// authenticated. Fails closed: missing config, no cookie, network errors,
// non-2xx responses and malformed bodies all return null.
export async function getSession(request: Request): Promise<AuthSession | null> {
  return getSessionFromCookie(request.headers.get("cookie"));
}

// Same check as `getSession`, for callers that already have the raw Cookie
// header (for example Server Components using `cookies()`).
export async function getSessionFromCookie(cookie: string | null): Promise<AuthSession | null> {
  if (!cookie) return null;

  const origin = authOrigin();
  if (!origin) return null;

  try {
    const res = await fetch(`${origin}/api/auth/get-session`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data: unknown = await res.json().catch(() => null);
    if (data && typeof data === "object" && "user" in data) {
      const user = (data as { user?: unknown }).user;
      if (user && typeof user === "object" && typeof (user as { id?: unknown }).id === "string") {
        const record = user as Record<string, unknown>;
        const sessionUser: SessionUser = {
          id: record.id as string,
          email: typeof record.email === "string" ? record.email : undefined,
          name: typeof record.name === "string" ? record.name : undefined,
        };
        if (
          record.role === "applicant" ||
          record.role === "admin" ||
          record.role === "super_admin"
        ) {
          sessionUser.role = record.role;
        }
        if (
          record.accountStatus === "pending_verification" ||
          record.accountStatus === "active" ||
          record.accountStatus === "suspended" ||
          record.accountStatus === "deactivated"
        ) {
          sessionUser.accountStatus = record.accountStatus;
        }
        return { user: sessionUser };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function unauthorizedResponse(): Response {
  return Response.json(
    { success: false, error: "unauthenticated", message: "Authentication required." },
    { status: 401 }
  );
}

// Interim containment for the legacy endpoints.
//
// The JSON store is a single global dataset with no per-applicant owner. A
// session check alone would let any signed-in account read or change that same
// person's data, so an authenticated request is still denied until real
// ownership exists. This is deliberately NOT a "logged-in means allowed" check.
export function legacyGlobalDatasetForbiddenResponse(): Response {
  return Response.json(
    {
      success: false,
      error: "forbidden",
      reason: "legacy_global_dataset",
      message: "This endpoint is disabled until per-applicant ownership is implemented.",
    },
    { status: 403 }
  );
}

// Programme content is public to read, but writes must wait for role-based
// permissions. There is no admin role yet, so even a valid session is denied;
// this deliberately avoids a hardcoded admin or any client-supplied role bypass.
export function programmeWritesDisabledResponse(): Response {
  return Response.json(
    {
      success: false,
      error: "forbidden",
      reason: "programme_writes_disabled",
      message: "Programme changes are disabled until role-based permissions are implemented.",
    },
    { status: 403 }
  );
}
