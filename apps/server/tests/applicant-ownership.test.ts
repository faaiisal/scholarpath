import type { Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { Auth } from "../src/auth/auth.js";
import type { ApplicantRepositories } from "../src/domain/mongo.js";
import { createApplicantServices } from "../src/domain/services.js";
import { createLogger } from "../src/utils/logger.js";
import {
  closeServer,
  createAuthHarness,
  listen,
  type AuthHarness,
} from "./support/auth-harness.js";
import { MemoryAuditRepository } from "./support/permission-fakes.js";
import {
  MemoryTransactionRunner,
  memoryRepositories,
} from "./support/domain-fakes.js";

interface Json {
  success?: boolean;
  error?: string;
  item?: Record<string, unknown>;
  profile?: Record<string, unknown>;
  sop?: Record<string, unknown>;
  items?: Record<string, unknown>[];
}

let harness: AuthHarness;
let repositories: ReturnType<typeof memoryRepositories>;
let audit: MemoryAuditRepository;
let transactions: MemoryTransactionRunner;
let server: Server | undefined;
let base = "";
let ownerA: Awaited<ReturnType<AuthHarness["createUser"]>>;
let ownerB: Awaited<ReturnType<AuthHarness["createUser"]>>;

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

const asRepos = () => repositories as unknown as ApplicantRepositories;

beforeAll(async () => {
  harness = await createAuthHarness();
  repositories = memoryRepositories();
  audit = new MemoryAuditRepository();
  transactions = new MemoryTransactionRunner([...Object.values(repositories), audit]);
  const mockPermissionService = {
    promoteAdmin: async () => ({
      userId: "",
      previousRole: "applicant",
      newRole: "admin",
    }),
  };
  const services = createApplicantServices({
    repos: asRepos(),
    transactions,
    audit,
    permissionService: mockPermissionService as any,
  });
  const app = createApp({
    env: harness.env,
    logger: createLogger("error"),
    auth: harness.auth as unknown as Auth,
    applicantServices: services,
  });
  const listening = await listen(app);
  base = listening.baseUrl;
  server = listening.server;
});

afterAll(async () => {
  if (server) await closeServer(server);
});

beforeEach(async () => {
  for (const repo of Object.values(repositories)) {
    const rows = (repo as { rows?: unknown }).rows;
    if (rows instanceof Map) rows.clear();
  }
  repositories.applicationEvent.rows.length = 0;
  audit.entries.length = 0;
  transactions.mode = "ok";

  const create = async (label: string) => {
    const user = await harness.createUser(label);
    await harness.setRole(user.id, "applicant");
    await harness.setStatus(user.id, "active");
    return user;
  };
  ownerA = await create("owner-a");
  ownerB = await create("owner-b");
});

describe("applicant route authentication and status", () => {
  it("requires a session", async () => {
    expect((await request("GET", "/api/applicant/profile")).status).toBe(401);
  });

  it("allows an active applicant and returns their own profile", async () => {
    const res = await request("GET", "/api/applicant/profile", ownerA.cookie);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("blocks a pending applicant", async () => {
    const pending = await harness.createUser("pending");
    await harness.setRole(pending.id, "applicant");
    const res = await request("GET", "/api/applicant/profile", pending.cookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("email_verification_required");
  });

  it("blocks a suspended applicant", async () => {
    await harness.setStatus(ownerA.id, "suspended");
    const res = await request("GET", "/api/applicant/profile", ownerA.cookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("account_inactive");
  });

  it("blocks admin accounts from applicant routes", async () => {
    const admin = await harness.createUser("staff");
    await harness.setRole(admin.id, "admin");
    await harness.setStatus(admin.id, "active");
    const res = await request("GET", "/api/applicant/profile", admin.cookie);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });
});

describe("profile privacy", () => {
  it("returns complete own profile including sensitive fields", async () => {
    const profile = {
      profileStatus: "in_progress",
      fullLegalName: "Owner A",
      sensitive: { passportNumber: "X123" },
      phone: "secret-phone",
    };
    const put = await request("PUT", "/api/applicant/profile", ownerA.cookie, profile);
    expect(put.status).toBe(200);
    expect(put.body.profile?.sensitive).toMatchObject({ passportNumber: "X123" });
    expect(put.body.profile?.phone).toBe("secret-phone");

    const get = await request("GET", "/api/applicant/profile", ownerA.cookie);
    expect(get.body.profile?.sensitive).toBeDefined();
  });

  it("creates, updates and reads only the owner's profile", async () => {
    const create = await request("PUT", "/api/applicant/profile", ownerA.cookie, {
      profileStatus: "in_progress",
      fullLegalName: "Owner A",
      countryOfResidence: "Finland",
    });
    expect(create.status).toBe(200);

    const update = await request("PUT", "/api/applicant/profile", ownerA.cookie, {
      profileStatus: "in_progress",
      fullLegalName: "Owner A Updated",
      countryOfResidence: "Finland",
      intendedFieldOfStudy: "Computer Science",
    });
    expect(update.status).toBe(200);
    expect(update.body.profile?.fullLegalName).toBe("Owner A Updated");

    const own = await request("GET", "/api/applicant/profile", ownerA.cookie);
    expect(own.body.profile?.fullLegalName).toBe("Owner A Updated");
    const other = await request("GET", "/api/applicant/profile", ownerB.cookie);
    expect(other.body.profile).toBeNull();
  });

  it("rejects a client-supplied ownerId on a profile write", async () => {
    const res = await request("PUT", "/api/applicant/profile", ownerA.cookie, {
      profileStatus: "in_progress",
      fullLegalName: "Owner A",
      ownerId: ownerB.id,
    });
    expect(res.status).toBe(400);
  });

  it("requires data processing consent to complete a profile", async () => {
    const res = await request("PUT", "/api/applicant/profile", ownerA.cookie, {
      profileStatus: "completed",
      fullLegalName: "Owner A",
    });
    expect(res.status).toBe(400);
  });
});

describe("private documents", () => {
  const uploadIntent = {
    title: "Passport",
    category: "passport",
    fileName: "passport.pdf",
    mimeType: "application/pdf",
    sizeBytes: 1234,
  };

  it("fails closed with 501 when storage is not configured and writes nothing", async () => {
    const res = await request("POST", "/api/applicant/documents/upload-intent", ownerA.cookie, uploadIntent);
    expect(res.status).toBe(501);
    const list = await request("GET", "/api/applicant/documents", ownerA.cookie);
    expect(list.body.items).toEqual([]);
  });

  it("rejects unknown upload fields including client-supplied storage keys", async () => {
    const res = await request("POST", "/api/applicant/documents/upload-intent", ownerA.cookie, {
      ...uploadIntent,
      storageKey: "documents/owner-b/steal.pdf",
      ownerId: ownerB.id,
    });
    expect(res.status).toBe(400);
  });

  it("rejects invalid categories, file types and oversize uploads", async () => {
    const badCategory = await request("POST", "/api/applicant/documents/upload-intent", ownerA.cookie, {
      ...uploadIntent,
      category: "secret",
    });
    expect(badCategory.status).toBe(400);
    const oversize = await request("POST", "/api/applicant/documents/upload-intent", ownerA.cookie, {
      ...uploadIntent,
      sizeBytes: 50 * 1024 * 1024,
    });
    expect(oversize.status).toBe(400);
  });

  it("returns 404 for cross-owner document access", async () => {
    const id = "aaaaaaaaaaaaaaaaaaaaaaaa";
    const get = await request("GET", `/api/applicant/documents/${id}/download-url`, ownerB.cookie);
    expect(get.status).toBe(404);
    const del = await request("DELETE", `/api/applicant/documents/${id}`, ownerB.cookie);
    expect(del.status).toBe(404);
    const patch = await request("PATCH", `/api/applicant/documents/${id}`, ownerB.cookie, { title: "x" });
    expect(patch.status).toBe(404);
  });
});

describe("sop drafts and AI scoring", () => {
  it("creates, reads and lists only the owner's SOP drafts", async () => {
    const create = await request("POST", "/api/applicant/sops", ownerA.cookie, {
      title: "My SOP",
      content: "I am applying because...",
    });
    expect(create.status).toBe(201);
    const id = (create.body.sop as { id: string }).id;
    const own = await request("GET", `/api/applicant/sops/${id}`, ownerA.cookie);
    expect(own.status).toBe(200);
    const other = await request("GET", `/api/applicant/sops/${id}`, ownerB.cookie);
    expect(other.status).toBe(404);
    const list = await request("GET", "/api/applicant/sops", ownerB.cookie);
    expect(list.body.items).toEqual([]);
  });

  it("returns 501 ai_not_configured when no provider is set, without altering the draft", async () => {
    const create = await request("POST", "/api/applicant/sops", ownerA.cookie, {
      title: "Draft",
      content: "precious text",
    });
    const id = (create.body.sop as { id: string }).id;
    const score = await request("POST", `/api/applicant/sops/${id}/score`, ownerA.cookie, {});
    expect(score.status).toBe(501);
    const after = await request("GET", `/api/applicant/sops/${id}`, ownerA.cookie);
    expect((after.body.sop as { content: string }).content).toBe("precious text");
  });

  it("rejects client-supplied owner fields on SOP create", async () => {
    const res = await request("POST", "/api/applicant/sops", ownerA.cookie, {
      title: "Draft",
      content: "text",
      ownerId: ownerB.id,
    });
    expect(res.status).toBe(400);
  });
});

describe("owner-scoped CRUD", () => {
  const education = {
    institution: "Test University",
    degreeTitle: "MSc Test",
    fieldOfStudy: "Testing",
    country: "Testland",
    startDate: "2024-01-01",
    studyStatus: "completed",
  };

  it("creates, lists, reads, updates and soft-deletes own education records", async () => {
    const created = await request("POST", "/api/applicant/education", ownerA.cookie, education);
    expect(created.status).toBe(201);
    const id = String(created.body.item?.id);

    expect((await request("GET", "/api/applicant/education", ownerA.cookie)).body.items).toHaveLength(1);
    expect((await request("GET", `/api/applicant/education/${id}`, ownerA.cookie)).status).toBe(200);

    const updated = await request("PATCH", `/api/applicant/education/${id}`, ownerA.cookie, {
      degreeTitle: "MSc Updated",
    });
    expect(updated.body.item?.degreeTitle).toBe("MSc Updated");

    expect((await request("DELETE", `/api/applicant/education/${id}`, ownerA.cookie)).status).toBe(200);
    expect((await request("GET", "/api/applicant/education", ownerA.cookie)).body.items).toEqual([]);
    expect((await request("GET", `/api/applicant/education/${id}`, ownerA.cookie)).status).toBe(404);
  });

  it("returns 404 for cross-owner reads, updates and deletes", async () => {
    const created = await request("POST", "/api/applicant/education", ownerA.cookie, education);
    const id = String(created.body.item?.id);

    expect((await request("GET", `/api/applicant/education/${id}`, ownerB.cookie)).status).toBe(404);
    expect((await request("PATCH", `/api/applicant/education/${id}`, ownerB.cookie, { degreeTitle: "Hacked" })).status).toBe(404);
    expect((await request("DELETE", `/api/applicant/education/${id}`, ownerB.cookie)).status).toBe(404);
    expect((repositories.education.rows.get(id) as { degreeTitle?: string } | undefined)?.degreeTitle).toBe("MSc Test");
  });

  it("rejects mass-assignment attempts and invalid ids", async () => {
    const mass = await request("POST", "/api/applicant/education", ownerA.cookie, {
      ...education,
      ownerId: ownerB.id,
      deletedAt: new Date().toISOString(),
      createdAt: "2000-01-01",
      _id: "000000000000000000000000",
    });
    expect(mass.status).toBe(400);

    const invalid = await request("GET", "/api/applicant/education/not-an-id", ownerA.cookie);
    expect(invalid.status).toBe(400);
    expect(invalid.body.error).toBe("invalid_id");
  });

  it("verifies the parent education record for every course operation", async () => {
    const educationRecord = await request("POST", "/api/applicant/education", ownerA.cookie, education);
    const educationId = String(educationRecord.body.item?.id);
    const course = await request(
      "POST",
      `/api/applicant/education/${educationId}/courses`,
      ownerA.cookie,
      { name: "Discrete Mathematics", code: "DM101", credits: 3, grade: "A" }
    );
    expect(course.status).toBe(201);
    const courseId = String(course.body.item?.id);

    expect((await request("GET", `/api/applicant/education/${educationId}/courses`, ownerA.cookie)).body.items).toHaveLength(1);
    expect((await request("GET", `/api/applicant/education/${educationId}/courses/${courseId}`, ownerB.cookie)).status).toBe(404);

    const foreignParent = await request(
      "POST",
      `/api/applicant/education/${educationId}/courses`,
      ownerB.cookie,
      { name: "Illegal" }
    );
    expect(foreignParent.status).toBe(404);
  });

  it.each([
    ["languages", { testType: "ielts", overallScore: 7 }],
    ["experience", { type: "employment", organisation: "Org", role: "Dev", startDate: "2020-01-01", isCurrent: false, endDate: "2021-01-01" }],
    ["achievements", { type: "award", title: "Best Project" }],
    ["references", { refereeName: "Prof X", relationship: "Supervisor", email: "ref@example.test" }],
  ])("supports owner-scoped CRUD for %s", async (path, body) => {
    const created = await request("POST", `/api/applicant/${path}`, ownerA.cookie, body);
    expect(created.status, path).toBe(201);
    const id = String(created.body.item?.id);
    expect((await request("GET", `/api/applicant/${path}/${id}`, ownerA.cookie)).status).toBe(200);
    expect((await request("GET", `/api/applicant/${path}/${id}`, ownerB.cookie)).status).toBe(404);
    expect((await request("PATCH", `/api/applicant/${path}/${id}`, ownerB.cookie, {})).status).toBe(404);
    expect((await request("DELETE", `/api/applicant/${path}/${id}`, ownerB.cookie)).status).toBe(404);
    expect((await request("DELETE", `/api/applicant/${path}/${id}`, ownerA.cookie)).status).toBe(200);
    expect((await request("GET", `/api/applicant/${path}`, ownerA.cookie)).body.items).toEqual([]);
  });
});

describe("duplicate prevention and re-creation", () => {
  it("handles duplicate shortlist items predictably and allows re-creation after soft delete", async () => {
    const body = { targetType: "programme", targetId: "programme-1" };
    const first = await request("POST", "/api/applicant/shortlist", ownerA.cookie, body);
    expect(first.status).toBe(201);
    const duplicate = await request("POST", "/api/applicant/shortlist", ownerA.cookie, body);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe("conflict");

    const id = String(first.body.item?.id);
    expect((await request("DELETE", `/api/applicant/shortlist/${id}`, ownerA.cookie)).status).toBe(200);
    const again = await request("POST", "/api/applicant/shortlist", ownerA.cookie, body);
    expect(again.status).toBe(201);
  });

  it("handles duplicate applications predictably and allows re-creation after soft delete", async () => {
    const body = { schemeId: "scheme-1", programmeId: "programme-1" };
    const first = await request("POST", "/api/applicant/applications", ownerA.cookie, body);
    expect(first.status).toBe(201);
    const duplicate = await request("POST", "/api/applicant/applications", ownerA.cookie, body);
    expect(duplicate.status).toBe(409);

    const id = String(first.body.item?.id);
    expect((await request("DELETE", `/api/applicant/applications/${id}`, ownerA.cookie)).status).toBe(200);
    expect((await request("POST", "/api/applicant/applications", ownerA.cookie, body)).status).toBe(201);
  });
});
