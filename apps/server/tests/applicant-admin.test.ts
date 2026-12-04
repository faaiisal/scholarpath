import type { Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { Auth } from "../src/auth/auth.js";
import type { Account } from "../src/auth/account.js";
import type { ApplicantRepositories } from "../src/domain/mongo.js";
import { createApplicantServices } from "../src/domain/services.js";
import { createPermissionService } from "../src/permissions/service.js";
import { createLogger } from "../src/utils/logger.js";
import {
  closeServer,
  createAuthHarness,
  listen,
  type AuthHarness,
} from "./support/auth-harness.js";
import {
  fakeAccount,
  FakeUpdateUserRole,
  MemoryAssignmentRepository,
  MemoryAuditRepository,
  TestTransactionRunner,
} from "./support/permission-fakes.js";
import {
  MemoryTransactionRunner,
  memoryRepositories,
} from "./support/domain-fakes.js";

interface Json {
  success?: boolean;
  error?: string;
  reason?: string;
  event?: Record<string, unknown>;
  profile?: Record<string, unknown>;
  items?: Record<string, unknown>[];
}

let harness: AuthHarness;
let repositories: ReturnType<typeof memoryRepositories>;
let audit: MemoryAuditRepository;
let permissionAssignments: MemoryAssignmentRepository;
let permissionRunner: TestTransactionRunner;
let domainRunner: MemoryTransactionRunner;
let server: Server | undefined;
let base = "";
let superUser: Awaited<ReturnType<AuthHarness["createUser"]>>;
let adminUser: Awaited<ReturnType<AuthHarness["createUser"]>>;
let plainAdmin: Awaited<ReturnType<AuthHarness["createUser"]>>;
let applicant: Awaited<ReturnType<AuthHarness["createUser"]>>;

async function request(
  method: string,
  path: string,
  cookie?: string,
  body?: unknown
): Promise<{ status: number; body: Json }> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: res.status, body: (await res.json()) as Json };
}

function accountFrom(user: typeof superUser, role: Account["role"]): Account {
  return fakeAccount(user.id, role);
}

async function makeUser(label: string, role: "super_admin" | "admin" | "applicant") {
  const user = await harness.createUser(label);
  await harness.setRole(user.id, role);
  await harness.setStatus(user.id, "active");
  return user;
}

beforeAll(async () => {
  harness = await createAuthHarness();
  repositories = memoryRepositories();
  audit = new MemoryAuditRepository();
  permissionAssignments = new MemoryAssignmentRepository();
  permissionRunner = new TestTransactionRunner(permissionAssignments, audit);
  domainRunner = new MemoryTransactionRunner([...Object.values(repositories), audit]);

  const lookup = {
    async findById(id: string) {
      const ctx = await harness.auth.$context;
      const user = await ctx.internalAdapter.findUserById(id);
      if (!user) return null;
      const record = user as unknown as Record<string, unknown>;
      return {
        id: String(user.id),
        role: String(record.role) as "applicant" | "admin" | "super_admin",
        accountStatus: String(record.accountStatus),
      };
    },
  };
  const updateUserRole = new FakeUpdateUserRole();
  const permissionService = createPermissionService({
    assignments: permissionAssignments,
    audit,
    transactions: permissionRunner,
    accounts: lookup,
    transactionalAccounts: {
      async findByIdInTransaction(id) {
        const account = await lookup.findById(id);
        if (
          !account ||
          !["applicant", "admin", "super_admin"].includes(account.role) ||
          !["pending_verification", "active", "suspended", "deactivated"].includes(
            account.accountStatus
          )
        ) {
          return null;
        }
        return { role: account.role, accountStatus: account.accountStatus as never };
      },
    },
    updateUserRole: updateUserRole.update.bind(updateUserRole),
  });

  const applicantServices = createApplicantServices({
    repos: repositories as unknown as ApplicantRepositories,
    transactions: domainRunner,
    audit,
    permissionService,
  });

  const app = createApp({
    env: harness.env,
    logger: createLogger("error"),
    auth: harness.auth as unknown as Auth,
    permissionService,
    applicantServices,
  });
  const listening = await listen(app);
  base = listening.baseUrl;
  server = listening.server;

  superUser = await makeUser("admin-super", "super_admin");
  adminUser = await makeUser("admin-privileged", "admin");
  plainAdmin = await makeUser("admin-plain", "admin");
  applicant = await makeUser("admin-applicant", "applicant");

  for (const permission of ["applicants.read", "applicants.manage", "applications.read"] as const) {
    await permissionService.grant(accountFrom(superUser, "super_admin"), {
      targetUserId: adminUser.id,
      permission,
      reason: "Support team access",
    });
  }

  await applicantServices.profile.upsert(applicant.id, {
    profileStatus: "in_progress",
    fullLegalName: "Applicant One",
    phone: "private-phone",
    address: "private-address",
    dateOfBirth: "1990-01-01",
    sensitive: { passportNumber: "SECRET-PASSPORT" },
  });
  await applicantServices.references.create(applicant.id, {
    refereeName: "Referee One",
    relationship: "Supervisor",
    email: "private-referee@example.test",
    phone: "private-ref-phone",
    status: "not_requested",
  });
});

