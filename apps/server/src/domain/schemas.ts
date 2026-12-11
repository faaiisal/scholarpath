import { z } from "zod";

import {
  APPLICATION_EVENT_TYPES,
  APPLICATION_STATUSES,
} from "./application-status.js";

const isoDate = z.string().trim().refine((value) => {
  const time = Date.parse(value);
  return !Number.isNaN(time) && /^\d{4}-\d{2}-\d{2}/.test(value);
}, "Must be an ISO date or timestamp");

const idString = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Must be a 24-character hex id");

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

const profileBase = z.object({
  profileStatus: z.enum(["not_started", "in_progress", "completed"]),
  fullLegalName: optionalText(200),
  dateOfBirth: isoDate.optional(),
  nationality: z.array(text(120)).max(20).optional(),
  countryOfResidence: optionalText(120),
  phone: optionalText(60),
  address: optionalText(300),
  intendedStudyLevel: optionalText(120),
  intendedFieldOfStudy: optionalText(200),
  sensitive: z
    .object({
      passportNumber: optionalText(80),
      passportIssueDate: isoDate.optional(),
      passportExpiryDate: isoDate.optional(),
      passportCountry: optionalText(120),
    })
    .strict()
    .optional(),
  consents: z
    .object({
      dataProcessing: z.boolean(),
      marketingDeadlineAlerts: z.boolean(),
      version: text(40),
      acceptedAt: isoDate,
    })
    .strict()
    .optional(),
});

export const ProfileCreateSchema = profileBase.strict();
export const ProfileUpdateSchema = profileBase.partial().strict();

const educationBase = z.object({
  institution: text(200),
  degreeTitle: text(200),
  fieldOfStudy: text(200),
  country: text(120),
  startDate: isoDate,
  endDate: isoDate.optional(),
  studyStatus: z.enum(["ongoing", "completed", "incomplete"]),
  result: z
    .object({
      value: z.number().finite(),
      scale: z.number().positive(),
      gradeClass: optionalText(40),
    })
    .strict()
    .optional(),
  gradingScaleExplanation: optionalText(1000),
  credits: z
    .object({
      localCredits: z.number().nonnegative().optional(),
      ectsEquivalent: z.number().nonnegative().optional(),
      basis: optionalText(500),
    })
    .strict()
    .optional(),
});

export const EducationCreateSchema = educationBase.strict();
export const EducationUpdateSchema = educationBase.partial().strict();

const courseBase = z.object({
  name: text(200),
  code: optionalText(60),
  credits: z.number().nonnegative().optional(),
  grade: optionalText(40),
  gradeScale: optionalText(120),
  description: optionalText(1000),
});

export const EducationCourseCreateSchema = courseBase.extend({
  educationRecordId: idString,
}).strict();
export const EducationCourseUpdateSchema = courseBase.partial().strict();

const languageBase = z.object({
  testType: z.enum(["ielts", "toefl", "other", "moi"]),
  overallScore: z.number().nonnegative().optional(),
  subscores: z.record(z.string(), z.number().nonnegative()).optional(),
  testDate: isoDate.optional(),
  expiryDate: isoDate.optional(),
  certificateDocumentId: optionalText(120),
});

export const LanguageCreateSchema = languageBase.strict();
export const LanguageUpdateSchema = languageBase.partial().strict();

const experienceBase = z.object({
  type: z.enum(["employment", "internship", "volunteer", "research", "training"]),
  organisation: text(200),
  role: text(200),
  location: optionalText(200),
  startDate: isoDate,
  endDate: isoDate.optional(),
  isCurrent: z.boolean(),
  description: optionalText(2000),
  documentId: optionalText(120),
});

export const ExperienceCreateSchema = experienceBase.strict();
export const ExperienceUpdateSchema = experienceBase.partial().strict();

const achievementBase = z.object({
  type: z.enum([
    "leadership",
    "volunteering",
    "competition",
    "award",
    "publication",
    "conference",
    "community",
    "other",
  ]),
  title: text(200),
  organisation: optionalText(200),
  date: isoDate.optional(),
  description: optionalText(2000),
  url: z.string().trim().url().refine((v) => v.startsWith("https://"), "Must use https").optional(),
  authors: z.array(text(200)).max(50).optional(),
  venue: optionalText(200),
  documentId: optionalText(120),
});

export const AchievementCreateSchema = achievementBase.strict();
export const AchievementUpdateSchema = achievementBase.partial().strict();

