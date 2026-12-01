import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as profileRoute from "../app/api/profile/route";
import * as applicationsRoute from "../app/api/applications/route";
import * as documentsRoute from "../app/api/documents/route";
import * as auditRoute from "../app/api/audit/route";
import * as programmesRoute from "../app/api/programmes/route";
import * as programmeRoute from "../app/api/programmes/[id]/route";

const apiDir = fileURLToPath(new URL("../app/api/", import.meta.url));

let dataDir: string;

const unauthorized = (url: string, init: RequestInit = {}) => new Request(url, init);

const authenticated = (url: string, init: RequestInit = {}) =>
  new Request(url, {
    ...init,
    headers: { cookie: "better-auth.session_token=test-session", ...(init.headers ?? {}) },
  });

const validProgramme = {
  acronym: "TEST",
  name: "Test Programme",
  intakeYear: 2027,
  deadlineTimezone: "Europe/Berlin",
  verificationStatus: "user_supplied",
};

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "scholarpath-api-test-"));
  process.env.SCHOLARPATH_DATA_DIR = dataDir;
  process.env.NEXT_PUBLIC_API_URL = "http://auth.test/api";
  // Pretend the existing Better Auth endpoint accepts the forwarded cookie.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      new Response(JSON.stringify({ user: { id: "user_1" }, session: { id: "sess_1" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    )
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.SCHOLARPATH_DATA_DIR;
  delete process.env.NEXT_PUBLIC_API_URL;
  fs.rmSync(dataDir, { recursive: true, force: true });
});

describe("legacy personal-data endpoints are not reachable", () => {
  const endpoints = [
    {
      name: "GET /api/profile",
      make: (auth: boolean) => (auth ? authenticated : unauthorized)("http://localhost/api/profile"),
      run: (req: Request) => profileRoute.GET(req),
    },
    {
      name: "PUT /api/profile",
      make: (auth: boolean) =>
        (auth ? authenticated : unauthorized)("http://localhost/api/profile", {
          method: "PUT",
          body: JSON.stringify({ name: "Injected" }),
        }),
      run: (req: Request) => profileRoute.PUT(req),
    },
    {
      name: "GET /api/applications",
      make: (auth: boolean) => (auth ? authenticated : unauthorized)("http://localhost/api/applications"),
      run: (req: Request) => applicationsRoute.GET(req),
    },
    {
      name: "PUT /api/applications",
      make: (auth: boolean) =>
        (auth ? authenticated : unauthorized)("http://localhost/api/applications", {
          method: "PUT",
          body: JSON.stringify([{ id: "app_1", status: "submitted" }]),
        }),
      run: (req: Request) => applicationsRoute.PUT(req),
    },
    {
      name: "GET /api/documents",
      make: (auth: boolean) => (auth ? authenticated : unauthorized)("http://localhost/api/documents"),
      run: (req: Request) => documentsRoute.GET(req),
    },
    {
      name: "GET /api/audit",
      make: (auth: boolean) => (auth ? authenticated : unauthorized)("http://localhost/api/audit"),
      run: (req: Request) => auditRoute.GET(req),
    },
  ];

  it("returns 401 to unauthenticated callers and reads no global data", async () => {
    for (const endpoint of endpoints) {
      const res = await endpoint.run(endpoint.make(false));
      expect(res.status, endpoint.name).toBe(401);
      const body = await res.json();
      expect(body).toMatchObject({ success: false, error: "unauthenticated" });
    }
    // The handlers must not touch the global JSON dataset.
    expect(fs.readdirSync(dataDir)).toEqual([]);
  });

  it("returns 403 even to authenticated callers until ownership exists", async () => {
    for (const endpoint of endpoints) {
      const res = await endpoint.run(endpoint.make(true));
      expect(res.status, endpoint.name).toBe(403);
      const body = await res.json();
      expect(body.reason).toBe("legacy_global_dataset");
      // The denied response must not leak any part of the dataset.
      const text = JSON.stringify(body);
      expect(text).not.toMatch(/degrees|checklist|verificationState|storagePath|"applications"|"documents"/);
    }
    expect(fs.readdirSync(dataDir)).toEqual([]);
  });
});

