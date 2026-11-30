import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import type { Db } from "mongodb";
import type { Env } from "../config/env.js";

// Better Auth configuration. Owned by the server only. The frontend never imports this.
// The database is supplied by the caller: production passes the existing Mongoose
// connection's db, and tests can pass any Db. No connection is created here.

export interface AuthDeps {
  db: Db;
  env: Env;
}

export function createAuth({ db, env }: AuthDeps) {
  const isProduction = env.NODE_ENV === "production";

  if (isProduction && !env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required in production. Set it in apps/server/.env.");
  }

  return betterAuth({
    database: mongodbAdapter(db),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    // Email + password sign-up/sign-in. The browser calls these through the
    // Better Auth client (apps/web/lib/auth-client.ts); the user document is
    // written to MongoDB by the adapter above.
    emailAndPassword: {
      enabled: true,
    },
    // Extra profile fields collected on the sign-up form. Better Auth validates
    // and the MongoDB adapter stores them on the `user` document.
    user: {
      additionalFields: {
        fieldOfStudy: { type: "string", required: false, input: true },
        deadlineAlerts: { type: "boolean", required: false, input: true, defaultValue: true },
      },
    },
    // Same origin list as CORS, so the browser and Better Auth agree on what is allowed.
    trustedOrigins: env.corsOrigins,
    // Secure cookies in production (HTTPS). Local development uses plain HTTP,
    // so the Secure attribute is off there. SameSite=lax protects against
    // cross-site POSTs while still allowing top-level navigation.
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        sameSite: "lax",
        secure: isProduction,
        httpOnly: true,
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
