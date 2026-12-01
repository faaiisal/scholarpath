import {
  getSession,
  legacyGlobalDatasetForbiddenResponse,
  unauthorizedResponse,
} from "@/lib/server-session";

// Legacy applications endpoint over a single global JSON dataset (no
// per-applicant owner). 401 when unauthenticated; 403 even when authenticated
// until ownership exists, so no account can read or rewrite another person's
// applications. This also removes the previous `...body` mass-assignment write.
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
