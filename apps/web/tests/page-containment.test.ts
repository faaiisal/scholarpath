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

describe("server pages do not read the legacy global applicant dataset", () => {
  it("no applicant page reads the legacy JSON repo or its dataset readers", () => {
    const files = [...walkSources(pageFile("app")), ...walkSources(pageFile("components"))];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      const rel = path.relative(webRoot, file);
      // Applicant-private pages/components must never import the legacy global
      // JSON store. Public programme detail content legitimately reads the
      // public programme record, so it is excluded.
      const isPublicProgrammePage = rel.includes("app/(app)/programmes/");
      if (!isPublicProgrammePage) {
        expect(src, `${rel} imports the legacy JSON repo`).not.toMatch(
          /from\s+["']@\/lib\/repo["']/
        );
      }
      expect(src, `${rel} reads a global dataset reader`).not.toMatch(
        /\bgetApplications\b|\bgetDocuments\b|\bgetAudit\b|\bgetAllAssessments\b|\bbuildAssessment\b/
      );
    }
  });

  it("applicant pages use the owner-scoped API client", () => {
    for (const rel of [
      "app/(app)/dashboard/page.tsx",
      "app/(app)/profile/page.tsx",
      "app/(app)/checklist/page.tsx",
      "app/(app)/education/page.tsx",
      "app/(app)/languages/page.tsx",
      "app/(app)/experience/page.tsx",
      "app/(app)/achievements/page.tsx",
      "app/(app)/references/page.tsx",
    ]) {
      const src = readPage(rel);
      expect(src, rel).toMatch(/@\/lib\/applicant-client/);
      expect(src, rel).not.toMatch(/from\s+["']@\/lib\/repo["']/);
    }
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
});

describe("sources page remains gated and unavailable", () => {
  it("redirects unauthenticated users to sign-in", async () => {
    vi.mocked(getPageSession).mockResolvedValueOnce(null);

    await expect(SourcesPage()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("renders only an unavailable placeholder for authenticated users", async () => {
    vi.mocked(getPageSession).mockResolvedValueOnce({
      user: { id: "user_marker", email: "email_marker@example.test" },
    });

    const output = JSON.stringify(await SourcesPage());
    expect(output).toMatch(/Sources unavailable/);
    expect(output).not.toMatch(
      /PRIVATE_|user_marker|email_marker@example\.test|storagePath|verificationState/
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
