import { betterAuth, type BetterAuthOptions } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import type { Db } from "mongodb";
import type { Env } from "../config/env.js";

// Better Auth configuration. Owned by the server only. The frontend never imports this.
// The database is supplied by the caller: production passes the existing Mongoose
// connection's db, and tests can pass any Db. No connection is created here.

export type SendVerificationEmail = NonNullable<
  NonNullable<BetterAuthOptions["emailVerification"]>["sendVerificationEmail"]
>;

export type SendResetPassword = NonNullable<
  NonNullable<BetterAuthOptions["emailAndPassword"]>["sendResetPassword"]
>;

export interface AuthDeps {
  db: Db;
  env: Env;
  // Optional injection point. Real delivery is intentionally not configured in
  // Phase 3B; tests supply a capture function. Without a sender, Better Auth
  // does not attempt to send sign-up verification emails, so sign-up still works
  // but accounts remain pending_verification until a provider is approved.
  sendVerificationEmail?: SendVerificationEmail;
  sendResetPassword?: SendResetPassword;
}

// Shared options so tests can exercise the exact same fields, hooks and
// verification wiring against Better Auth's in-memory test harness.
export function buildAuthOptions({
  env,
  sendVerificationEmail,
  sendResetPassword,
}: Omit<AuthDeps, "db">): BetterAuthOptions {
  const isProduction = env.NODE_ENV === "production";

  if (isProduction && !env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required in production. Set it in apps/server/.env.");
  }

  // Verification links are built from baseURL. Without an explicit public API
  // origin, a proxied request could produce a link that points at an internal
  // host and never reaches the browser.
  if (isProduction && !env.BETTER_AUTH_URL) {
    throw new Error(
      "BETTER_AUTH_URL is required in production so verification links resolve to the public API origin. Set it in apps/server/.env."
    );
  }

  return {
    secret: env.BETTER_AUTH_SECRET,
    // Only include baseURL when configured; Better Auth can otherwise infer it
    // from the request (and tests provide their own).
    ...(env.BETTER_AUTH_URL ? { baseURL: env.BETTER_AUTH_URL } : {}),
    basePath: "/api/auth",
    // Email + password sign-up/sign-in. The browser calls these through the
    // Better Auth client (apps/web/lib/auth-client.ts); the user document is
    // written to MongoDB by the adapter above.
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      ...(sendResetPassword
        ? {
            sendResetPassword,
            resetPasswordTokenExpiresIn: 3600,
            // Better Auth deletes server-held sessions after a successful reset.
            revokeSessionsOnPasswordReset: true,
          }
        : {}),
    },
    // Extra profile fields collected on the sign-up form. Better Auth validates
    // and the MongoDB adapter stores them on the `user` document.
    user: {
      additionalFields: {
        fieldOfStudy: { type: "string", required: false, input: true },
        deadlineAlerts: { type: "boolean", required: false, input: true, defaultValue: true },
        // Server-controlled identity fields. No defaultValue: a create request
        // that tries to set these is rejected instead of silently replaced.
        role: { type: "string", required: false, input: false, returned: true },
        accountStatus: { type: "string", required: false, input: false, returned: true },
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
    databaseHooks: {
      user: {
        create: {
          // Every public registration becomes an applicant awaiting email
          // verification. This trusted hook is the only source of defaults;
          // role/accountStatus are input:false above.
          before: async () => ({
            data: {
              role: "applicant",
              accountStatus: "pending_verification",
            },
          }),
        },
        update: {
          after: async (user, context) => {
            // Activation happens only after a trusted flow (Better Auth's
            // verify-email endpoint) has set emailVerified to true, and only
            // for an account that is still pending. Suspended/deactivated and
            // legacy records with no status are never reactivated this way.
            if (!context) return;
            if (typeof user.id !== "string") return;

            // A suspended or deactivated account must not keep usable sessions.
            // Requirement checks still fail closed on every request; this removes
            // the server-side session records as defence in depth.
            if (
              user.accountStatus === "suspended" ||
              user.accountStatus === "deactivated"
            ) {
              await context.context.internalAdapter.deleteUserSessions(user.id);
              return;
            }

            if (user.emailVerified !== true) return;
            if (user.accountStatus !== "pending_verification") return;

            await context.context.internalAdapter.updateUser(user.id, {
              accountStatus: "active",
            });
          },
        },
      },
    },
    // Built-in POST /api/auth/send-verification-email is available whenever a
    // sender is configured. No custom resend system is implemented.
    ...(sendVerificationEmail
      ? {
          emailVerification: {
            sendVerificationEmail,
            sendOnSignUp: true,
            expiresIn: 3600,
          },
        }
      : {}),
  };
}

export function createAuth({
  db,
  env,
  sendVerificationEmail,
  sendResetPassword,
}: AuthDeps) {
  return betterAuth({
    ...buildAuthOptions({ env, sendVerificationEmail, sendResetPassword }),
    database: mongodbAdapter(db),
  });
}

export type Auth = ReturnType<typeof createAuth>;
