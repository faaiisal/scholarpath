import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Programme } from "../lib/types";

const mocks = vi.hoisted(() => ({
  getPageSession: vi.fn(),
  requirePageSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("@/lib/page-session", () => mocks);

vi.mock("@/lib/repo", () => ({
  getProgramme: vi.fn(),
}));

import { redirect } from "next/navigation";
import { getPageSession, requirePageSession } from "@/lib/page-session";
import { getProgramme } from "@/lib/repo";
import { toPublicProgramme } from "../lib/public-programme";
import Dashboard from "../app/(app)/dashboard/page";
import ProfilePage from "../app/(app)/profile/page";
import ChecklistPage from "../app/(app)/checklist/page";
import SourcesPage from "../app/(app)/sources/page";
import ProgrammeDetail from "../app/(app)/programmes/[id]/page";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
const pageFile = (rel: string) => path.join(webRoot, rel);
const readPage = (rel: string) => fs.readFileSync(pageFile(rel), "utf8");

function walkSources(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "api" || entry.name === "ScholarPath-Local") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSources(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const synthetic: Programme = {
  id: "prog_synthetic",
  acronym: "SYN",
  name: "Synthetic Test Programme",
  countries: ["Testland"],
  consortium: ["Test University"],
  urls: { official: "https://example.test/official" },
  intakeYear: 2027,
  applicationDeadline: "2027-01-15T00:00:00.000Z",
  deadlineTimezone: "UTC",
  requirements: ["A test degree"],
  englishPolicy: "Test English policy",
  funding: "Fully funded",
  documents: ["Test transcript"],
  selectionCriteria: ["Test criteria"],
  contact: "test@example.test",
  sources: [{ url: "https://example.test/source", title: "Official source", checkedAt: "2026-01-01", origin: "verified" }],
  verificationStatus: "user_supplied",
  status: "applying",
  personalNotes: "PRIVATE_NOTE_MARKER",
  personalDeadlineOverride: "2099-12-31",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getProgramme).mockReturnValue(synthetic);
  // Mirror lib/page-session#requirePageSession without touching next/headers.
  vi.mocked(requirePageSession).mockImplementation(async () => {
    const session = await getPageSession();
    if (!session) redirect("/sign-in");
    return session;
  });
});

const gatedPages = [
  { name: "profile", rel: "app/(app)/profile/page.tsx", Page: ProfilePage, placeholder: /Profile unavailable/ },
  { name: "checklist", rel: "app/(app)/checklist/page.tsx", Page: ChecklistPage, placeholder: /Checklist unavailable/ },
  { name: "sources", rel: "app/(app)/sources/page.tsx", Page: SourcesPage, placeholder: /Sources unavailable/ },
];

describe("server pages do not read the global applicant dataset", () => {
  it("dashboard has no personal-data dependency and forces dynamic rendering", () => {
    const src = readPage("app/(app)/dashboard/page.tsx");
    expect(src).toMatch(/getPageSession/);
    expect(src).toMatch(/export const dynamic = "force-dynamic"/);
    expect(src).not.toMatch(
      /\bgetProfile\b|\bgetApplications?\b|\bgetDocuments\b|\bgetAudit\b|\bgetAllAssessments\b|\bbuildAssessment\b/
    );
  });

  it.each(gatedPages)("$name page is session-gated and renders no applicant data", ({ rel }) => {
    const src = readPage(rel);
    expect(src).toMatch(/requirePageSession/);
    expect(src).toMatch(/export const dynamic = "force-dynamic"/);
    expect(src).not.toMatch(/\bfetch\s*\(|\/api\//);
    expect(src).not.toMatch(
      /\bgetProfile\b|\bgetApplications?\b|\bgetDocuments\b|\bgetAudit\b|\bgetAllAssessments\b|\bbuildAssessment\b/
    );
  });

  it("public programme detail only reads public programme data", () => {
    const src = readPage("app/(app)/programmes/[id]/page.tsx");
    expect(src).toMatch(/\bgetProgramme\b/);
    expect(src).toMatch(/toPublicProgramme/);
    expect(src).not.toMatch(
      /\bgetApplication\b|\bgetApplications\b|\bgetProfile\b|\bgetDocuments\b|\bgetAudit\b|\bbuildAssessment\b/
    );
    expect(src).not.toMatch(/personalNotes|personalDeadlineOverride|Application status|Subject fit|Checklist items/);
  });

  it("no page or component imports a personal dataset reader", () => {
    const files = [...walkSources(pageFile("app")), ...walkSources(pageFile("components"))];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      expect(src, path.relative(webRoot, file)).not.toMatch(
        /\bgetProfile\b|\bgetApplications\b|\bgetDocuments\b|\bgetAudit\b|\bgetAllAssessments\b|\bbuildAssessment\b/
      );
    }
  });
});

describe("dashboard session gate", () => {
  it("redirects unauthenticated users to sign-in", async () => {
    vi.mocked(getPageSession).mockResolvedValueOnce(null);

    await expect(Dashboard()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("renders only an unavailable placeholder for authenticated users", async () => {
    vi.mocked(getPageSession).mockResolvedValueOnce({
      user: { id: "user_marker", email: "email_marker@example.test" },
    });

    const output = JSON.stringify(await Dashboard());
    expect(output).toMatch(/Personal dashboard unavailable/);
    expect(output).not.toMatch(
      /BSc CGPA|degrees|checklist|verificationState|user_marker|email_marker@example\.test/
    );
  });
});

describe("applicant pages are session-gated or unavailable", () => {
  it.each(gatedPages)("$name redirects unauthenticated users and renders no data when signed in", async ({ Page, placeholder }) => {
    vi.mocked(getPageSession).mockResolvedValueOnce(null);
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirect).toHaveBeenCalledWith("/sign-in");

    vi.mocked(getPageSession).mockResolvedValueOnce({
      user: { id: "user_marker", email: "email_marker@example.test" },
    });
    const output = JSON.stringify(await Page());
    expect(output).toMatch(placeholder);
    expect(output).not.toMatch(
      /PRIVATE_|user_marker|email_marker@example\.test|BSc CGPA|verificationState|Application status|Checklist items|Subject fit|Assessment \(not an official decision\)/
    );
  });
});

describe("public programme rendering", () => {
  it("projects away applicant-owned fields", () => {
    const pub = toPublicProgramme(synthetic);
    for (const field of ["status", "personalNotes", "personalDeadlineOverride", "notes", "originalDatasetIds"]) {
      expect(pub, field).not.toHaveProperty(field);
    }
    expect(JSON.stringify(pub)).not.toMatch(/PRIVATE_NOTE_MARKER/);
  });

  it("renders scholarship content without private application or assessment data", async () => {
    const output = JSON.stringify(
      await ProgrammeDetail({ params: Promise.resolve({ id: synthetic.id }) })
    );

    expect(output).toMatch(/Synthetic Test Programme/);
    expect(output).toMatch(/Fully funded/);
    expect(output).toMatch(/Official source/);
    expect(output).not.toMatch(
      /PRIVATE_NOTE_MARKER|personalNotes|personalDeadlineOverride|Application status|Checklist items|Subject fit|Assessment \(not an official decision\)|applying/
    );
  });
});