describe("export / import / seed / seed-reset routes are removed", () => {
  it("has no route handler files for the dangerous endpoints", () => {
    for (const rel of ["export/route.ts", "import/route.ts", "seed/route.ts", "seed/reset/route.ts"]) {
      expect(fs.existsSync(path.join(apiDir, rel)), `${rel} must not exist`).toBe(false);
    }
  });

  it("has no remaining API route that touches the global personal dataset", () => {
    const routeFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name === "route.ts") routeFiles.push(full);
      }
    };
    walk(apiDir);

    expect(routeFiles.length).toBeGreaterThan(0);
    for (const file of routeFiles) {
      const src = fs.readFileSync(file, "utf8");
      const rel = path.relative(apiDir, file);
      expect(src, `${rel} reads personal data`).not.toMatch(
        /\bgetProfile\b|\bgetApplications\b|\bgetDocuments\b|\bgetAudit\b/
      );
      expect(src, `${rel} mutates personal data`).not.toMatch(
        /\bsaveProfile\b|\bsaveApplications\b|\bsaveDocuments\b|\bresetToSeed\b|\bseedDefaults\b/
      );
    }
  });
});

describe("programme writes are disabled until role-based permissions exist", () => {
  const storedProgramme = {
    ...validProgramme,
    id: "prog_existing",
    countries: [],
    consortium: [],
    urls: {},
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    sources: [],
    status: "applying",
    personalNotes: "PRIVATE_NOTE_MARKER",
    personalDeadlineOverride: "2099-01-01",
  };
  const programmesFile = () => path.join(dataDir, "programmes.json");

  it("rejects unauthenticated create and update without writing", async () => {
    const create = await programmesRoute.POST(
      unauthorized("http://localhost/api/programmes", {
        method: "POST",
        body: JSON.stringify(validProgramme),
      })
    );
    expect(create.status).toBe(401);

    const update = await programmeRoute.PUT(
      unauthorized("http://localhost/api/programmes/prog_1", {
        method: "PUT",
        body: JSON.stringify({ name: "Hijacked" }),
      }),
      { params: Promise.resolve({ id: "prog_1" }) }
    );
    expect(update.status).toBe(401);

    expect(fs.readdirSync(dataDir)).toEqual([]);
  });

  it("rejects authenticated create and update without modifying stored data", async () => {
    const original = JSON.stringify([storedProgramme]);
    fs.writeFileSync(programmesFile(), original);

    const create = await programmesRoute.POST(
      authenticated("http://localhost/api/programmes", {
        method: "POST",
        body: JSON.stringify(validProgramme),
      })
    );
    expect(create.status).toBe(403);
    expect((await create.json()).reason).toBe("programme_writes_disabled");

    const update = await programmeRoute.PUT(
      authenticated("http://localhost/api/programmes/prog_existing", {
        method: "PUT",
        body: JSON.stringify({ name: "Hijacked" }),
      }),
      { params: Promise.resolve({ id: "prog_existing" }) }
    );
    expect(update.status).toBe(403);
    expect((await update.json()).reason).toBe("programme_writes_disabled");

    expect(fs.readFileSync(programmesFile(), "utf8")).toBe(original);
  });
});

