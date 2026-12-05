import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CorruptDataError, readJson } from "../lib/storage";
import { seedProgrammes, programmeIdFor } from "../lib/seed";
import { seedDefaults, resetToSeed, DATA_FILES, RESET_CONFIRMATION } from "../lib/seeding";
import { getProfile } from "../lib/repo";

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "scholarpath-test-"));
  process.env.SCHOLARPATH_DATA_DIR = dir;
});

afterEach(() => {
  delete process.env.SCHOLARPATH_DATA_DIR;
  fs.rmSync(dir, { recursive: true, force: true });
});

const read = (name: string) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const exists = (name: string) => fs.existsSync(path.join(dir, name));

describe("programme seed IDs", () => {
  it("are stable across calls", () => {
    const a = seedProgrammes().map((p) => p.id);
    const b = seedProgrammes().map((p) => p.id);
    expect(a).toEqual(b);
  });

  it("are derived from the acronym", () => {
    expect(programmeIdFor("IPCVai")).toBe("prog_ipcvai");
    expect(seedProgrammes().find((p) => p.acronym === "IPCVai")!.id).toBe("prog_ipcvai");
  });
});

describe("seedDefaults", () => {
  it("creates all four data files on an empty directory", () => {
    seedDefaults();
    for (const name of Object.values(DATA_FILES)) expect(exists(name)).toBe(true);
  });

  it("produces no orphaned application-to-programme references", () => {
    seedDefaults();
    const programmeIds = new Set(read(DATA_FILES.programmes).map((p: { id: string }) => p.id));
    const apps = read(DATA_FILES.applications);
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) expect(programmeIds.has(a.programmeId)).toBe(true);
  });

  it("does not create duplicates on repeated runs", () => {
    seedDefaults();
    const programmesBefore = read(DATA_FILES.programmes).length;
    const appsBefore = read(DATA_FILES.applications).length;
    const second = seedDefaults();
    expect(read(DATA_FILES.programmes).length).toBe(programmesBefore);
    expect(read(DATA_FILES.applications).length).toBe(appsBefore);
    expect(second.programmesAdded).toBe(0);
    expect(second.applicationsAdded).toBe(0);
    expect(second.profileCreated).toBe(false);
    expect(second.documentsCreated).toBe(false);
  });

  it("leaves existing profile, applications and programmes unchanged", () => {
    const customProfile = { id: "applicant_custom", name: "Test Applicant", nationality: "X", residence: "Y", degrees: [], courses: [], languages: [], experience: [], graduationDateDiscrepancy: "", verificationNotes: [], updatedAt: "2020-01-01T00:00:00.000Z" };
    const customApp = { id: "app_custom", programmeId: "prog_ipcvai", status: "applying", checklist: [{ id: "chk_1", label: "Passport", status: "ready" }], reminders: ["keep"], updatedAt: "2020-01-01T00:00:00.000Z" };
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), JSON.stringify(customProfile));
    fs.writeFileSync(path.join(dir, DATA_FILES.applications), JSON.stringify([customApp]));

    const summary = seedDefaults();

    expect(read(DATA_FILES.profile)).toEqual(customProfile);
    const apps = read(DATA_FILES.applications);
    expect(apps.find((a: { id: string }) => a.id === "app_custom")).toEqual(customApp);
    expect(apps.length).toBe(1 + summary.applicationsAdded);
    expect(summary.profileCreated).toBe(false);
  });

  it("does not duplicate programmes stored under older random IDs", () => {
    const legacy = { ...seedProgrammes()[0]!, id: "prog_1795808724320_legacy" };
    fs.writeFileSync(path.join(dir, DATA_FILES.programmes), JSON.stringify([legacy]));
    const summary = seedDefaults();
    const list = read(DATA_FILES.programmes);
    expect(list.filter((p: { acronym: string }) => p.acronym === legacy.acronym).length).toBe(1);
    expect(summary.programmesAdded).toBe(seedProgrammes().length - 1);
  });

  it("fills in only the programmes that are missing", () => {
    const all = seedProgrammes();
    const first = all[0]!;
    const rest = all.slice(1);
    fs.writeFileSync(path.join(dir, DATA_FILES.programmes), JSON.stringify([{ ...first, notes: "mine" }]));
    const summary = seedDefaults();
    const list = read(DATA_FILES.programmes);
    expect(list.find((p: { id: string }) => p.id === first.id).notes).toBe("mine");
    expect(summary.programmesAdded).toBe(rest.length);
  });
});

