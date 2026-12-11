import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test/api");

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getProgramme: vi.fn(),
}));

vi.mock("@/lib/server-session", () => ({
  getSession: mocks.getSession,
  unauthorizedResponse: () =>
    Response.json(
      { success: false, error: "unauthenticated", message: "Authentication required." },
      { status: 401 }
    ),
}));

vi.mock("@/lib/repo", () => ({
  getProgramme: mocks.getProgramme,
}));

import { GET } from "../app/api/compatibility/route";

function storedProgramme() {
  return {
    id: "prog_1",
    acronym: "TEST",
    name: "Test Programme",
    countries: ["Finland"],
    consortium: [],
    urls: { official: "https://example.test" },
    intakeYear: 2027,
    deadlineTimezone: "UTC",
    requirements: ["Minimum CGPA 3.0/4.0"],
    englishPolicy: "IELTS 6.5 overall",
    funding: "",
    documents: [],
    selectionCriteria: [],
    sources: [],
    verificationStatus: "verified_official_2027_call",
    lastCheckedAt: "2026-11-30",
    status: "applying",
    personalNotes: "PRIVATE_NOTE_MARKER",
    personalDeadlineOverride: "2099-01-01",
  };
}

const backendItems: Record<string, unknown[]> = {
  "/api/applicant/education?limit=100": [
    { degreeTitle: "B.Sc.", institution: "Test University", fieldOfStudy: "CS", result: { value: 3.6, scale: 4 } },
  ],
  "/api/applicant/languages?limit=100": [{ testType: "ielts", overallScore: 7 }],
  "/api/applicant/experience?limit=100": [],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const key = `${url.pathname}?${url.searchParams.toString()}`;
      return Response.json({ success: true, items: backendItems[key] ?? [] });
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function request(url: string) {
  return new Request(url, { headers: { cookie: "session=abc" } });
}

describe("compatibility route", () => {
  it("returns 401 without a session and never calls the backend", async () => {
    mocks.getSession.mockResolvedValue(null);
    const res = await GET(request("http://localhost/api/compatibility?programmeId=prog_1"));
    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("builds the report server-side from owner-scoped backend data", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", role: "applicant" } });
    mocks.getProgramme.mockReturnValue(storedProgramme());

    const res = await GET(request("http://localhost/api/compatibility?programmeId=prog_1"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; report: { checks: Array<{ status: string }>; programme: { id: string } } };
    expect(body.success).toBe(true);
    expect(body.report.programme.id).toBe("prog_1");
    expect(body.report.checks.map((c) => c.status)).toEqual([
      "meets_recorded_requirement",
      "meets_recorded_requirement",
    ]);

    // The session cookie is forwarded to the backend (ownership source), and
    // applicant-owned programme fields never reach the response.
    const calls = vi.mocked(fetch).mock.calls.map(([input]) => String(input));
    expect(calls).toHaveLength(3);
    expect(calls.every((url) => url.startsWith("http://api.test/api/applicant/"))).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/PRIVATE_NOTE_MARKER|personalNotes|personalDeadlineOverride/);
  });

  it("returns 404 for an unknown programme", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", role: "applicant" } });
    mocks.getProgramme.mockReturnValue(undefined);
    const res = await GET(request("http://localhost/api/compatibility?programmeId=nope"));
    expect(res.status).toBe(404);
  });

  it("returns 400 when programmeId is missing", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", role: "applicant" } });
    const res = await GET(request("http://localhost/api/compatibility"));
    expect(res.status).toBe(400);
  });
});
