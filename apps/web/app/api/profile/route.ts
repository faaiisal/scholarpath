import {
  getSession,
  legacyGlobalDatasetForbiddenResponse,
  unauthorizedResponse,
} from "@/lib/server-session";

// Legacy profile endpoint over a single global JSON dataset (no per-applicant
// owner). Unauthenticated callers get 401. Authenticated callers are still
// denied (403) until applicant ownership replaces the global store — a session
// check alone would hand one person's profile to every signed-in account.
export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  return legacyGlobalDatasetForbiddenResponse();
}

export async function PUT(request: Request) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  // Intentionally does not read or apply the request body.
  return legacyGlobalDatasetForbiddenResponse();
}
