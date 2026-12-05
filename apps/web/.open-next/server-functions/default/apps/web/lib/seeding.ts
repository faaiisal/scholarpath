import fs from "node:fs";
import path from "node:path";
import { dataDir, fileExists, readJson, writeJson } from "./storage";
import { seedProfile, seedProgrammes, seedDocuments } from "./seed";
import { defaultChecklist } from "./repo";
import type { Application, ApplicantProfile, DocumentRecord, Programme } from "./types";

export const DATA_FILES = {
  profile: "profile.json",
  programmes: "programmes.json",
  applications: "applications.json",
  documents: "documents.json",
} as const;

export const RESET_CONFIRMATION = "RESET";

export interface SeedSummary {
  profileCreated: boolean;
  documentsCreated: boolean;
  programmesAdded: number;
  applicationsAdded: number;
}

// Application ID is derived from the programme ID, so the same programme always
// maps to the same application ID across repeated seeding.
function applicationFor(p: Programme): Application {
  return {
    id: `app_${p.id}`,
    programmeId: p.id,
    status: p.status,
    checklist: defaultChecklist(),
    reminders: [],
    updatedAt: new Date().toISOString(),
  };
}

// Non-destructive. Creates only what is missing and never modifies existing records.
// Corrupt files throw CorruptDataError (via readJson) and are left untouched.
export function seedDefaults(): SeedSummary {
  const summary: SeedSummary = {
    profileCreated: false,
    documentsCreated: false,
    programmesAdded: 0,
    applicationsAdded: 0,
  };

  if (!fileExists(DATA_FILES.profile)) {
    writeJson(DATA_FILES.profile, seedProfile());
    summary.profileCreated = true;
  }
  if (!fileExists(DATA_FILES.documents)) {
    writeJson(DATA_FILES.documents, seedDocuments());
    summary.documentsCreated = true;
  }

  // Programme IDs come from the seed list once, and are reused for applications below.
  const seeded = seedProgrammes();
  const programmesExist = fileExists(DATA_FILES.programmes);
  const programmes = readJson<Programme[]>(DATA_FILES.programmes, []);
  // Match by ID or acronym: older installs used random programme IDs, and a
  // seed must not add a second copy of a programme the user already has.
  const knownIds = new Set(programmes.map((p) => p.id));
  const knownAcronyms = new Set(programmes.map((p) => p.acronym.toLowerCase()));
  const missingProgrammes = seeded.filter((p) => !knownIds.has(p.id) && !knownAcronyms.has(p.acronym.toLowerCase()));
  if (!programmesExist || missingProgrammes.length > 0) {
    const merged = [...programmes, ...missingProgrammes];
    writeJson(DATA_FILES.programmes, merged);
    summary.programmesAdded = missingProgrammes.length;
  }
  const allProgrammes = [...programmes, ...missingProgrammes];

  const applicationsExist = fileExists(DATA_FILES.applications);
  const applications = readJson<Application[]>(DATA_FILES.applications, []);
  const covered = new Set(applications.map((a) => a.programmeId));
  const missingApps = allProgrammes.filter((p) => !covered.has(p.id)).map(applicationFor);
  if (!applicationsExist || missingApps.length > 0) {
    writeJson(DATA_FILES.applications, [...applications, ...missingApps]);
    summary.applicationsAdded = missingApps.length;
  }

  return summary;
}

export interface ResetResult {
  backupDir: string | null;
  backedUp: string[];
  reset: string[];
}

// Destructive. Requires explicit confirmation, backs up every existing data file
// (raw bytes, so corrupt files are preserved too), then writes seed data.
// Audit history is kept. Only the four data files are replaced.
export function resetToSeed(confirm: unknown): ResetResult {
  if (confirm !== RESET_CONFIRMATION) {
    throw new Error(`Reset refused. Send {"confirm":"${RESET_CONFIRMATION}"} to proceed.`);
  }

  const dir = dataDir();
  const names = Object.values(DATA_FILES);
  const existing = names.filter((n) => fileExists(n));

  let backupDir: string | null = null;
  if (existing.length > 0) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    backupDir = path.join(dir, "backups", stamp);
    fs.mkdirSync(backupDir, { recursive: true });
    for (const n of existing) {
      fs.copyFileSync(path.join(dir, n), path.join(backupDir, n));
    }
  }

  const profile: ApplicantProfile = seedProfile();
  const documents: DocumentRecord[] = seedDocuments();
  const programmes = seedProgrammes();
  writeJson(DATA_FILES.profile, profile);
  writeJson(DATA_FILES.documents, documents);
  writeJson(DATA_FILES.programmes, programmes);
  writeJson(DATA_FILES.applications, programmes.map(applicationFor));

  return { backupDir, backedUp: existing, reset: names };
}
