import type { Server } from "node:http";
import express from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { Auth } from "../src/auth/auth.js";
import { authorize } from "../src/middleware/require-permission.js";
import type { Permission } from "../src/permissions/registry.js";
import { createPermissionService } from "../src/permissions/service.js";
import { createLogger } from "../src/utils/logger.js";
import {
  closeServer,
  createAuthHarness,
  listen,
  type AuthHarness,
} from "./support/auth-harness.js";
import {
  MemoryAssignmentRepository,
  MemoryAuditRepository,
  TestTransactionRunner,
} from "./support/permission-fakes.js";

interface JsonBody {
  success?: boolean;
  error?: string;
  reason?: string;
  message?: string;
  alreadyActive?: boolean;
  assignment?: { permission?: string; revokedAt?: string | null };
  assignments?: Array<{ permission: string }>;
}

let harness: AuthHarness;
let assignments: MemoryAssignmentRepository;
let audit: MemoryAuditRepository;
let transactions: TestTransactionRunner;
let service: ReturnType<typeof createPermissionService>;
let mainBase = "";
let probeBase = "";
let mainServer: Server | undefined;
let probeServer: Server | undefined;

type HarnessUser = Awaited<ReturnType<AuthHarness["createUser"]>>;

let superUser: HarnessUser;
let adminUser: HarnessUser;
let applicantUser: HarnessUser;
let superCookie: string;
let adminCookie: string;
let applicantCookie: string;

async function get(url: string, cookie?: string) {
  const res = await fetch(url, { headers: cookie ? { cookie } : undefined });
  return { status: res.status, body: (await res.json()) as JsonBody };
}

async function post(url: string, body: unknown, cookie?: string) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as JsonBody };
}

const grantBody = (permission = "applicants.read", targetUserId?: string) => ({
  targetUserId: targetUserId ?? adminUser.id,
  permission,
  reason: "Documented support access",
});

beforeAll(async () => {
  harness = await createAuthHarness();
  assignments = new MemoryAssignmentRepository();
  audit = new MemoryAuditRepository();
  transactions = new TestTransactionRunner(assignments, audit);
  const accountLookup = {
    async findById(id: string) {
      const ctx = await harness.auth.$context;
      const user = await ctx.internalAdapter.findUserById(id);
      if (!user) return null;
      const record = user as unknown as Record<string, unknown>;
      return {
        id: String(user.id),
        role: record.role as "applicant" | "admin" | "super_admin",
        accountStatus: String(record.accountStatus),
      };
    },
  };
  service = createPermissionService({
    assignments,
    audit,
    transactions,
    accounts: accountLookup,
    // The integration harness has no Mongo user collection. This delegate is
    // an honest test double: it re-reads the same Better Auth state, but it
    // does not emulate MongoDB snapshot isolation or write conflicts.
    transactionalAccounts: {
      async findByIdInTransaction(id, _session) {
        const account = await accountLookup.findById(id);
        if (
          !account ||
          (account.role !== "applicant" &&
            account.role !== "admin" &&
            account.role !== "super_admin") ||
          (account.accountStatus !== "pending_verification" &&
            account.accountStatus !== "active" &&
            account.accountStatus !== "suspended" &&
            account.accountStatus !== "deactivated")
        ) {
          return null;
        }
        return {
          role: account.role,
          accountStatus: account.accountStatus,
        };
      },
    },
    updateUserRole: async (_userId, _role, _session) => {
      // No-op for middleware tests; role changes are not exercised here.
    },
  });

  const auth = harness.auth as unknown as Auth;
  const app = createApp({
    env: harness.env,
    logger: createLogger("error"),
    auth,
    permissionService: service,
  });
  const main = await listen(app);
  mainBase = main.baseUrl;
  mainServer = main.server;

  const probe = express();
  probe.get(
    "/read",
    ...authorize(auth, service, "applicants.read"),
    (_req, res) => res.json({ success: true })
  );
  probe.get(
    "/sensitive",
    ...authorize(auth, service, "documents.view_sensitive"),
    (_req, res) => res.json({ success: true })
  );
  probe.get(
    "/manage",
    ...authorize(auth, service, "permissions.manage"),
    (_req, res) => res.json({ success: true })
  );
  const probeInstance = await listen(probe);
  probeBase = probeInstance.baseUrl;
  probeServer = probeInstance.server;
});

