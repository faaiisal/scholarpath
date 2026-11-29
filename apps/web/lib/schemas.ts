import { z } from "zod";

export const ProgrammeSchema = z.object({
  acronym: z.string().min(1),
  name: z.string().min(1),
  countries: z.array(z.string()).default([]),
  consortium: z.array(z.string()).default([]),
  urls: z.object({ official: z.string().optional(), application: z.string().optional() }).default({}),
  intakeYear: z.number().int(),
  applicationOpen: z.string().optional(),
  applicationDeadline: z.string().optional(),
  deadlineTimezone: z.string().min(1),
  courseStart: z.string().optional(),
  courseEnd: z.string().optional(),
  requirements: z.array(z.string()).default([]),
  englishPolicy: z.string().default(""),
  funding: z.string().default(""),
  documents: z.array(z.string()).default([]),
  selectionCriteria: z.array(z.string()).default([]),
  contact: z.string().optional(),
  verificationStatus: z.enum([
    "verified_official_2027_call",
    "official_page_found_2027_unconfirmed",
    "user_supplied",
    "needs_review",
    "demo",
  ]),
  notes: z.string().optional(),
  status: z.enum(["interested", "applying", "submitted", "rejected", "archived", "none"]).default("none"),
});

export const ProfileUpdateSchema = z.object({
  name: z.string().optional(),
  nationality: z.string().optional(),
  residence: z.string().optional(),
  email: z.string().email().optional(),
  verificationNotes: z.array(z.string()).optional(),
});

export const CourseSchema = z.object({
  degreeId: z.string(),
  institution: z.string(),
  code: z.string().optional(),
  name: z.string().min(1),
  localCredits: z.number().nonnegative(),
  grade: z.string().optional(),
  status: z.enum(["completed", "waived"]),
  source: z.string(),
  topics: z.array(z.string()).default([]),
  verified: z.boolean().default(false),
});