import { afterEach, describe, expect, it, vi } from "vitest";

describe("listApplicationEvents", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("reads the events property returned by the API", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:4000/api");
    vi.resetModules();
    const event = {
      id: "event_1",
      ownerId: "owner_1",
      applicationId: "application_1",
      type: "status_changed",
      actor: "applicant",
      createdAt: "2026-12-11T00:00:00.000Z",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ success: true, events: [event] })))
    );

    const { listApplicationEvents } = await import("@/lib/applicant-client");
    await expect(listApplicationEvents("application_1")).resolves.toEqual([event]);
  });
});
