import type { Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { Auth } from "../src/auth/auth.js";
import { isAllowedTransition } from "../src/domain/application-status.js";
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
  event?: Record<string, unknown>;
  events?: Record<string, unknown>[];
}

let harness: AuthHarness;
let repositories: ReturnType<typeof memoryRepositories>;
let transactions: MemoryTransactionRunner;
let server: Server | undefined;
let base = "";
let user: Awaited<ReturnType<AuthHarness["createUser"]>>;

async function request(
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; body: Json }> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      cookie: user.cookie,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: res.status, body: (await res.json()) as Json };
}

async function createApplication(): Promise<string> {
  const res = await request("POST", "/api/applicant/applications", {
    schemeId: "scheme-events",
    programmeId: "programme-events",
  });
  expect(res.status).toBe(201);
  return String(res.body.item?.id);
}

beforeAll(async () => {
  harness = await createAuthHarness();
  repositories = memoryRepositories();
  const audit = new MemoryAuditRepository();
  transactions = new MemoryTransactionRunner([...Object.values(repositories), audit]);
  const mockPermissionService = {
    promoteAdmin: async () => ({
      userId: "",
      previousRole: "applicant",
      newRole: "admin",
    }),
  };
  const services = createApplicantServices({
    repos: repositories as unknown as ApplicantRepositories,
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
  transactions.mode = "ok";
  user = await harness.createUser("events");
  await harness.setRole(user.id, "applicant");
  await harness.setStatus(user.id, "active");
});

describe("application status registry", () => {
  it("allows only registered transitions for applicants", () => {
    expect(isAllowedTransition("applicant", "saved", "preparing")).toBe(true);
    expect(isAllowedTransition("applicant", "ready_to_submit", "submitted_external")).toBe(true);
    expect(isAllowedTransition("applicant", "under_review", "offer")).toBe(false);
    expect(isAllowedTransition("staff", "under_review", "offer")).toBe(true);
    expect(isAllowedTransition("staff", "accepted", "offer")).toBe(false);
  });
});

describe("application events", () => {
  it("appends a server-derived created event on application creation", async () => {
    const id = await createApplication();
    const events = await request("GET", `/api/applicant/applications/${id}/events`);
    expect(events.status, JSON.stringify(events.body)).toBe(200);
    expect(events.body.events).toHaveLength(1);
    expect(events.body.events?.[0]).toMatchObject({
      type: "created",
      actor: "applicant",
      toStatus: "saved",
    });
    expect(events.body.events?.[0]).not.toHaveProperty("fromStatus");
  });

  it("allows an applicant self-reported transition and derives fromStatus", async () => {
    const id = await createApplication();
    const res = await request("POST", `/api/applicant/applications/${id}/events`, {
      type: "status_changed",
      toStatus: "preparing",
    });
    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      type: "status_changed",
      actor: "applicant",
      fromStatus: "saved",
      toStatus: "preparing",
    });
    expect((repositories.application.rows.get(id) as { applicationStatus?: string } | undefined)?.applicationStatus).toBe("preparing");
  });

  it("rejects an applicant attempt to assert an official decision", async () => {
    const id = await createApplication();
    const res = await request("POST", `/api/applicant/applications/${id}/events`, {
      type: "status_changed",
      toStatus: "offer",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid_request");
    expect((repositories.application.rows.get(id) as { applicationStatus?: string } | undefined)?.applicationStatus).toBe("saved");
    expect(repositories.applicationEvent.rows).toHaveLength(1);
  });

  it("rejects unknown event types and client-supplied status fields", async () => {
    const id = await createApplication();
    const unknown = await request("POST", `/api/applicant/applications/${id}/events`, {
      type: "system_verified",
    });
    expect(unknown.status).toBe(400);

    const supplied = await request("POST", `/api/applicant/applications/${id}/events`, {
      type: "note",
      fromStatus: "saved",
      toStatus: "accepted",
      note: "attempt",
    });
    expect(supplied.status).toBe(400);
    expect((repositories.application.rows.get(id) as { applicationStatus?: string } | undefined)?.applicationStatus).toBe("saved");
  });

  it("keeps events append-only", async () => {
    const id = await createApplication();
    expect((await request("PATCH", `/api/applicant/applications/${id}/events/anything`, {})).status).toBe(404);
    expect((await request("DELETE", `/api/applicant/applications/${id}/events/anything`)).status).toBe(404);
  });

  it("rolls back status and event when the transaction fails", async () => {
    const id = await createApplication();
    transactions.mode = "fail-commit";
    const res = await request("POST", `/api/applicant/applications/${id}/events`, {
      type: "status_changed",
      toStatus: "preparing",
    });
    expect(res.status).toBe(500);
    expect((repositories.application.rows.get(id) as { applicationStatus?: string } | undefined)?.applicationStatus).toBe("saved");
    expect(repositories.applicationEvent.rows).toHaveLength(1);
  });
});
