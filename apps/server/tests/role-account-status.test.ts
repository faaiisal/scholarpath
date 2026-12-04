import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import express, { type Express } from "express";
import type { Server } from "node:http";
import { getTestInstance } from "better-auth/test";

import { createApp } from "../src/app.js";
import {
  buildAuthOptions,
  type Auth,
  type SendVerificationEmail,
} from "../src/auth/auth.js";
import { loadEnv, type Env } from "../src/config/env.js";
import { requireActiveAccount, requireAuth } from "../src/middleware/require-auth.js";
import { createLogger } from "../src/utils/logger.js";

// These tests use Better Auth's official in-memory SQLite test harness. They
// never touch MongoDB Atlas, a real email provider, or applicant documents.
// The same buildAuthOptions() used by production is passed to the harness, so
// the real additional fields, database hooks and verification wiring run.

type TestAuth = Awaited<ReturnType<typeof getTestInstance>>["auth"];

interface TestUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: string;
  accountStatus: string;
  fieldOfStudy?: string;
  deadlineAlerts?: boolean;
}

interface SentVerification {
  user: { id: string; email: string; name: string };
  url: string;
  token: string;
}

interface AccountBody {
  success: boolean;
  account?: TestUser;
  error?: string;
}

const sent: SentVerification[] = [];

const sendVerificationEmail: SendVerificationEmail = async (data) => {
  sent.push(data as unknown as SentVerification);
};

function testEnv(): Env {
  return loadEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    BETTER_AUTH_SECRET: "test-secret-value-that-is-at-least-32-chars-long",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
  });
}

async function listen(app: Express): Promise<{ baseUrl: string; server: Server }> {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", () => resolve());
    server.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("ephemeral port missing");
  return { baseUrl: `http://127.0.0.1:${address.port}`, server };
}

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

function sentAt(index: number): SentVerification {
  const email = sent[index];
  if (!email) throw new Error(`missing captured verification email at index ${index}`);
  return email;
}

