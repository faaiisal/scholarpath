import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmailVerificationToken } from "better-auth/api";

import {
  createResendEmailSender,
  passwordResetEmail,
  verificationEmail,
} from "../src/email/sender.js";
import { createLogger } from "../src/utils/logger.js";
import { createAuthHarness, TEST_SECRET } from "./support/auth-harness.js";

function tokenFrom(url: string): string {
  const match = url.match(/\/reset-password\/([^?]+)/);
  if (!match?.[1]) throw new Error("reset token missing from captured URL");
  return match[1];
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("transactional email sender", () => {
  it("sends verification and reset messages through the Resend HTTP API", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
    }) as unknown as typeof fetch;
    const sender = createResendEmailSender({
      apiKey: "test-key",
      from: "no-reply@example.test",
      logger: createLogger("error"),
      fetchImpl,
    });

    await verificationEmail(sender, {
      email: "applicant@example.test",
      name: "Applicant",
      url: "https://app.example.test/verify?token=secret-token",
    });
    await passwordResetEmail(sender, {
      email: "applicant@example.test",
      name: "Applicant",
      url: "https://app.example.test/reset?token=secret-token",
    });

    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toBe("https://api.resend.com/emails");
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    const body = JSON.parse(calls[0]?.init.body as string) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
    };
    expect(body.from).toBe("no-reply@example.test");
    expect(body.subject).toMatch(/verify/i);
    expect(body.html).toContain("secret-token");
  });

  it("fails closed without logging tokens or provider response bodies", async () => {
    const writes: string[] = [];
    vi.spyOn(process.stderr, "write").mockImplementation(((chunk: string) => {
      writes.push(chunk);
      return true;
    }) as never);
    const fetchImpl = vi.fn(async () => new Response("secret-provider-error", { status: 401 })) as unknown as typeof fetch;
    const sender = createResendEmailSender({
      apiKey: "test-key",
      from: "no-reply@example.test",
      logger: createLogger("error"),
      fetchImpl,
    });

    await expect(
      verificationEmail(sender, {
        email: "applicant@example.test",
        url: "https://app.example.test/verify?token=secret-token",
      })
    ).rejects.toThrow(/delivery failed/i);

    const logText = writes.join("\n");
    expect(logText).not.toContain("secret-token");
    expect(logText).not.toContain("secret-provider-error");
    expect(logText).not.toContain("applicant@example.test");
  });
});

describe("authentication email workflows", () => {
  it("requests a password reset, resets the password, and revokes old sessions", async () => {
    const harness = await createAuthHarness();
    const user = await harness.createUser("reset-flow");
    const originalCookie = user.cookie;

    const unknown = await harness.auth.api.requestPasswordReset({
      body: { email: `missing-${Date.now()}@example.test` },
    });
    expect(unknown.status).toBe(true);
    expect(harness.sentReset).toHaveLength(0);

    const requested = await harness.auth.api.requestPasswordReset({
      body: { email: user.email },
    });
    expect(requested.status).toBe(true);
    expect(harness.sentReset).toHaveLength(1);

    const token = tokenFrom(harness.sentReset[0]!.url);
    await harness.auth.api.resetPassword({
      body: { newPassword: "NewPassword123!", token },
    });

    const oldSession = await harness.auth.api.getSession({
      headers: new Headers({ cookie: originalCookie }),
      query: { disableCookieCache: true },
    });
    expect(oldSession).toBeNull();

    const newCookieHeaders = await harness.auth.api.signInEmail({
      body: { email: user.email, password: "NewPassword123!" },
      returnHeaders: true,
    });
    expect(newCookieHeaders.headers.get("set-cookie")).toContain(
      "better-auth.session_token"
    );
  });

  it("activates only a pending account on email verification", async () => {
    const harness = await createAuthHarness();
    const user = await harness.createUser("verify-flow");
    expect(harness.sent).toHaveLength(1);

    const token = harness.sent[0]!.token;
    await harness.auth.api.verifyEmail({ query: { token } });
    const session = await harness.sessionUser(user.cookie);
    expect(session?.emailVerified).toBe(true);
    expect(session?.accountStatus).toBe("active");
  });

  it("puts an absolute frontend callback in the verification link", async () => {
    const harness = await createAuthHarness();
    const callbackURL = "https://web.example.test/verify-email?verified=1";
    const user = await harness.createUser("absolute-callback", { callbackURL });

    expect(user.user.accountStatus).toBe("pending_verification");
    expect(harness.sent).toHaveLength(1);
    const link = new URL(harness.sent[0]!.url);
    expect(link.pathname).toMatch(/\/api\/auth\/verify-email$/);
    expect(link.searchParams.get("token")).toBeTruthy();
    expect(link.searchParams.get("callbackURL")).toBe(callbackURL);
  });

  it("activates the account when the link is verified without a browser session", async () => {
    const harness = await createAuthHarness();
    const { email } = await harness.createUser("no-session-verify");

    // No cookies are supplied: Better Auth verifies from the token alone.
    await harness.verifyUser(harness.sent[0]!.token);

    const ctx = await harness.auth.$context;
    const stored = await ctx.internalAdapter.findUserByEmail(email);
    expect(stored?.user.emailVerified).toBe(true);
    expect(
      (stored?.user as unknown as { accountStatus?: string }).accountStatus
    ).toBe("active");
  });

  it("does not activate an account for an invalid or expired token", async () => {
    const harness = await createAuthHarness();
    const { user, email } = await harness.createUser("bad-token");

    await expect(
      harness.auth.api.verifyEmail({ query: { token: "not-a-verification-token" } })
    ).rejects.toThrow();

    const expired = await createEmailVerificationToken(
      TEST_SECRET,
      email,
      undefined,
      -1,
      { userId: user.id }
    );
    await expect(
      harness.auth.api.verifyEmail({ query: { token: expired } })
    ).rejects.toThrow();

    const ctx = await harness.auth.$context;
    const stored = await ctx.internalAdapter.findUserByEmail(email);
    expect(stored?.user.emailVerified).toBe(false);
    expect(
      (stored?.user as unknown as { accountStatus?: string }).accountStatus
    ).toBe("pending_verification");
  });

  it("does not reveal whether an address exists when resending without a session", async () => {
    const harness = await createAuthHarness();
    const { email } = await harness.createUser("anonymous-resend");
    expect(harness.sent).toHaveLength(1);
    const callbackURL = "https://web.example.test/verify-email?verified=1";

    const unknown = await harness.auth.api.sendVerificationEmail({
      body: { email: `missing-${Date.now()}@example.test`, callbackURL },
    });
    expect(unknown.status).toBe(true);
    expect(harness.sent).toHaveLength(1);

    const known = await harness.auth.api.sendVerificationEmail({
      body: { email, callbackURL },
    });
    expect(known.status).toBe(true);
    expect(harness.sent).toHaveLength(2);
    expect(new URL(harness.sent[1]!.url).searchParams.get("callbackURL")).toBe(
      callbackURL
    );
  });

  it("ends the session on sign-out", async () => {
    const harness = await createAuthHarness();
    const { email, password } = await harness.createUser("signout-flow");
    const cookie = await harness.signIn(email, password);
    expect(await harness.sessionUser(cookie)).not.toBeNull();

    await harness.auth.api.signOut({
      headers: new Headers({ cookie }),
    });

    // The test harness returns undefined when getSession has no session.
    expect(await harness.sessionUser(cookie)).toBeFalsy();
  });
});
