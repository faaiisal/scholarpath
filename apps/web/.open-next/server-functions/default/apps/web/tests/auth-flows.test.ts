import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mocks = vi.hoisted(() => ({
  getSessionFromCookie: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/server-session", () => ({
  getSessionFromCookie: mocks.getSessionFromCookie,
}));

import { frontendCallbackURL } from "../lib/auth-callback";
import { redirectPathForAccount } from "../lib/auth-redirect";
import { requirePageSession } from "../lib/page-session";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
const readSource = (rel: string) =>
  fs.readFileSync(path.join(webRoot, rel), "utf8");

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(mocks.cookies).mockResolvedValue({ toString: () => "session=test" });
});

async function withStatus(status?: string, role = "applicant") {
  vi.mocked(mocks.getSessionFromCookie).mockResolvedValue({
    user: {
      id: "user_marker",
      email: "email_marker@example.test",
      name: "Name Marker",
      accountStatus: status,
      role,
    },
  });
}

describe("post-sign-in destination", () => {
  it.each([
    [{ role: "applicant", accountStatus: "active" }, "/dashboard"],
    [{ role: "admin", accountStatus: "active" }, "/admin/dashboard"],
    [{ role: "super_admin", accountStatus: "active" }, "/admin/dashboard"],
    [{ role: "applicant", accountStatus: "pending_verification" }, "/verify-email"],
    [{ role: "applicant", accountStatus: "suspended" }, "/account-status"],
    [{ role: "applicant", accountStatus: "deactivated" }, "/account-status"],
  ])("maps %j to %s", (account, expected) => {
    expect(redirectPathForAccount(account)).toBe(expected);
  });

  it("fails closed for a missing or unknown account state", () => {
    expect(redirectPathForAccount(null)).toBeNull();
    expect(redirectPathForAccount({ role: "applicant" })).toBeNull();
  });
});

describe("protected page gating", () => {
  it("redirects unauthenticated visitors to sign-in", async () => {
    vi.mocked(mocks.getSessionFromCookie).mockResolvedValue(null);
    await expect(requirePageSession()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it.each([
    ["pending_verification", "/verify-email"],
    ["suspended", "/account-status"],
    ["deactivated", "/account-status"],
  ])("redirects a %s account to %s", async (status, destination) => {
    await withStatus(status);
    await expect(requirePageSession()).rejects.toThrow(
      `NEXT_REDIRECT:${destination}`
    );
    expect(mocks.redirect).toHaveBeenCalledWith(destination);
  });

  it("allows an active account through", async () => {
    await withStatus("active");
    const session = await requirePageSession();
    expect(session.user.id).toBe("user_marker");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("absolute verification callbacks", () => {
  it("normalises relative paths without a browser", () => {
    expect(frontendCallbackURL("verify-email")).toBe("/verify-email");
  });

  it("uses the browser origin so Better Auth redirects to the web app", () => {
    vi.stubGlobal("window", { location: { origin: "https://web.example.test" } });
    expect(frontendCallbackURL("/verify-email?verified=1")).toBe(
      "https://web.example.test/verify-email?verified=1"
    );
  });

  it("wires the shared helpers into the auth forms", () => {
    const signIn = readSource("components/auth/sign-in-form.tsx");
    const signUp = readSource("components/auth/sign-up-form.tsx");
    const verify = readSource("app/verify-email/page.tsx");

    expect(signIn).toMatch(/redirectPathForAccount/);
    expect(signUp).toMatch(/frontendCallbackURL/);
    expect(verify).toMatch(/frontendCallbackURL/);
    expect(signUp + signIn + verify).not.toMatch(/callbackURL:\s*"\//);
  });
});
