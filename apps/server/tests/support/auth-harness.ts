import type { Server } from "node:http";
import express, { type Express } from "express";
import { getTestInstance } from "better-auth/test";

import {
  buildAuthOptions,
  type SendResetPassword,
  type SendVerificationEmail,
} from "../../src/auth/auth.js";
import { loadEnv, type Env } from "../../src/config/env.js";

type TestAuth = Awaited<ReturnType<typeof getTestInstance>>["auth"];

export interface TestUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: string;
  accountStatus: string;
}

interface SentVerification {
  user: { id: string; email: string; name: string };
  url: string;
  token: string;
}

export async function listen(app: Express): Promise<{ baseUrl: string; server: Server }> {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", () => resolve());
    server.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("ephemeral port missing");
  }
  return { baseUrl: `http://127.0.0.1:${address.port}`, server };
}

export async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

// Shared with tests that need to construct a verification token directly.
export const TEST_SECRET = "test-secret-value-that-is-at-least-32-chars-long";

export function testEnv(): Env {
  return loadEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    BETTER_AUTH_SECRET: TEST_SECRET,
    MONGODB_URI: "mongodb://127.0.0.1:27017",
  });
}

function cookieFrom(headers: Headers): string {
  const getSetCookie = (headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const values =
    typeof getSetCookie === "function"
      ? getSetCookie.call(headers)
      : [headers.get("set-cookie") ?? ""];
  return values
    .filter(Boolean)
    .map((value) => value.split(";")[0])
    .join("; ");
}

let counter = 0;
function uniqueEmail(label: string): string {
  counter += 1;
  return `${label}-${counter}-${Date.now()}@example.test`;
}

export async function createAuthHarness(
  options: { sendResetPassword?: SendResetPassword } = {}
) {
  const env = testEnv();
  const sent: SentVerification[] = [];
  const sentReset: SentVerification[] = [];
  const sendVerificationEmail: SendVerificationEmail = async (data) => {
    sent.push(data as unknown as SentVerification);
  };
  const sendResetPassword: SendResetPassword =
    options.sendResetPassword ??
    (async (data) => {
      sentReset.push(data as unknown as SentVerification);
    });

  const instance = await getTestInstance(
    buildAuthOptions({ env, sendVerificationEmail, sendResetPassword }),
    { disableTestUser: true }
  );
  const auth = instance.auth;

  async function createUser(label: string, extra: Record<string, unknown> = {}) {
    const email = uniqueEmail(label);
    const password = "Password123!";
    const { headers, response } = await auth.api.signUpEmail({
      body: { name: "Test User", email, password, ...extra },
      returnHeaders: true,
    });
    const user = response.user as unknown as TestUser;
    return {
      id: user.id,
      email,
      password,
      user,
      cookie: cookieFrom(headers),
    };
  }

  async function signIn(email: string, password: string): Promise<string> {
    const { headers } = await auth.api.signInEmail({
      body: { email, password },
      returnHeaders: true,
    });
    return cookieFrom(headers);
  }

  async function sessionUser(cookie: string): Promise<TestUser | undefined> {
    const session = await auth.api.getSession({
      headers: new Headers({ cookie }),
      query: { disableCookieCache: true },
    });
    return session?.user as unknown as TestUser | undefined;
  }

  async function setRole(userId: string, role: string | null): Promise<void> {
    const ctx = await auth.$context;
    await ctx.internalAdapter.updateUser(userId, { role } as Record<string, unknown>);
  }

  async function setStatus(userId: string, status: string | null): Promise<void> {
    const ctx = await auth.$context;
    await ctx.internalAdapter.updateUser(userId, {
      accountStatus: status,
    } as Record<string, unknown>);
  }

  async function verifyUser(token: string): Promise<void> {
    await auth.api.verifyEmail({ query: { token } });
  }

  return {
    env,
    auth,
    sent,
    sentReset,
    createUser,
    signIn,
    sessionUser,
    setRole,
    setStatus,
    verifyUser,
  };
}

export type AuthHarness = Awaited<ReturnType<typeof createAuthHarness>>;
