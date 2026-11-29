import type { ApplicantProfile, DocumentRecord, Programme } from "./types";
export const CHECKED_AT = "2026-11-28";

// Deterministic: the same acronym always yields the same ID, so repeated
// seed runs cannot drift apart from the application records that point at it.
export function programmeIdFor(acronym: string): string {
  return `prog_${acronym.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

export function seedProgrammes(): Programme[] {
  const mk = (p: Partial<Programme> & Pick<Programme, "acronym" | "name">): Programme => ({
    id: programmeIdFor(p.acronym),
    countries: [],
    consortium: [],
    urls: {},
    intakeYear: 2027,
    deadlineTimezone: "Europe/Brussels",
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    sources: [],
    verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
    status: "none",
    ...p,
  });

  return [
    mk({
      acronym: "CYBERSURE",
      name: "CyberSure Erasmus Mundus Joint Master",
      countries: ["verify"],
      urls: { official: "https://www.cybersure-master.eu/admission/documents" },
      applicationDeadline: "2027-01-04T23:59:00+01:00",
      deadlineTimezone: "Europe/Brussels",
      englishPolicy: "Reported IELTS 6.5 overall / writing 6.0 (verify)",
      verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
      sources: [{ url: "https://www.cybersure-master.eu/admission/documents", title: "CYBERSURE admission documents", checkedAt: CHECKED_AT, origin: "user_supplied" }],
      notes: "English-test evidence deadline reported 18 Jan 2027 (verify).",
    }),
    mk({
      acronym: "DEAI",
      name: "Data Engineering and Artificial Intelligence",
      countries: ["verify"],
      urls: { official: "https://deai.ulb.be/home/students/admission/" },
      applicationDeadline: "2027-01-11T11:00:00Z",
      deadlineTimezone: "UTC",
      verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
      sources: [{ url: "https://deai.ulb.be/home/students/admission/", title: "DEAI admission", checkedAt: CHECKED_AT, origin: "user_supplied" }],
      notes: "Scholarship deadline reported 11 Jan 2027 11:00 UTC; reference letters by 18 Jan (verify).",
    }),
    mk({
      acronym: "EDISS",
      name: "Engineering of Data-Intensive Intelligent Software Systems",
      countries: ["verify"],
      urls: { official: "https://www.master-ediss.eu/admission/" },
      applicationDeadline: "2027-01-12T15:00:00+02:00",
      deadlineTimezone: "Europe/Helsinki",
      verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
      sources: [{ url: "https://www.master-ediss.eu/admission/", title: "EDISS admission", checkedAt: CHECKED_AT, origin: "user_supplied" }],
      notes: "Studies start August 2027 (verify).",
    }),
    mk({
      acronym: "IMLEX",
      name: "IMLEX Erasmus Mundus Joint Master",
      countries: ["verify"],
      urls: { official: "https://www.imlex.org/how-to-apply/admission-criteria/" },
      applicationOpen: "2026-12-02T00:00:00+02:00",
      applicationDeadline: "2027-01-13T23:59:00+02:00",
      deadlineTimezone: "Europe/Helsinki",
      verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
      sources: [{ url: "https://www.imlex.org/how-to-apply/admission-criteria/", title: "IMLEX admission criteria", checkedAt: CHECKED_AT, origin: "user_supplied" }],
    }),
    mk({
      acronym: "IPCVai",
      name: "IPCVai Erasmus Mundus Joint Master",
      countries: ["verify"],
      urls: { official: "https://ipcv.eu/application-and-selection/apply-now/" },
      applicationOpen: "2026-11-01T00:00:00+01:00",
      applicationDeadline: "2027-02-02T12:00:00+01:00",
      deadlineTimezone: "Europe/Paris",
      verificationStatus: "verified_official_2027_call",
      lastCheckedAt: CHECKED_AT,
      sources: [{ url: "https://ipcv.eu/application-and-selection/apply-now/", title: "IPCVai apply now", checkedAt: CHECKED_AT, origin: "user_supplied" }],
    }),
    mk({
      acronym: "DEMO-GENERIC",
      name: "Demo Generic Programme (labelled Demo)",
      countries: ["Demo"],
      verificationStatus: "demo",
      notes: "Demo record only. Not a verified programme.",
    }),
  ];
}

// Generic placeholder profile. Personal details are never stored in this file.
export function seedProfile(): ApplicantProfile {
  return {
    id: "applicant_default",
    name: "",
    nationality: "",
    residence: "",
    degrees: [],
    courses: [],
    languages: [],
    experience: [],
    graduationDateDiscrepancy: "",
    verificationNotes: [
      "162 local credits are not automatically ECTS; equivalence is programme-specific.",
      "MOI letters may support applications but do not automatically waive IELTS/TOEFL; check each programme.",
      "Waived courses are not completed graded courses.",
    ],
    updatedAt: new Date().toISOString(),
  };
}

// Generic document checklist: kinds only, no filenames, nothing marked as provided.
export function seedDocuments(): DocumentRecord[] {
  const kinds: [string, string][] = [
    ["passport", "Passport"],
    ["bsc_transcript", "Bachelor's transcript"],
    ["msc_transcript", "Master's transcript"],
    ["moi", "Medium of instruction letter"],
    ["cv", "CV"],
    ["ielts_toefl", "English test result"],
    ["references", "Recommendation letters"],
    ["experience_letter", "Employment letters"],
    ["police_clearance", "Police clearance"],
    ["national_id", "National ID"],
  ];
  return kinds.map(([kind, label]) => ({
    id: newPlaceholderId(kind),
    kind,
    filename: "",
    storageKey: "",
    verificationState: "missing",
    sourceNote: `${label}: not uploaded yet`,
  }));
}

function newPlaceholderId(kind: string): string {
  return `doc_${kind}`;
}
