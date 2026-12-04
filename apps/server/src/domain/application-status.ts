import type {
  ApplicationEventActor,
  ApplicationEventType,
} from "./types.js";

// Application status is independent of account status and document status.
export const APPLICATION_STATUSES = [
  "saved",
  "preparing",
  "ready_to_submit",
  "submitted_external",
  "submitted_internal",
  "under_review",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
  "expired",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_EVENT_TYPES = [
  "created",
  "status_changed",
  "note",
  "submission_recorded",
  "system_verified",
] as const;

export const APPLICANT_EVENT_TYPES = [
  "created",
  "status_changed",
  "note",
  "submission_recorded",
] as const;

// Full allowed transition graph for staff and system operations. Applicants
// are restricted to APPLICANT_TRANSITIONS below and can never assert that a
// provider made an official decision.
const STAFF_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  saved: ["preparing", "ready_to_submit", "withdrawn"],
  preparing: ["saved", "ready_to_submit", "withdrawn"],
  ready_to_submit: ["preparing", "submitted_external", "submitted_internal", "withdrawn"],
  submitted_external: ["under_review", "withdrawn", "expired"],
  submitted_internal: ["under_review", "withdrawn", "expired"],
  under_review: ["interview", "offer", "rejected", "withdrawn", "expired"],
  interview: ["offer", "rejected", "withdrawn"],
  offer: ["accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: [],
  withdrawn: [],
  expired: [],
};

// Applicants may only self-record preparation and their own external
// submission. Provider-side milestones and outcomes are staff/system only.
const APPLICANT_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  saved: ["preparing", "ready_to_submit", "withdrawn"],
  preparing: ["saved", "ready_to_submit", "withdrawn"],
  ready_to_submit: ["submitted_external", "withdrawn"],
  submitted_external: ["withdrawn"],
  submitted_internal: [],
  under_review: [],
  interview: [],
  offer: [],
  accepted: [],
  rejected: [],
  withdrawn: [],
  expired: [],
};

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return (
    typeof value === "string" &&
    (APPLICATION_STATUSES as readonly string[]).includes(value)
  );
}

export function isApplicationEventType(
  value: unknown
): value is ApplicationEventType {
  return (
    typeof value === "string" &&
    (APPLICATION_EVENT_TYPES as readonly string[]).includes(value)
  );
}

export function isApplicantEventType(
  value: unknown
): value is (typeof APPLICANT_EVENT_TYPES)[number] {
  return (
    typeof value === "string" &&
    (APPLICANT_EVENT_TYPES as readonly string[]).includes(value)
  );
}

export function allowedTransitions(
  actor: ApplicationEventActor,
  from: ApplicationStatus
): readonly ApplicationStatus[] {
  return actor === "applicant"
    ? APPLICANT_TRANSITIONS[from]
    : STAFF_TRANSITIONS[from];
}

export function isAllowedTransition(
  actor: ApplicationEventActor,
  from: ApplicationStatus,
  to: ApplicationStatus
): boolean {
  return allowedTransitions(actor, from).includes(to);
}

export function assertAllowedEventType(
  actor: ApplicationEventActor,
  type: ApplicationEventType
): void {
  if (actor === "applicant" && !isApplicantEventType(type)) {
    throw new Error("Applicants cannot create this event type.");
  }
}
