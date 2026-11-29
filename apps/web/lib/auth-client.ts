import { createAuthClient } from "better-auth/react";

// Browser-side Better Auth client. Holds no secrets.
// The server owns the Better Auth configuration and secret (apps/server/src/auth).

// Express mounts Better Auth at /api/auth. The client adds that path itself,
// so baseURL must be the origin only. Passing a path here would double it.
export function authOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Add it to apps/web/.env.local, for example http://localhost:4000/api."
    );
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("NEXT_PUBLIC_API_URL is not a valid absolute URL. Example: http://localhost:4000/api.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_API_URL must use http:// or https://.");
  }
  return url.origin;
}

export const authClient = createAuthClient({
  baseURL: authOrigin(),
  basePath: "/api/auth",
  fetchOptions: {
    credentials: "include",
  },
});