describe("public programme reads expose only public scholarship fields", () => {
  const privateFields = ["status", "personalNotes", "personalDeadlineOverride"];

  beforeEach(() => {
    const base = {
      acronym: "TEST",
      name: "Test Programme",
      countries: [],
      consortium: [],
      urls: {},
      intakeYear: 2027,
      deadlineTimezone: "Europe/Berlin",
      requirements: [],
      englishPolicy: "",
      funding: "",
      documents: [],
      selectionCriteria: [],
      sources: [],
      verificationStatus: "user_supplied",
    };
    fs.writeFileSync(
      path.join(dataDir, "programmes.json"),
      JSON.stringify([
        { ...base, id: "prog_public_1", status: "applying", personalNotes: "PRIVATE_NOTE_ONE", personalDeadlineOverride: "2099-01-01" },
        { ...base, id: "prog_public_2", status: "interested", personalNotes: "PRIVATE_NOTE_TWO", personalDeadlineOverride: "2099-02-02" },
      ])
    );
  });

  it("serves the programme list without applicant-owned fields", async () => {
    const res = await programmesRoute.GET(new Request("http://localhost/api/programmes"));
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(list).toHaveLength(2);
    for (const item of list) {
      expect(item).toMatchObject({ acronym: "TEST", name: "Test Programme" });
      for (const field of privateFields) expect(item, field).not.toHaveProperty(field);
    }
    expect(JSON.stringify(list)).not.toMatch(/PRIVATE_NOTE/);
  });

  it("serves programme detail without applicant-owned fields", async () => {
    const res = await programmeRoute.GET(new Request("http://localhost/api/programmes/prog_public_1"), {
      params: Promise.resolve({ id: "prog_public_1" }),
    });
    expect(res.status).toBe(200);
    const item = await res.json();
    expect(item.id).toBe("prog_public_1");
    for (const field of privateFields) expect(item, field).not.toHaveProperty(field);
    expect(JSON.stringify(item)).not.toMatch(/PRIVATE_NOTE/);
  });

  it("does not filter public results by private application status", async () => {
    const res = await programmesRoute.GET(
      new Request("http://localhost/api/programmes?status=applying")
    );
    expect(res.status).toBe(200);
    // The former `?status=` filter leaked tracking status through membership.
    expect(await res.json()).toHaveLength(2);
  });
});

describe("public programme search matches only public fields", () => {
  const base = {
    countries: ["Testland"],
    consortium: ["Test University"],
    urls: {},
    intakeYear: 2027,
    deadlineTimezone: "Europe/Berlin",
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    sources: [],
    verificationStatus: "user_supplied",
  };

  beforeEach(() => {
    fs.writeFileSync(
      path.join(dataDir, "programmes.json"),
      JSON.stringify([
        {
          ...base,
          id: "prog_search_public",
          acronym: "PUBSIG",
          name: "Public Signal Programme",
          notes: "INTERNAL_NOTE_MARKER",
        },
        {
          ...base,
          id: "prog_search_private",
          acronym: "OTHERSIG",
          name: "Other Programme",
          notes: "SECRET_EDITORIAL_MARKER",
        },
      ])
    );
  });

  it("does not match internal notes", async () => {
    for (const q of ["INTERNAL_NOTE_MARKER", "SECRET_EDITORIAL_MARKER", "note_marker"]) {
      const res = await programmesRoute.GET(
        new Request(`http://localhost/api/programmes?q=${encodeURIComponent(q)}`)
      );
      expect(res.status, q).toBe(200);
      expect(await res.json(), q).toHaveLength(0);
    }
  });

  it("still matches public fields", async () => {
    const cases: Array<[string, string]> = [
      ["PUBSIG", "prog_search_public"],
      ["public signal", "prog_search_public"],
      ["Testland", "prog_search_public"],
      ["Test University", "prog_search_public"],
      ["OTHERSIG", "prog_search_private"],
    ];
    for (const [q, id] of cases) {
      const res = await programmesRoute.GET(
        new Request(`http://localhost/api/programmes?q=${encodeURIComponent(q)}`)
      );
      const list = await res.json();
      expect(list.map((p: { id: string }) => p.id), q).toContain(id);
      expect(JSON.stringify(list), q).not.toMatch(/NOTE_MARKER|EDITORIAL_MARKER/);
    }
  });
});

