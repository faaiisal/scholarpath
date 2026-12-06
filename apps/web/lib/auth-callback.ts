// Build an absolute callback URL on the browser's own origin.
// Better Auth redirects to `callbackURL` verbatim after verification/sign-in.
// A relative path resolves against the API origin (BETTER_AUTH_URL), not the
// web app, producing a dead end. The browser origin is already trusted.
export function frontendCallbackURL(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") return normalized;
  return new URL(normalized, window.location.origin).toString();
}
