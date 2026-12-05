// Better Auth redirects to `callbackURL` verbatim after it verifies a token.
// A relative path such as "/verify-email" is therefore resolved against the
// API origin (BETTER_AUTH_URL), not the web app, and the user lands on a dead
// end. Callers must pass an absolute URL on the browser's own origin.
//
// The browser origin is already a trusted origin on the server (FRONTEND_URL /
// CORS_ORIGINS), so no new secret or environment variable is needed here.
export function frontendCallbackURL(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") {
    // Server-side callers never trigger a redirect; keep the value usable.
    return normalized;
  }
  return new URL(normalized, window.location.origin).toString();
}
