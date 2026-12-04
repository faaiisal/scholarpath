import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionFromCookie, type AuthSession } from "./server-session";

// Session check for Server Components. Reading cookies opts the route into
// dynamic rendering, so a page using this never gets a static HTML/RSC snapshot
// that could contain request-specific data. Fails closed when the API origin or
// session cookie is missing.
export async function getPageSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  return getSessionFromCookie(cookieStore.toString() || null);
}

// Gate for pages that contain (or previously contained) applicant-specific
// information. Unauthenticated callers are redirected to sign-in; authenticated
// callers still get a page that does not read the global dataset.
export async function requirePageSession(): Promise<AuthSession> {
  const session = await getPageSession();
  if (!session) redirect("/sign-in");
  if (session.user.accountStatus === "pending_verification") {
    redirect("/verify-email");
  }
  if (
    session.user.accountStatus === "suspended" ||
    session.user.accountStatus === "deactivated"
  ) {
    redirect("/account-status");
  }
  return session;
}
