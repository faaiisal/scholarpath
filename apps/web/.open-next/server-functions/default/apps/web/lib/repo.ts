import { readJson, writeJson, newId } from "./storage";
import type { ApplicantProfile, Programme, Assessment, Application, DocumentRecord, AuditEvent, Course, ChecklistItem } from "./types";
import { seedProfile, seedProgrammes, seedDocuments } from "./seed";

const K = {
  profile: "profile.json",
  programmes: "programmes.json",
  assessments: "assessments.json",
  applications: "applications.json",
  documents: "documents.json",
  audit: "audit.json",
};

export function getProfile(): ApplicantProfile {
  const p = readJson<ApplicantProfile | null>(K.profile, null);
  if (!p) {
    const s = seedProfile();
    writeJson(K.profile, s);
    return s;
  }
  return p;
}

export function saveProfile(p: ApplicantProfile) {
  p.updatedAt = new Date().toISOString();
  writeJson(K.profile, p);
}

export function getProgrammes(): Programme[] {
  const list = readJson<Programme[] | null>(K.programmes, null);
  if (!list) {
    const s = seedProgrammes();
    writeJson(K.programmes, s);
    return s;
  }
  return list;
}

export function saveProgrammes(list: Programme[]) {
  writeJson(K.programmes, list);
}

export function getProgramme(id: string) {
  return getProgrammes().find((p) => p.id === id);
}

export function upsertProgramme(p: Programme) {
  const list = getProgrammes();
  const idx = list.findIndex((x) => x.id === p.id);
  if (idx >= 0) list[idx] = p; else list.push(p);
  saveProgrammes(list);
}

export function getAssessments(): Assessment[] {
  return readJson<Assessment[]>(K.assessments, []);
}

export function saveAssessments(list: Assessment[]) {
  writeJson(K.assessments, list);
}

export function getApplications(): Application[] {
  const list = readJson<Application[] | null>(K.applications, null);
  if (!list) {
    // seed checklist per programme
    const apps = getProgrammes().map((p) => ({
      id: newId("app"),
      programmeId: p.id,
      status: p.status,
      checklist: defaultChecklist(),
      reminders: [],
      updatedAt: new Date().toISOString(),
    }));
    writeJson(K.applications, apps);
    return apps;
  }
  return list;
}

export function saveApplications(list: Application[]) {
  writeJson(K.applications, list);
}

export function getApplication(programmeId: string) {
  return getApplications().find((a) => a.programmeId === programmeId);
}

export function getDocuments(): DocumentRecord[] {
  const list = readJson<DocumentRecord[] | null>(K.documents, null);
  if (!list) {
    const s = seedDocuments();
    writeJson(K.documents, s);
    return s;
  }
  return list;
}

export function saveDocuments(list: DocumentRecord[]) {
  writeJson(K.documents, list);
}

export function getAudit(): AuditEvent[] {
  return readJson<AuditEvent[]>(K.audit, []);
}

export function addAudit(e: Omit<AuditEvent, "id" | "timestamp">) {
  const list = getAudit();
  list.unshift({ id: newId("audit"), timestamp: new Date().toISOString(), ...e });
  writeJson(K.audit, list.slice(0, 500));
}

export function defaultChecklist(): ChecklistItem[] {
  const items = [
    "Passport",
    "BSc certificate/transcript",
    "MSc certificate/transcript",
    "MOI letters",
    "IELTS/TOEFL",
    "CV",
    "Motivation letter",
    "Recommendation letters",
    "Course descriptions/syllabi",
    "Employment letters",
    "Grading-scale explanation",
    "Translations/notarizations",
    "Application fee (if any)",
    "Portfolio/video (if requested)",
    "Proof of residence/nationality",
  ];
  return items.map((label) => ({ id: newId("chk"), label, status: "not_started" }));
}

export function upsertCourse(c: Course) {
  const p = getProfile();
  const idx = p.courses.findIndex((x) => x.id === c.id);
  if (idx >= 0) p.courses[idx] = c; else p.courses.push(c);
  saveProfile(p);
}