describe("corrupt JSON handling", () => {
  const corrupt = '{"id": "applicant_x", "name": ';

  it("readJson throws CorruptDataError and keeps the file", () => {
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), corrupt);
    expect(() => readJson(DATA_FILES.profile, null)).toThrow(CorruptDataError);
    expect(fs.readFileSync(path.join(dir, DATA_FILES.profile), "utf8")).toBe(corrupt);
  });

  it("seedDefaults refuses to replace a corrupt file and does not touch it", () => {
    fs.writeFileSync(path.join(dir, DATA_FILES.programmes), corrupt);
    expect(() => seedDefaults()).toThrow(CorruptDataError);
    expect(fs.readFileSync(path.join(dir, DATA_FILES.programmes), "utf8")).toBe(corrupt);
  });

  it("repo getters do not silently replace a corrupt profile with seed data", () => {
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), corrupt);
    expect(() => getProfile()).toThrow(CorruptDataError);
    expect(fs.readFileSync(path.join(dir, DATA_FILES.profile), "utf8")).toBe(corrupt);
  });

  it("error names the file and explains recovery", () => {
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), corrupt);
    try {
      readJson(DATA_FILES.profile, null);
      throw new Error("expected throw");
    } catch (err) {
      expect(err).toBeInstanceOf(CorruptDataError);
      const e = err as CorruptDataError;
      expect(e.file).toContain(DATA_FILES.profile);
      expect(e.message).toContain("NOT changed");
      expect(e.message).toContain("/api/seed/reset");
    }
  });
});

describe("resetToSeed", () => {
  it("refuses without explicit confirmation and changes nothing", () => {
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), '{"keep":true}');
    expect(() => resetToSeed(undefined)).toThrow();
    expect(() => resetToSeed("yes")).toThrow();
    expect(fs.readFileSync(path.join(dir, DATA_FILES.profile), "utf8")).toBe('{"keep":true}');
  });

  it("backs up original bytes before replacing, including corrupt files", () => {
    const original = '{"keep":true}';
    const corrupt = "{broken";
    fs.writeFileSync(path.join(dir, DATA_FILES.profile), original);
    fs.writeFileSync(path.join(dir, DATA_FILES.programmes), corrupt);

    const result = resetToSeed(RESET_CONFIRMATION);

    expect(result.backupDir).not.toBeNull();
    expect(fs.readFileSync(path.join(result.backupDir!, DATA_FILES.profile), "utf8")).toBe(original);
    expect(fs.readFileSync(path.join(result.backupDir!, DATA_FILES.programmes), "utf8")).toBe(corrupt);
    expect(read(DATA_FILES.profile).id).toBe("applicant_default");
  });

  it("leaves seeded data reference-consistent", () => {
    resetToSeed(RESET_CONFIRMATION);
    const ids = new Set(read(DATA_FILES.programmes).map((p: { id: string }) => p.id));
    for (const a of read(DATA_FILES.applications)) expect(ids.has(a.programmeId)).toBe(true);
  });
});

describe("personal data isolation", () => {
  it("public seed does not import or contain the personal seed", () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), "lib/seed.ts"), "utf8");
    expect(src).not.toMatch(/seed-personal/);
    expect(src).not.toMatch(/Faisal|BUBT|Jahangirnagar/);
  });

  it("no application source imports the personal seed", () => {
    // The public /api/seed and /api/seed/reset routes were removed in Phase 2B,
    // so only the library sources that still seed data are checked here.
    const files = ["lib/seeding.ts", "lib/repo.ts"];
    for (const f of files) {
      const src = fs.readFileSync(path.resolve(process.cwd(), f), "utf8");
      expect(src).not.toMatch(/seed-personal/);
    }
  });
});
