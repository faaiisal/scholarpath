import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  classifyVerificationError,
  hasVerificationToken,
  isVerifiedAccount,
  verifiedParamRequested,
} from "@/lib/verification-state";
import type { AuthenticatedAccount } from "@/lib/auth-state";

const verifiedAccount: AuthenticatedAccount = {
  id: "u1",
  email: "a@example.test",
  name: "A",
  emailVerified: true,
  role: "applicant",
  accountStatus: "active",
};

describe("verification-state", () => {
  it("token: a non-empty token is handed back, not trusted", () => {
    expect(hasVerificationToken("abc.def")).toBe(true);
    expect(hasVerificationToken("")).toBe(false);
    expect(hasVerificationToken(null)).toBe(false);
    expect(hasVerificationToken(undefined)).toBe(false);
  });

  it("verified: requires `1`/`true` AND authoritative account state", () => {
    expect(verifiedParamRequested("1")).toBe(true);
    expect(verifiedParamRequested("true")).toBe(true);
    expect(verifiedParamRequested("0")).toBe(false);
    expect(verifiedParamRequested(null)).toBe(false);
    expect(isVerifiedAccount(verifiedAccount)).toBe(true);
    expect(isVerifiedAccount({ ...verifiedAccount, emailVerified: false })).toBe(false);
    expect(isVerifiedAccount({ ...verifiedAccount, accountStatus: "pending_verification" })).toBe(false);
    // `?verified=1` alone (null account) is NOT success
    expect(isVerifiedAccount(null)).toBe(false);
  });

  it("expired: TOKEN_EXPIRED or expired -> expired", () => {
    expect(classifyVerificationError("TOKEN_EXPIRED")).toBe("expired");
    expect(classifyVerificationError("expired")).toBe("expired");
    expect(classifyVerificationError("token_expired")).toBe("expired");
  });

  it("failed: other Better Auth errors -> failed; none -> null", () => {
    expect(classifyVerificationError("INVALID_TOKEN")).toBe("failed");
    expect(classifyVerificationError("USER_NOT_FOUND")).toBe("failed");
    expect(classifyVerificationError("INVALID_USER")).toBe("failed");
    expect(classifyVerificationError("anything")).toBe("failed");
    expect(classifyVerificationError(null)).toBeNull();
    expect(classifyVerificationError(undefined)).toBeNull();
  });

  it("unauthenticated: null account is not verified", () => {
    expect(isVerifiedAccount(null)).toBe(false);
  });
});

describe("network-error state", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api";
  });

  it("getAuthenticatedAccount returns null on network error and is not verified", async () => {
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network"); }));
    const { getAuthenticatedAccount } = await import("@/lib/auth-state");
    const account = await getAuthenticatedAccount();
    expect(account).toBeNull();
    expect(isVerifiedAccount(account)).toBe(false);
    vi.unstubAllGlobals();
  });

  it("getAuthenticatedAccount returns null on non-ok and is not verified", async () => {
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    const { getAuthenticatedAccount } = await import("@/lib/auth-state");
    expect(await getAuthenticatedAccount()).toBeNull();
    expect(isVerifiedAccount(null)).toBe(false);
    vi.unstubAllGlobals();
  });
});