afterAll(async () => {
  if (mainServer) await closeServer(mainServer);
  if (probeServer) await closeServer(probeServer);
});

beforeEach(async () => {
  harness.sent.length = 0;
  assignments.restore([]);
  audit.restore([]);
  transactions.mode = "ok";
  audit.failNextAppend = false;

  const make = async (label: string, role: "super_admin" | "admin" | "applicant") => {
    const user = await harness.createUser(label);
    await harness.setRole(user.user.id, role);
    await harness.setStatus(user.user.id, "active");
    return user;
  };

  superUser = await make("perm-super", "super_admin");
  adminUser = await make("perm-admin", "admin");
  applicantUser = await make("perm-applicant", "applicant");
  superCookie = superUser.cookie;
  adminCookie = adminUser.cookie;
  applicantCookie = applicantUser.cookie;
});

describe("permission management route authorization", () => {
  it("returns 401 without a session", async () => {
    const res = await post(`${mainBase}/api/admin/permissions/grant`, grantBody());
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("unauthenticated");
  });

  it("denies an applicant actor", async () => {
    const res = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      applicantCookie
    );
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });

  it("denies an admin actor", async () => {
    const res = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      adminCookie
    );
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });

  it("allows a super admin to grant and list an assignment", async () => {
    const grant = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      superCookie
    );
    expect(grant.status).toBe(200);
    expect(grant.body.success).toBe(true);
    expect(grant.body.assignment?.permission).toBe("applicants.read");

    const list = await get(
      `${mainBase}/api/admin/permissions/${adminUser.id}`,
      superCookie
    );
    expect(list.status).toBe(200);
    expect(list.body.assignments?.map((item) => item.permission)).toEqual([
      "applicants.read",
    ]);
  });

  it("rejects invalid, super-admin-only and sensitive permissions", async () => {
    for (const [permission, code] of [
      ["not.a.permission", "invalid_permission"],
      ["permissions.manage", "permission_not_assignable"],
      ["admins.manage", "permission_not_assignable"],
      ["settings.manage", "permission_not_assignable"],
      ["documents.view_sensitive", "permission_not_assignable"],
    ] as const) {
      const res = await post(
        `${mainBase}/api/admin/permissions/grant`,
        grantBody(permission),
        superCookie
      );
      expect(res.status, permission).toBe(400);
      expect(res.body.error, permission).toBe(code);
    }
    expect(await assignments.listActiveByUser(adminUser.id)).toHaveLength(0);
  });

  it("rejects self-grant and non-admin targets", async () => {
    const self = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody("applicants.read", superUser.id),
      superCookie
    );
    expect(self.status).toBe(403);
    expect(self.body.error).toBe("self_management_forbidden");

    const applicant = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody("applicants.read", applicantUser.id),
      superCookie
    );
    expect(applicant.status).toBe(400);
    expect(applicant.body.error).toBe("target_not_admin");
  });

  it("rejects extra body fields that could attempt role assignment", async () => {
    const res = await post(
      `${mainBase}/api/admin/permissions/grant`,
      { ...grantBody(), role: "super_admin" },
      superCookie
    );
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid_request");
    expect(await assignments.listActiveByUser(adminUser.id)).toHaveLength(0);
  });

  it("treats a duplicate grant as idempotent", async () => {
    const first = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      superCookie
    );
    expect(first.status).toBe(200);

    const second = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      superCookie
    );
    expect(second.status).toBe(200);
    expect(second.body.alreadyActive).toBe(true);
    expect(await assignments.listActiveByUser(adminUser.id)).toHaveLength(1);
  });

  it("revokes an assignment and removes it from the active list", async () => {
    await post(`${mainBase}/api/admin/permissions/grant`, grantBody(), superCookie);
    const revoke = await post(
      `${mainBase}/api/admin/permissions/revoke`,
      grantBody(),
      superCookie
    );
    expect(revoke.status).toBe(200);
    expect(revoke.body.assignment?.revokedAt).not.toBeNull();

    const list = await get(
      `${mainBase}/api/admin/permissions/${adminUser.id}`,
      superCookie
    );
    expect(list.body.assignments).toEqual([]);
  });

  it("fails closed on audit insertion failure", async () => {
    audit.failNextAppend = true;
    const res = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      superCookie
    );
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("audit_write_failed");
    expect(await assignments.listActiveByUser(adminUser.id)).toHaveLength(0);
  });

  it("fails closed when transactions are unavailable", async () => {
    transactions.mode = "fail-before";
    const res = await post(
      `${mainBase}/api/admin/permissions/grant`,
      grantBody(),
      superCookie
    );
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("transaction_failed");
    expect(await assignments.listActiveByUser(adminUser.id)).toHaveLength(0);
  });
});