function cookieFrom(headers: Headers): string {
  const getSetCookie = (headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const values = typeof getSetCookie === "function"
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

let auth: TestAuth;
let mainBase = "";
let probeBase = "";
let mainServer: Server | undefined;
let probeServer: Server | undefined;

async function createUser(label: string, extra: Record<string, unknown> = {}) {
  const email = uniqueEmail(label);
  const password = "Password123!";
  const { headers, response } = await auth.api.signUpEmail({
    body: { name: "Test Applicant", email, password, ...extra },
    returnHeaders: true,
  });
  return {
    email,
    password,
    user: response.user as unknown as TestUser,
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

async function verifyUser(token: string): Promise<void> {
  await auth.api.verifyEmail({ query: { token } });
}

async function setStatus(userId: string, status: string | null): Promise<void> {
  const ctx = await auth.$context;
  await ctx.internalAdapter.updateUser(
    userId,
    { accountStatus: status } as Record<string, unknown>
  );
}

async function storedUser(userId: string): Promise<TestUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(userId);
  return (user as unknown as TestUser | null) ?? null;
}

async function setRole(userId: string, role: string | null): Promise<void> {
  const ctx = await auth.$context;
  await ctx.internalAdapter.updateUser(
    userId,
    { role } as Record<string, unknown>
  );
}

async function getJson<T>(url: string, cookie?: string): Promise<{ status: number; body: T }> {
  const res = await fetch(url, { headers: cookie ? { cookie } : undefined });
  return { status: res.status, body: (await res.json()) as T };
}

beforeAll(async () => {
  const env = testEnv();
  const instance = await getTestInstance(
    buildAuthOptions({ env, sendVerificationEmail }),
    { disableTestUser: true }
  );
  auth = instance.auth;

  const app = createApp({
    env,
    logger: createLogger("error"),
    auth: auth as unknown as Auth,
  });
  const main = await listen(app);
  mainBase = main.baseUrl;
  mainServer = main.server;

  const probe = express();
  probe.get(
    "/probe",
    requireAuth(auth as unknown as Auth),
    requireActiveAccount,
    (_req, res) => {
      res.json({ success: true });
    }
  );
  const probeInstance = await listen(probe);
  probeBase = probeInstance.baseUrl;
  probeServer = probeInstance.server;
});

afterAll(async () => {
  if (mainServer) await closeServer(mainServer);
  if (probeServer) await closeServer(probeServer);
});

beforeEach(() => {
  sent.length = 0;
});

describe("role foundation", () => {
  it("assigns applicant and pending_verification on public sign-up", async () => {
    const { user, cookie } = await createUser("default");

    expect(user.role).toBe("applicant");
    expect(user.accountStatus).toBe("pending_verification");

    const session = await sessionUser(cookie);
    expect(session?.role).toBe("applicant");
    expect(session?.accountStatus).toBe("pending_verification");
  });

  it.each(["admin", "super_admin"])(
    "rejects public sign-up with role %s and creates no user",
    async (role) => {
      const email = uniqueEmail(`signup-${role}`);
      const body = { name: "Test Applicant", email, password: "Password123!", role };

      await expect(auth.api.signUpEmail({ body })).rejects.toThrow(/role is not allowed/i);

      const ctx = await auth.$context;
      expect(await ctx.internalAdapter.findUserByEmail(email)).toBeNull();
    }
  );

  it("does not let an applicant change their own role", async () => {
    const { cookie } = await createUser("role-update");
    const body = { role: "admin" };

    await expect(
      auth.api.updateUser({
        body,
        headers: new Headers({ cookie }),
      })
    ).rejects.toThrow(/role is not allowed/i);

    expect((await sessionUser(cookie))?.role).toBe("applicant");
  });

  it("rejects public sign-up that supplies an account status", async () => {
    const email = uniqueEmail("signup-status");
    const body = { name: "Test Applicant", email, password: "Password123!", accountStatus: "active" };

    await expect(auth.api.signUpEmail({ body })).rejects.toThrow(
      /accountStatus is not allowed/i
    );

    const ctx = await auth.$context;
    expect(await ctx.internalAdapter.findUserByEmail(email)).toBeNull();
  });
});

describe("account status foundation", () => {
  it("starts new accounts as pending_verification", async () => {
    const { user } = await createUser("pending-default");
    expect(user.accountStatus).toBe("pending_verification");
    expect(user.emailVerified).toBe(false);
  });

  it("activates a pending account only after trusted email verification", async () => {
    const { cookie } = await createUser("verify");

    expect(sent).toHaveLength(1);
    expect((await sessionUser(cookie))?.accountStatus).toBe("pending_verification");

    await verifyUser(sentAt(0).token);

    const session = await sessionUser(cookie);
    expect(session?.emailVerified).toBe(true);
    expect(session?.accountStatus).toBe("active");
  });

  it("does not reactivate a suspended account when its email is verified", async () => {
    const { user } = await createUser("suspended-verify");
    await setStatus(user.id, "suspended");

    await verifyUser(sentAt(0).token);

    // Suspended accounts have their sessions revoked, so verify the persisted
    // account rather than the now-invalid session.
    const stored = await storedUser(user.id);
    expect(stored?.emailVerified).toBe(true);
    expect(stored?.accountStatus).toBe("suspended");
  });

  it("does not reactivate a deactivated account when its email is verified", async () => {
    const { user } = await createUser("deactivated-verify");
    await setStatus(user.id, "deactivated");

    await verifyUser(sentAt(0).token);

    // Deactivated accounts have their sessions revoked, so verify the
    // persisted account rather than the now-invalid session.
    const stored = await storedUser(user.id);
    expect(stored?.emailVerified).toBe(true);
    expect(stored?.accountStatus).toBe("deactivated");
  });

  it("does not let an applicant change their own account status", async () => {
    const { cookie } = await createUser("status-update");
    const body = { accountStatus: "active" };

    await expect(
      auth.api.updateUser({
        body,
        headers: new Headers({ cookie }),
      })
    ).rejects.toThrow(/accountStatus is not allowed/i);

    expect((await sessionUser(cookie))?.accountStatus).toBe("pending_verification");
  });

  it("denies access when account status is missing", async () => {
    const { user, cookie } = await createUser("missing-status");
    await setStatus(user.id, null);

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(403);
    expect(me.body.error).toBe("account_invalid");
  });

  it("denies access when account status is invalid", async () => {
    const { user, cookie } = await createUser("invalid-status");
    await setStatus(user.id, "bogus");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(403);
    expect(me.body.error).toBe("account_invalid");
  });

  it("denies access when role is missing", async () => {
    const { user, cookie } = await createUser("missing-role");
    await setRole(user.id, null);

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(403);
    expect(me.body.error).toBe("account_invalid");
  });

  it("denies access when role is invalid", async () => {
    const { user, cookie } = await createUser("invalid-role");
    await setRole(user.id, "owner");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(403);
    expect(me.body.error).toBe("account_invalid");
  });
});

describe("backend account-status enforcement", () => {
  it("allows an active user to access a protected applicant resource", async () => {
    const { email, password } = await createUser("active");
    await verifyUser(sentAt(0).token);
    const cookie = await signIn(email, password);

    const probe = await getJson<{ success: boolean }>(`${probeBase}/probe`, cookie);
    expect(probe.status).toBe(200);
    expect(probe.body.success).toBe(true);

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(200);
    expect(me.body.account?.accountStatus).toBe("active");
  });

  it("lets a pending user read their own status but not applicant resources", async () => {
    const { cookie } = await createUser("pending");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(200);
    expect(me.body.account?.accountStatus).toBe("pending_verification");

    const probe = await getJson<{ error: string }>(`${probeBase}/probe`, cookie);
    expect(probe.status).toBe(403);
    expect(probe.body.error).toBe("email_verification_required");
  });

  it("lets a suspended user read their own restriction status but blocks applicant resources", async () => {
    const { user, cookie } = await createUser("suspended");
    await setStatus(user.id, "suspended");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(200);
    expect(me.body.account?.accountStatus).toBe("suspended");

    const probe = await getJson<{ error: string }>(`${probeBase}/probe`, cookie);
    expect(probe.status).toBe(403);
    expect(probe.body.error).toBe("account_inactive");
  });

  it("lets a deactivated user read their own restriction status but blocks applicant resources", async () => {
    const { user, cookie } = await createUser("deactivated");
    await setStatus(user.id, "deactivated");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(200);
    expect(me.body.account?.accountStatus).toBe("deactivated");

    const probe = await getJson<{ error: string }>(`${probeBase}/probe`, cookie);
    expect(probe.status).toBe(403);
    expect(probe.body.error).toBe("account_inactive");
  });

  it("rejects a previously valid session after the account status changes", async () => {
    const { user, email, password } = await createUser("stale");
    await verifyUser(sentAt(0).token);
    const cookie = await signIn(email, password);

    expect((await getJson(`${probeBase}/probe`, cookie)).status).toBe(200);

    await setStatus(user.id, "suspended");

    const probe = await getJson<{ error: string }>(`${probeBase}/probe`, cookie);
    expect(probe.status).toBe(403);
    expect(probe.body.error).toBe("account_inactive");

    const me = await getJson<AccountBody>(`${mainBase}/api/me`, cookie);
    expect(me.status).toBe(200);
    expect(me.body.account?.accountStatus).toBe("suspended");
  });

  it("returns 401 for /api/me without a session", async () => {
    const me = await getJson<{ error: string }>(`${mainBase}/api/me`);
    expect(me.status).toBe(401);
    expect(me.body.error).toBe("unauthenticated");
  });
});

describe("verification email resend", () => {
  it("uses Better Auth's built-in resend endpoint", async () => {
    const { email, cookie } = await createUser("resend");
    expect(sent).toHaveLength(1);

    await auth.api.sendVerificationEmail({
      body: { email },
      headers: new Headers({ cookie }),
    });
    expect(sent).toHaveLength(2);

    await verifyUser(sentAt(1).token);

    const session = await sessionUser(cookie);
    expect(session?.emailVerified).toBe(true);
    expect(session?.accountStatus).toBe("active");
  });
});

describe("regression", () => {
  it("keeps email/password sign-in working", async () => {
    const { email, password } = await createUser("signin");
    const cookie = await signIn(email, password);
    expect(cookie).toContain("better-auth.session_token");
  });

  it("preserves fieldOfStudy and deadlineAlerts", async () => {
    const { user, cookie } = await createUser("fields", {
      fieldOfStudy: "Physics",
      deadlineAlerts: false,
    });

    expect(user.fieldOfStudy).toBe("Physics");
    expect(user.deadlineAlerts).toBe(false);

    const body = { fieldOfStudy: "Chemistry", deadlineAlerts: true };
    await auth.api.updateUser({
      body,
      headers: new Headers({ cookie }),
    });

    const session = await sessionUser(cookie);
    expect(session?.fieldOfStudy).toBe("Chemistry");
    expect(session?.deadlineAlerts).toBe(true);
  });

  it("keeps health and Better Auth session endpoints working", async () => {
    const health = await getJson<{ success: boolean }>(`${mainBase}/api/health`);
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const { cookie } = await createUser("auth-endpoint");
    const res = await fetch(`${mainBase}/api/auth/get-session`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);

    const body = (await res.json()) as { user?: { role?: string } };
    expect(body.user?.role).toBe("applicant");
  });
});