const referenceBase = z.object({
  refereeName: text(200),
  relationship: text(120),
  institution: optionalText(200),
  email: z.string().trim().email().max(254),
  phone: optionalText(60),
  status: z
    .enum(["not_requested", "requested", "agreed", "received", "attached"])
    .default("not_requested"),
  documentId: optionalText(120),
  applicationIds: z.array(idString).max(100).optional(),
});

// Remove the default before deriving the update schema so omitted fields stay
// omitted instead of being reset to "not_requested".
const { status: _referenceStatusDefault, ...referenceCore } = referenceBase.shape;
export const ReferenceCreateSchema = z.object(referenceCore).extend({
  status: z
    .enum(["not_requested", "requested", "agreed", "received", "attached"])
    .optional(),
}).strict();
export const ReferenceUpdateSchema = z.object(referenceCore).extend({
  status: z
    .enum(["not_requested", "requested", "agreed", "received", "attached"])
    .optional(),
}).partial().strict();

export const DocumentCategorySchema = z.enum([
  "passport",
  "transcript",
  "degree_certificate",
  "grading_scale",
  "medium_of_instruction",
  "language_certificate",
  "cv",
  "recommendation_letter",
  "employment_certificate",
  "course_description",
  "research",
  "sop",
  "other",
]);

export const DocumentUploadIntentSchema = z
  .object({
    title: text(200),
    category: DocumentCategorySchema,
    fileName: text(255),
    mimeType: text(120),
    sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
    programmeId: optionalText(200),
    applicationId: optionalText(120),
  })
  .strict();

export const DocumentUpdateSchema = z
  .object({
    title: text(200).optional(),
    category: DocumentCategorySchema.optional(),
    programmeId: optionalText(200),
    applicationId: optionalText(120),
  })
  .strict();

export const SopCreateSchema = z
  .object({
    title: text(200),
    programmeId: optionalText(200),
    content: z.string().max(50000),
  })
  .strict();

export const SopUpdateSchema = z
  .object({
    title: text(200).optional(),
    programmeId: optionalText(200),
    content: z.string().max(50000).optional(),
    snapshot: z.boolean().optional(),
  })
  .strict();

export const SopRestoreSchema = z
  .object({
    version: z.number().int().min(1),
  })
  .strict();

export const ShortlistCreateSchema = z
  .object({
    targetType: z.enum(["scheme", "programme"]),
    targetId: text(200),
  })
  .strict();

const applicationBase = z.object({
  schemeId: text(200),
  programmeId: text(200).optional(),
  submissionMethod: z
    .enum(["external_portal", "external_direct_to_institution", "internal"])
    .default("external_portal"),
  submission: z
    .object({
      submittedAt: isoDate.optional(),
      reference: optionalText(200),
      notes: optionalText(1000),
    })
    .strict()
    .optional(),
  requirementsSnapshot: z
    .array(
      z
        .object({
          requirementId: text(200),
          type: text(120),
          mandatory: z.boolean(),
          status: text(80),
          satisfiedDocumentId: optionalText(120),
          satisfiedVersion: z.number().int().nonnegative().optional(),
        })
        .strict()
    )
    .max(200)
    .optional(),
  eligibilitySnapshot: z
    .object({
      result: text(80),
      reasons: z.array(text(500)).max(100),
      assessedAt: isoDate,
    })
    .strict()
    .optional(),
  personalDeadlineOverride: isoDate.optional(),
  notes: optionalText(2000),
});

const { submissionMethod: _applicationMethodDefault, ...applicationCore } =
  applicationBase.shape;
export const ApplicationCreateSchema = z.object(applicationCore).extend({
  submissionMethod: z
    .enum(["external_portal", "external_direct_to_institution", "internal"])
    .optional(),
}).strict();
export const ApplicationUpdateSchema = z.object(applicationCore).extend({
  submissionMethod: z
    .enum(["external_portal", "external_direct_to_institution", "internal"])
    .optional(),
}).partial().strict();

// Status is deliberately absent. Status changes must go through the event
// registry so fromStatus/toStatus are server-derived and transition-checked.
export const ApplicationEventCreateSchema = z
  .object({
    type: z.enum(APPLICATION_EVENT_TYPES),
    toStatus: z.enum(APPLICATION_STATUSES).optional(),
    note: optionalText(2000),
  })
  .strict();

export const IdParamSchema = idString;

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof PaginationSchema>;