afterAll(async () => {
  if (server) await closeServer(server);
});

beforeEach(() => {
  audit.entries.length = 0;
  domainRunner.mode = "ok";
});

describe("administrative access boundaries", () => {
  it("denies applicants on administrative routes", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/profile?reason=support-check`,
      applicant.cookie
    );
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });

  it("denies an admin without the required permission", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/profile?reason=support-check`,
      plainAdmin.cookie
    );
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });

  it("requires an audit reason", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/profile`,
      adminUser.cookie
    );
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid_request");
  });

  it("returns a redacted profile and writes an audit entry", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/profile?reason=support-check`,
      adminUser.cookie
    );
    expect(res.status).toBe(200);
    expect(res.body.profile?.fullLegalName).toBe("Applicant One");
    expect(res.body.profile).not.toHaveProperty("sensitive");
    expect(res.body.profile).not.toHaveProperty("phone");
    expect(res.body.profile).not.toHaveProperty("address");
    expect(res.body.profile).not.toHaveProperty("dateOfBirth");

    expect(audit.entries.some((entry) => entry.action === "applicant_data.read")).toBe(true);
  });

  it("redacts referee contact details in administrative lists", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/references?reason=support-check`,
      adminUser.cookie
    );
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items?.[0]).not.toHaveProperty("email");
    expect(res.body.items?.[0]).not.toHaveProperty("phone");
  });

  it("allows an audited admin profile update", async () => {
    const res = await request(
      "PATCH",
      `/api/admin/applicants/${applicant.id}/profile?reason=correct-name`,
      adminUser.cookie,
      { fullLegalName: "Applicant Corrected" }
    );
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.profile?.fullLegalName).toBe("Applicant Corrected");
    expect(res.body.profile).not.toHaveProperty("sensitive");
    expect(audit.entries.some((entry) => entry.action === "applicant_data.update")).toBe(true);
  });

  it("allows implicit super-admin access without exposing sensitive fields", async () => {
    const res = await request(
      "GET",
      `/api/admin/applicants/${applicant.id}/profile?reason=platform-check`,
      superUser.cookie
    );
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.profile).not.toHaveProperty("sensitive");
  });

  it("allows a permitted staff status transition with an audit record", async () => {
    const created = await fetch(`${base}/api/applicant/applications`, {
      method: "POST",
      headers: { cookie: applicant.cookie, "content-type": "application/json" },
      body: JSON.stringify({ schemeId: "scheme-admin", programmeId: "programme-admin" }),
    });
    const application = (await created.json()) as { item?: { id?: string } };
    const id = String(application.item?.id);

    for (const toStatus of ["ready_to_submit", "submitted_external"]) {
      const res = await fetch(`${base}/api/applicant/applications/${id}/events`, {
        method: "POST",
        headers: { cookie: applicant.cookie, "content-type": "application/json" },
        body: JSON.stringify({ type: "status_changed", toStatus }),
      });
      expect(res.status).toBe(201);
    }

    const staff = await request(
      "POST",
      `/api/admin/applicants/${applicant.id}/applications/${id}/events?reason=provider-status-update`,
      adminUser.cookie,
      { type: "status_changed", toStatus: "under_review" }
    );
    expect(staff.status, JSON.stringify(staff.body)).toBe(201);
    expect(staff.body.event).toMatchObject({
      actor: "staff",
      fromStatus: "submitted_external",
      toStatus: "under_review",
    });
    expect(audit.entries.some((entry) => entry.action === "applicant_data.update")).toBe(true);
  });
});
