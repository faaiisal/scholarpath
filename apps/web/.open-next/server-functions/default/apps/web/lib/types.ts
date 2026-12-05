export type VerificationStatus =
  | "verified_official_2027_call"
  | "official_page_found_2027_unconfirmed"
  | "user_supplied"
  | "needs_review"
  | "demo";

export type ProgrammeStatus = "interested" | "applying" | "submitted" | "rejected" | "archived" | "none";

export type CourseStatus = "completed" | "waived";

export type SubjectFit = "strong" | "moderate" | "weak" | "unknown";
export type EligibilityStatus = "confirmed" | "likely" | "unclear" | "likely_not_eligible";
export type ScholarshipCompetitiveness = "high" | "medium" | "low" | "unknown";

export interface Course {
  id: string;
  degreeId: string;
  institution: string;
  code?: string;
  name: string;
  localCredits: number;
  grade?: string;
  status: CourseStatus;
  source: string;
  topics: string[];
  verified: boolean;
}

export interface Degree {
  id: string;
  level: "bsc" | "msc" | "other";
  title: string;
  institution: string;
  cgpa?: number;
  scale?: number;
  localCredits?: number;
  earnedCredits?: number;
  waivedCredits?: number;
  studiedCredits?: number;
  graduationDate?: string;
  discrepancyNote?: string;
}

export interface ApplicantProfile {
  id: string;
  name: string;
  nationality: string;
  residence: string;
  email?: string;
  degrees: Degree[];
  courses: Course[];
  languages: { name: string; evidence: string; test?: string }[];
  experience: { role: string; org: string; start?: string; end?: string; notes?: string }[];
  graduationDateDiscrepancy: string;
  verificationNotes: string[];
  updatedAt: string;
}

export interface Programme {
  id: string;
  acronym: string;
  name: string;
  countries: string[];
  consortium: string[];
  urls: { official?: string; application?: string };
  intakeYear: number;
  applicationOpen?: string; // ISO
  applicationDeadline?: string; // ISO
  deadlineTimezone: string; // IANA
  courseStart?: string;
  courseEnd?: string;
  requirements: string[];
  englishPolicy: string;
  funding: string;
  documents: string[];
  selectionCriteria: string[];
  contact?: string;
  sources: { url: string; title: string; checkedAt: string; origin: "user_supplied" | "verified" }[];
  verificationStatus: VerificationStatus;
  lastCheckedAt?: string;
  originalDatasetIds?: string[];
  notes?: string;
  status: ProgrammeStatus;
  personalNotes?: string;
  personalDeadlineOverride?: string;
}

export interface Assessment {
  id: string;
  programmeId: string;
  subjectFit: SubjectFit;
  eligibilityStatus: EligibilityStatus;
  scholarshipCompetitiveness: ScholarshipCompetitiveness;
  confidence: "high" | "medium" | "low";
  matchedCourses: { courseId: string; reason: string }[];
  gaps: string[];
  rationale: string;
  reviewerNote?: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  status: "not_started" | "in_progress" | "ready" | "submitted" | "requires_verification";
  notes?: string;
}

export interface Application {
  id: string;
  programmeId: string;
  status: ProgrammeStatus;
  personalDeadlineOverride?: string;
  notes?: string;
  checklist: ChecklistItem[];
  reminders: string[];
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  kind: string;
  filename: string;
  storageKey: string;
  issueDate?: string;
  expiryDate?: string;
  verificationState: "provided_verify" | "missing" | "verified";
  sourceNote: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  entity: string;
  entityId: string;
  action: string;
  before?: unknown;
  after?: unknown;
  timestamp: string;
}