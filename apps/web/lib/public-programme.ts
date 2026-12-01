import type { Programme } from "./types";

// The subset of a stored programme that is safe to serve publicly. The JSON
// store keeps applicant-owned fields on the same record (`status`,
// `personalNotes`, `personalDeadlineOverride`), so public pages and public GET
// responses must project through this function instead of returning a whole
// Programme object.
export type PublicProgramme = Pick<
  Programme,
  | "id"
  | "acronym"
  | "name"
  | "countries"
  | "consortium"
  | "urls"
  | "intakeYear"
  | "applicationOpen"
  | "applicationDeadline"
  | "deadlineTimezone"
  | "courseStart"
  | "courseEnd"
  | "requirements"
  | "englishPolicy"
  | "funding"
  | "documents"
  | "selectionCriteria"
  | "contact"
  | "sources"
  | "verificationStatus"
  | "lastCheckedAt"
>;

export function toPublicProgramme(p: Programme): PublicProgramme {
  return {
    id: p.id,
    acronym: p.acronym,
    name: p.name,
    countries: p.countries,
    consortium: p.consortium,
    urls: p.urls,
    intakeYear: p.intakeYear,
    applicationOpen: p.applicationOpen,
    applicationDeadline: p.applicationDeadline,
    deadlineTimezone: p.deadlineTimezone,
    courseStart: p.courseStart,
    courseEnd: p.courseEnd,
    requirements: p.requirements,
    englishPolicy: p.englishPolicy,
    funding: p.funding,
    documents: p.documents,
    selectionCriteria: p.selectionCriteria,
    contact: p.contact,
    sources: p.sources,
    verificationStatus: p.verificationStatus,
    lastCheckedAt: p.lastCheckedAt,
  };
}
