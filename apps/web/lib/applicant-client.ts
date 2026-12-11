// Client-side access to applicant-owned domain APIs.
// Derives ownerId exclusively from the authenticated session via /api/me — never
// from client input. Reuses apiRequest() which already attaches credentials.

import { apiRequest } from "./api-client";
import { getAuthenticatedAccount } from "./auth-state";

// Shared schema shapes mirroring apps/server/src/domain/schemas.ts. Kept inline
// so the web app never imports server code.
const isoDate = (value: unknown): boolean =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}/.test(value) &&
  !Number.isNaN(Date.parse(value));

const idString = (value: unknown): boolean =>
  typeof value === "string" && /^[a-fA-F0-9]{24}$/.test(value);

const text = (max: number) => (value: unknown): boolean =>
  typeof value === "string" && value.trim().length >= 1 && value.trim().length <= max;

const optionalText = (max: number) => (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim().length <= max);

// ---------- Profile ----------

export interface ApplicantProfileDTO {
  id: string;
  ownerId: string;
  profileStatus: "not_started" | "in_progress" | "completed";
  fullLegalName?: string;
  dateOfBirth?: string;
  nationality?: string[];
  countryOfResidence?: string;
  phone?: string;
  address?: string;
  intendedStudyLevel?: string;
  intendedFieldOfStudy?: string;
  sensitive?: {
    passportNumber?: string;
    passportIssueDate?: string;
    passportExpiryDate?: string;
    passportCountry?: string;
  };
  consents?: {
    dataProcessing: boolean;
    marketingDeadlineAlerts: boolean;
    version: string;
    acceptedAt: string;
  };
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function getProfile(): Promise<ApplicantProfileDTO | null> {
  return apiRequest<{ success: boolean; profile: ApplicantProfileDTO | null }>(
    "/applicant/profile",
    { method: "GET", credentials: "include" }
  ).then((b) => b.profile);
}

export async function upsertProfile(input: {
  profileStatus?: "not_started" | "in_progress" | "completed";
  fullLegalName?: string;
  dateOfBirth?: string;
  nationality?: string[];
  countryOfResidence?: string;
  phone?: string;
  address?: string;
  intendedStudyLevel?: string;
  intendedFieldOfStudy?: string;
  sensitive?: {
    passportNumber?: string;
    passportIssueDate?: string;
    passportExpiryDate?: string;
    passportCountry?: string;
  };
  consents?: {
    dataProcessing: boolean;
    marketingDeadlineAlerts: boolean;
    version: string;
    acceptedAt: string;
  };
}): Promise<ApplicantProfileDTO> {
  const body: Record<string, unknown> = {};
  if (input.profileStatus !== undefined) body.profileStatus = input.profileStatus;
  if (input.fullLegalName !== undefined) body.fullLegalName = input.fullLegalName;
  if (input.dateOfBirth !== undefined) body.dateOfBirth = input.dateOfBirth;
  if (input.nationality !== undefined) body.nationality = input.nationality;
  if (input.countryOfResidence !== undefined) body.countryOfResidence = input.countryOfResidence;
  if (input.phone !== undefined) body.phone = input.phone;
  if (input.address !== undefined) body.address = input.address;
  if (input.intendedStudyLevel !== undefined)
    body.intendedStudyLevel = input.intendedStudyLevel;
  if (input.intendedFieldOfStudy !== undefined)
    body.intendedFieldOfStudy = input.intendedFieldOfStudy;
  if (input.sensitive !== undefined) body.sensitive = input.sensitive;
  if (input.consents !== undefined) body.consents = input.consents;

  return apiRequest<{ success: boolean; profile: ApplicantProfileDTO }>(
    "/applicant/profile",
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  ).then((b) => b.profile);
}

// ---------- Education ----------

export interface EducationRecordDTO {
  id: string;
  ownerId: string;
  institution: string;
  degreeTitle: string;
  fieldOfStudy: string;
  country: string;
  startDate: string;
  endDate?: string;
  studyStatus: "ongoing" | "completed" | "incomplete";
  result?: { value: number; scale: number; gradeClass?: string };
  gradingScaleExplanation?: string;
  credits?: { localCredits?: number; ectsEquivalent?: number; basis?: string };
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listEducation(): Promise<EducationRecordDTO[]> {
  return apiRequest<{ success: boolean; items: EducationRecordDTO[] }>(
    "/applicant/education",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function getEducation(id: string): Promise<EducationRecordDTO> {
  return apiRequest<{ success: boolean; item: EducationRecordDTO }>(
    `/applicant/education/${id}`,
    { method: "GET", credentials: "include" }
  ).then((b) => b.item);
}

export async function createEducation(input: {
  institution: string;
  degreeTitle: string;
  fieldOfStudy: string;
  country: string;
  startDate: string;
  endDate?: string;
  studyStatus: "ongoing" | "completed" | "incomplete";
  result?: { value: number; scale: number; gradeClass?: string };
  gradingScaleExplanation?: string;
  credits?: { localCredits?: number; ectsEquivalent?: number; basis?: string };
}): Promise<EducationRecordDTO> {
  return apiRequest<{ success: boolean; item: EducationRecordDTO }>(
    "/applicant/education",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateEducation(
  id: string,
  input: Partial<{
    institution: string;
    degreeTitle: string;
    fieldOfStudy: string;
    country: string;
    startDate: string;
    endDate?: string;
    studyStatus: "ongoing" | "completed" | "incomplete";
    result?: { value: number; scale: number; gradeClass?: string };
    gradingScaleExplanation?: string;
    credits?: { localCredits?: number; ectsEquivalent?: number; basis?: string };
  }>
): Promise<EducationRecordDTO> {
  return apiRequest<{ success: boolean; item: EducationRecordDTO }>(
    `/applicant/education/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteEducation(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/education/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Education Courses ----------

export interface EducationCourseDTO {
  id: string;
  ownerId: string;
  educationRecordId: string;
  name: string;
  code?: string;
  credits?: number;
  grade?: string;
  gradeScale?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listCourses(
  educationRecordId: string
): Promise<EducationCourseDTO[]> {
  return apiRequest<{ success: boolean; items: EducationCourseDTO[] }>(
    `/applicant/education/${educationRecordId}/courses`,
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createCourse(input: {
  educationRecordId: string;
  name: string;
  code?: string;
  credits?: number;
  grade?: string;
  gradeScale?: string;
  description?: string;
}): Promise<EducationCourseDTO> {
  return apiRequest<{ success: boolean; item: EducationCourseDTO }>(
    `/applicant/education/${input.educationRecordId}/courses`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.name,
        code: input.code,
        credits: input.credits,
        grade: input.grade,
        gradeScale: input.gradeScale,
        description: input.description,
      }),
    }
  ).then((b) => b.item);
}

export async function updateCourse(
  educationRecordId: string,
  id: string,
  input: Partial<{
    name: string;
    code?: string;
    credits?: number;
    grade?: string;
    gradeScale?: string;
    description?: string;
  }>
): Promise<EducationCourseDTO> {
  return apiRequest<{ success: boolean; item: EducationCourseDTO }>(
    `/applicant/education/${educationRecordId}/courses/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteCourse(
  educationRecordId: string,
  id: string
): Promise<void> {
  await apiRequest<{ success: boolean }>(
    `/applicant/education/${educationRecordId}/courses/${id}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
}

// ---------- Languages ----------

export interface LanguageRecordDTO {
  id: string;
  ownerId: string;
  testType: "ielts" | "toefl" | "other" | "moi";
  overallScore?: number;
  subscores?: Record<string, number>;
  testDate?: string;
  expiryDate?: string;
  certificateDocumentId?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listLanguages(): Promise<LanguageRecordDTO[]> {
  return apiRequest<{ success: boolean; items: LanguageRecordDTO[] }>(
    "/applicant/languages",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createLanguage(input: {
  testType: "ielts" | "toefl" | "other" | "moi";
  overallScore?: number;
  subscores?: Record<string, number>;
  testDate?: string;
  expiryDate?: string;
  certificateDocumentId?: string;
}): Promise<LanguageRecordDTO> {
  return apiRequest<{ success: boolean; item: LanguageRecordDTO }>(
    "/applicant/languages",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateLanguage(
  id: string,
  input: Partial<{
    testType: "ielts" | "toefl" | "other" | "moi";
    overallScore?: number;
    subscores?: Record<string, number>;
    testDate?: string;
    expiryDate?: string;
    certificateDocumentId?: string;
  }>
): Promise<LanguageRecordDTO> {
  return apiRequest<{ success: boolean; item: LanguageRecordDTO }>(
    `/applicant/languages/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteLanguage(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/languages/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Experience ----------

export interface ExperienceRecordDTO {
  id: string;
  ownerId: string;
  type: "employment" | "internship" | "volunteer" | "research" | "training";
  organisation: string;
  role: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  documentId?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listExperience(): Promise<ExperienceRecordDTO[]> {
  return apiRequest<{ success: boolean; items: ExperienceRecordDTO[] }>(
    "/applicant/experience",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createExperience(input: {
  type: "employment" | "internship" | "volunteer" | "research" | "training";
  organisation: string;
  role: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  documentId?: string;
}): Promise<ExperienceRecordDTO> {
  return apiRequest<{ success: boolean; item: ExperienceRecordDTO }>(
    "/applicant/experience",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateExperience(
  id: string,
  input: Partial<{
    type: "employment" | "internship" | "volunteer" | "research" | "training";
    organisation: string;
    role: string;
    location?: string;
    startDate: string;
    endDate?: string;
    isCurrent: boolean;
    description?: string;
    documentId?: string;
  }>
): Promise<ExperienceRecordDTO> {
  return apiRequest<{ success: boolean; item: ExperienceRecordDTO }>(
    `/applicant/experience/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteExperience(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/experience/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Achievements ----------

export interface AchievementRecordDTO {
  id: string;
  ownerId: string;
  type:
    | "leadership"
    | "volunteering"
    | "competition"
    | "award"
    | "publication"
    | "conference"
    | "community"
    | "other";
  title: string;
  organisation?: string;
  date?: string;
  description?: string;
  url?: string;
  authors?: string[];
  venue?: string;
  documentId?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listAchievements(): Promise<AchievementRecordDTO[]> {
  return apiRequest<{ success: boolean; items: AchievementRecordDTO[] }>(
    "/applicant/achievements",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createAchievement(input: {
  type:
    | "leadership"
    | "volunteering"
    | "competition"
    | "award"
    | "publication"
    | "conference"
    | "community"
    | "other";
  title: string;
  organisation?: string;
  date?: string;
  description?: string;
  url?: string;
  authors?: string[];
  venue?: string;
  documentId?: string;
}): Promise<AchievementRecordDTO> {
  return apiRequest<{ success: boolean; item: AchievementRecordDTO }>(
    "/applicant/achievements",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateAchievement(
  id: string,
  input: Partial<{
    type:
      | "leadership"
      | "volunteering"
      | "competition"
      | "award"
      | "publication"
      | "conference"
      | "community"
      | "other";
    title: string;
    organisation?: string;
    date?: string;
    description?: string;
    url?: string;
    authors?: string[];
    venue?: string;
    documentId?: string;
  }>
): Promise<AchievementRecordDTO> {
  return apiRequest<{ success: boolean; item: AchievementRecordDTO }>(
    `/applicant/achievements/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteAchievement(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/achievements/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- References ----------

export interface ReferenceRecordDTO {
  id: string;
  ownerId: string;
  refereeName: string;
  relationship: string;
  institution?: string;
  email: string;
  phone?: string;
  status: "not_requested" | "requested" | "agreed" | "received" | "attached";
  documentId?: string;
  applicationIds?: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listReferences(): Promise<ReferenceRecordDTO[]> {
  return apiRequest<{ success: boolean; items: ReferenceRecordDTO[] }>(
    "/applicant/references",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createReference(input: {
  refereeName: string;
  relationship: string;
  institution?: string;
  email: string;
  phone?: string;
  status?: "not_requested" | "requested" | "agreed" | "received" | "attached";
  documentId?: string;
  applicationIds?: string[];
}): Promise<ReferenceRecordDTO> {
  return apiRequest<{ success: boolean; item: ReferenceRecordDTO }>(
    "/applicant/references",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateReference(
  id: string,
  input: Partial<{
    refereeName: string;
    relationship: string;
    institution?: string;
    email: string;
    phone?: string;
    status: "not_requested" | "requested" | "agreed" | "received" | "attached";
    documentId?: string;
    applicationIds?: string[];
  }>
): Promise<ReferenceRecordDTO> {
  return apiRequest<{ success: boolean; item: ReferenceRecordDTO }>(
    `/applicant/references/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteReference(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/references/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Shortlist ----------

export interface ShortlistItemDTO {
  id: string;
  ownerId: string;
  targetType: "scheme" | "programme";
  targetId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listShortlist(): Promise<ShortlistItemDTO[]> {
  return apiRequest<{ success: boolean; items: ShortlistItemDTO[] }>(
    "/applicant/shortlist",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createShortlistItem(input: {
  targetType: "scheme" | "programme";
  targetId: string;
}): Promise<ShortlistItemDTO> {
  return apiRequest<{ success: boolean; item: ShortlistItemDTO }>(
    "/applicant/shortlist",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteShortlistItem(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/shortlist/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Applications ----------

export interface ApplicationDTO {
  id: string;
  ownerId: string;
  schemeId: string;
  programmeId?: string;
  targetKey: string;
  applicationStatus: string;
  submissionMethod: "external_portal" | "external_direct_to_institution" | "internal";
  submission?: { submittedAt?: string; reference?: string; notes?: string };
  requirementsSnapshot?: Array<{
    requirementId: string;
    type: string;
    mandatory: boolean;
    status: string;
    satisfiedDocumentId?: string;
    satisfiedVersion?: number;
  }>;
  eligibilitySnapshot?: {
    result: string;
    reasons: string[];
    assessedAt: string;
  };
  personalDeadlineOverride?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export async function listApplications(): Promise<ApplicationDTO[]> {
  return apiRequest<{ success: boolean; items: ApplicationDTO[] }>(
    "/applicant/applications",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items);
}

export async function createApplication(input: {
  schemeId: string;
  programmeId?: string;
  submissionMethod?: "external_portal" | "external_direct_to_institution" | "internal";
  submission?: { submittedAt?: string; reference?: string; notes?: string };
  requirementsSnapshot?: Array<{
    requirementId: string;
    type: string;
    mandatory: boolean;
    status: string;
    satisfiedDocumentId?: string;
    satisfiedVersion?: number;
  }>;
  eligibilitySnapshot?: {
    result: string;
    reasons: string[];
    assessedAt: string;
  };
  personalDeadlineOverride?: string;
  notes?: string;
}): Promise<ApplicationDTO> {
  return apiRequest<{ success: boolean; item: ApplicationDTO }>(
    "/applicant/applications",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function updateApplication(
  id: string,
  input: Partial<{
    schemeId: string;
    programmeId?: string;
    submissionMethod?: "external_portal" | "external_direct_to_institution" | "internal";
    submission?: { submittedAt?: string; reference?: string; notes?: string };
    requirementsSnapshot?: Array<{
      requirementId: string;
      type: string;
      mandatory: boolean;
      status: string;
      satisfiedDocumentId?: string;
      satisfiedVersion?: number;
    }>;
    eligibilitySnapshot?: {
      result: string;
      reasons: string[];
      assessedAt: string;
    };
    personalDeadlineOverride?: string;
    notes?: string;
  }>
): Promise<ApplicationDTO> {
  return apiRequest<{ success: boolean; item: ApplicationDTO }>(
    `/applicant/applications/${id}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.item);
}

export async function deleteApplication(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/applications/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- Application Events ----------

export interface ApplicationEventDTO {
  id: string;
  ownerId: string;
  applicationId: string;
  type: "created" | "status_changed" | "note" | "submission_recorded" | "system_verified";
  actor: "applicant" | "system" | "staff";
  fromStatus?: string;
  toStatus?: string;
  note?: string;
  createdAt: Date;
}

export async function listApplicationEvents(
  applicationId: string
): Promise<ApplicationEventDTO[]> {
  return apiRequest<{ success: boolean; events: ApplicationEventDTO[] }>(
    `/applicant/applications/${applicationId}/events`,
    { method: "GET", credentials: "include" }
  ).then((b) => b.events);
}

export async function createApplicationEvent(
  applicationId: string,
  input: {
    type: "created" | "status_changed" | "note" | "submission_recorded" | "system_verified";
    toStatus?: string;
    note?: string;
  }
): Promise<ApplicationEventDTO> {
  return apiRequest<{ success: boolean; event: ApplicationEventDTO }>(
    `/applicant/applications/${applicationId}/events`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.event);
}

// ---------- Documents ----------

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

export interface DocumentVersionDTO {
  version: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: "pending_upload" | "ready";
  uploadedAt: string;
}

export interface ApplicantDocumentDTO {
  id: string;
  ownerId: string;
  title: string;
  category: DocumentCategory;
  programmeId?: string;
  applicationId?: string;
  status: "pending_upload" | "ready";
  currentVersion: number;
  current: DocumentVersionDTO | null;
  versions: DocumentVersionDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface SignedUploadDTO {
  url: string;
  expiresAt: string;
  method: "PUT";
  headers: Record<string, string>;
}

export interface DocumentUploadIntentInput {
  title: string;
  category: DocumentCategory;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  programmeId?: string;
  applicationId?: string;
}

export async function listDocuments(filters?: {
  category?: DocumentCategory;
  programmeId?: string;
}): Promise<ApplicantDocumentDTO[]> {
  const params = new URLSearchParams({ limit: "100" });
  if (filters?.category) params.set("category", filters.category);
  if (filters?.programmeId) params.set("programmeId", filters.programmeId);
  return apiRequest<{ success: boolean; items: ApplicantDocumentDTO[] }>(
    `/applicant/documents?${params.toString()}`,
    { method: "GET", credentials: "include" }
  ).then((b) => b.items ?? []);
}

export async function createDocumentUploadIntent(
  input: DocumentUploadIntentInput
): Promise<{ document: ApplicantDocumentDTO; upload: SignedUploadDTO }> {
  return apiRequest<{ success: boolean; document: ApplicantDocumentDTO; upload: SignedUploadDTO }>(
    "/applicant/documents/upload-intent",
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );
}

export async function createDocumentReplaceIntent(
  id: string,
  input: DocumentUploadIntentInput
): Promise<{ document: ApplicantDocumentDTO; upload: SignedUploadDTO }> {
  return apiRequest<{ success: boolean; document: ApplicantDocumentDTO; upload: SignedUploadDTO }>(
    `/applicant/documents/${encodeURIComponent(id)}/replace-intent`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );
}

export async function confirmDocumentUpload(id: string): Promise<ApplicantDocumentDTO> {
  return apiRequest<{ success: boolean; document: ApplicantDocumentDTO }>(
    `/applicant/documents/${encodeURIComponent(id)}/confirm`,
    { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: "{}" }
  ).then((b) => b.document);
}

export async function updateDocument(
  id: string,
  input: { title?: string; category?: DocumentCategory; programmeId?: string; applicationId?: string }
): Promise<ApplicantDocumentDTO> {
  return apiRequest<{ success: boolean; document: ApplicantDocumentDTO }>(
    `/applicant/documents/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.document);
}

export async function getDocumentDownloadUrl(
  id: string
): Promise<{ url: string; expiresAt: string }> {
  return apiRequest<{ success: boolean; download: { url: string; expiresAt: string } }>(
    `/applicant/documents/${encodeURIComponent(id)}/download-url`,
    { method: "GET", credentials: "include" }
  ).then((b) => b.download);
}

export async function deleteDocument(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/documents/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------- SOP drafts ----------

export interface SopVersionDTO {
  version: number;
  wordCount: number;
  createdAt: string;
}

export interface SopDraftDTO {
  id: string;
  ownerId: string;
  title: string;
  programmeId?: string;
  content: string;
  wordCount: number;
  currentVersion: number;
  versions: SopVersionDTO[];
  createdAt: string;
  updatedAt: string;
}

export async function listSops(): Promise<SopDraftDTO[]> {
  return apiRequest<{ success: boolean; items: SopDraftDTO[] }>(
    "/applicant/sops?limit=100",
    { method: "GET", credentials: "include" }
  ).then((b) => b.items ?? []);
}

export async function createSop(input: {
  title: string;
  programmeId?: string;
  content: string;
}): Promise<SopDraftDTO> {
  return apiRequest<{ success: boolean; sop: SopDraftDTO }>("/applicant/sops", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }).then((b) => b.sop);
}

export async function updateSop(
  id: string,
  input: { title?: string; programmeId?: string; content?: string; snapshot?: boolean }
): Promise<SopDraftDTO> {
  return apiRequest<{ success: boolean; sop: SopDraftDTO }>(
    `/applicant/sops/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  ).then((b) => b.sop);
}

export async function restoreSopVersion(id: string, version: number): Promise<SopDraftDTO> {
  return apiRequest<{ success: boolean; sop: SopDraftDTO }>(
    `/applicant/sops/${encodeURIComponent(id)}/restore`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version }),
    }
  ).then((b) => b.sop);
}

export async function deleteSop(id: string): Promise<void> {
  await apiRequest<{ success: boolean }>(`/applicant/sops/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
  });
}

export async function scoreSop(id: string): Promise<import("./sop").RubricResult> {
  return apiRequest<{ success: boolean; rubric: import("./sop").RubricResult }>(
    `/applicant/sops/${encodeURIComponent(id)}/score`,
    { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: "{}" }
  ).then((b) => b.rubric);
}

// ---------- Helpers ----------

export function getAuthenticatedAccountId(): Promise<string | null> {
  return getAuthenticatedAccount().then((a) => (a ? a.id : null));
}

export function validateISODate(value: unknown): boolean {
  return isoDate(value);
}

export function validateId(value: unknown): boolean {
  return idString(value);
}

export function validateText(max: number) {
  return (value: unknown): boolean => text(max)(value);
}

export function validateOptionalText(max: number) {
  return (value: unknown): boolean => optionalText(max)(value);
}
