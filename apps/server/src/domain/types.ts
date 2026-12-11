export interface OwnedFields {
  readonly ownerId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export interface OwnedEntity extends OwnedFields {
  readonly id: string;
}

export type ProfileStatus = "not_started" | "in_progress" | "completed";

export interface SensitiveProfileFields {
  passportNumber?: string;
  passportIssueDate?: string;
  passportExpiryDate?: string;
  passportCountry?: string;
}

export interface ApplicantProfile extends OwnedEntity {
  profileStatus: ProfileStatus;
  fullLegalName?: string;
  dateOfBirth?: string;
  nationality?: string[];
  countryOfResidence?: string;
  phone?: string;
  address?: string;
  intendedStudyLevel?: string;
  intendedFieldOfStudy?: string;
  sensitive?: SensitiveProfileFields;
  consents?: {
    dataProcessing: boolean;
    marketingDeadlineAlerts: boolean;
    version: string;
    acceptedAt: string;
  };
}

export type StudyStatus = "ongoing" | "completed" | "incomplete";

export interface EducationRecord extends OwnedEntity {
  institution: string;
  degreeTitle: string;
  fieldOfStudy: string;
  country: string;
  startDate: string;
  endDate?: string;
  studyStatus: StudyStatus;
  result?: { value: number; scale: number; gradeClass?: string };
  gradingScaleExplanation?: string;
  credits?: { localCredits?: number; ectsEquivalent?: number; basis?: string };
}

export interface EducationCourse extends OwnedEntity {
  educationRecordId: string;
  name: string;
  code?: string;
  credits?: number;
  grade?: string;
  gradeScale?: string;
  description?: string;
}

export type LanguageTestType = "ielts" | "toefl" | "other" | "moi";

export interface LanguageRecord extends OwnedEntity {
  testType: LanguageTestType;
  overallScore?: number;
  subscores?: Record<string, number>;
  testDate?: string;
  expiryDate?: string;
  certificateDocumentId?: string;
}

export type ExperienceType =
  | "employment"
  | "internship"
  | "volunteer"
  | "research"
  | "training";

export interface ExperienceRecord extends OwnedEntity {
  type: ExperienceType;
  organisation: string;
  role: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  documentId?: string;
}

export type AchievementType =
  | "leadership"
  | "volunteering"
  | "competition"
  | "award"
  | "publication"
  | "conference"
  | "community"
  | "other";

export interface AchievementRecord extends OwnedEntity {
  type: AchievementType;
  title: string;
  organisation?: string;
  date?: string;
  description?: string;
  url?: string;
  authors?: string[];
  venue?: string;
  documentId?: string;
}

export type ReferenceStatus =
  | "not_requested"
  | "requested"
  | "agreed"
  | "received"
  | "attached";

export interface ReferenceRecord extends OwnedEntity {
  refereeName: string;
  relationship: string;
  institution?: string;
  email: string;
  phone?: string;
  status: ReferenceStatus;
  documentId?: string;
  applicationIds?: string[];
}

export type DocumentCategory =
  | "passport"
  | "transcript"
  | "degree_certificate"
  | "grading_scale"
  | "medium_of_instruction"
  | "language_certificate"
  | "cv"
  | "recommendation_letter"
  | "employment_certificate"
  | "course_description"
  | "research"
  | "sop"
  | "other";

export type DocumentVersionStatus = "pending_upload" | "ready";

export interface DocumentVersion {
  version: number;
  /** Server-generated object key. Internal only — never exposed via DTOs. */
  storageKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentVersionStatus;
  uploadedAt: Date;
}

export interface ApplicantDocument extends OwnedEntity {
  title: string;
  category: DocumentCategory;
  programmeId?: string;
  applicationId?: string;
  /** Latest version with status "ready"; 0 while the first upload is pending. */
  currentVersion: number;
  versions: DocumentVersion[];
}

export interface SopVersion {
  version: number;
  content: string;
  wordCount: number;
  createdAt: Date;
}

export interface SopDraft extends OwnedEntity {
  title: string;
  programmeId?: string;
  content: string;
  versions: SopVersion[];
}

export type ShortlistTargetType = "scheme" | "programme";

export interface ShortlistItem extends OwnedEntity {
  targetType: ShortlistTargetType;
  targetId: string;
}

export interface SubmissionRecord {
  submittedAt?: string;
  reference?: string;
  notes?: string;
}

export interface RequirementSnapshotItem {
  requirementId: string;
  type: string;
  mandatory: boolean;
  status: string;
  satisfiedDocumentId?: string;
  satisfiedVersion?: number;
}

export interface EligibilitySnapshot {
  result: string;
  reasons: string[];
  assessedAt: string;
}

export interface ApplicationRecord extends OwnedEntity {
  schemeId: string;
  programmeId?: string;
  targetKey: string;
  applicationStatus: string;
  submissionMethod: "external_portal" | "external_direct_to_institution" | "internal";
  submission?: SubmissionRecord;
  requirementsSnapshot?: RequirementSnapshotItem[];
  eligibilitySnapshot?: EligibilitySnapshot;
  personalDeadlineOverride?: string;
  notes?: string;
}

export type ApplicationEventType =
  | "created"
  | "status_changed"
  | "note"
  | "submission_recorded"
  | "system_verified";

export type ApplicationEventActor = "applicant" | "system" | "staff";

export interface ApplicationEventRecord {
  readonly id: string;
  readonly ownerId: string;
  readonly applicationId: string;
  readonly type: ApplicationEventType;
  readonly actor: ApplicationEventActor;
  readonly fromStatus?: string;
  readonly toStatus?: string;
  readonly note?: string;
  readonly createdAt: Date;
}
