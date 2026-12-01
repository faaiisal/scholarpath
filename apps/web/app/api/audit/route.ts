import {
  getSession,
  legacyGlobalDatasetForbiddenResponse,
  unauthorizedResponse,
} from "@/lib/server-session";

// Legacy audit endpoint over a single global JSON dataset (no per-applicant
// owner). 401 when unauthenticated; 403 even when authenticated until ownership
// exists.
export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return unauthorizedResponse();
  return legacyGlobalDatasetForbiddenResponse();
}