describe("permission middleware", () => {
  it("returns 401 without a session", async () => {
    const res = await get(`${probeBase}/read`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("unauthenticated");
  });

  it("denies an applicant", async () => {
    const res = await get(`${probeBase}/read`, applicantCookie);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe("permission_denied");
  });

  it("denies an admin with no assignment", async () => {
    const res = await get(`${probeBase}/read`, adminCookie);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe("permission_denied");
  });

  it("allows an admin with an active assignment and denies it immediately after revoke", async () => {
    await post(`${mainBase}/api/admin/permissions/grant`, grantBody(), superCookie);
    expect((await get(`${probeBase}/read`, adminCookie)).status).toBe(200);

    await post(`${mainBase}/api/admin/permissions/revoke`, grantBody(), superCookie);
    const after = await get(`${probeBase}/read`, adminCookie);
    expect(after.status).toBe(403);
    expect(after.body.reason).toBe("permission_denied");
  });

  it("allows a super admin implicitly for a non-sensitive permission", async () => {
    const res = await get(`${probeBase}/read`, superCookie);
    expect(res.status).toBe(200);
  });

  it("denies a super admin for the sensitive permission", async () => {
    const res = await get(`${probeBase}/sensitive`, superCookie);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe("sensitive_access_required");
  });

  it("denies a suspended admin even with a valid assignment", async () => {
    await post(`${mainBase}/api/admin/permissions/grant`, grantBody(), superCookie);
    await harness.setStatus(adminUser.id, "suspended");

    const res = await get(`${probeBase}/read`, adminCookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("account_inactive");
  });

  it("denies a pending admin even with a valid assignment", async () => {
    await post(`${mainBase}/api/admin/permissions/grant`, grantBody(), superCookie);
    await harness.setStatus(adminUser.id, "pending_verification");

    const res = await get(`${probeBase}/read`, adminCookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("email_verification_required");
  });

  it("fails closed for missing or invalid role/status", async () => {
    await harness.setRole(adminUser.id, null);
    const missingRole = await get(`${probeBase}/read`, adminCookie);
    expect(missingRole.status).toBe(403);
    expect(missingRole.body.error).toBe("account_invalid");

    await harness.setRole(adminUser.id, "admin");
    await harness.setStatus(adminUser.id, "bogus");
    const invalidStatus = await get(`${probeBase}/read`, adminCookie);
    expect(invalidStatus.status).toBe(403);
    expect(invalidStatus.body.error).toBe("account_invalid");
  });

  it("denies a super-admin-only permission to an admin even if a row is injected", async () => {
    await assignments.upsertActive({
      userId: adminUser.id,
      permission: "permissions.manage" as Permission,
      grantedBy: superUser.id,
      grantedAt: new Date(),
      reason: "Corrupt row injected by test",
    });

    const res = await get(`${probeBase}/manage`, adminCookie);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe("permission_denied");
  });

  it("denies the sensitive permission to an admin even if a row is injected", async () => {
    await assignments.upsertActive({
      userId: adminUser.id,
      permission: "documents.view_sensitive" as Permission,
      grantedBy: superUser.id,
      grantedAt: new Date(),
      reason: "Corrupt row injected by test",
    });

    const res = await get(`${probeBase}/sensitive`, adminCookie);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe("sensitive_access_required");
  });
});
