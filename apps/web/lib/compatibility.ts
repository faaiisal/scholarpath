// Academic compatibility diagnostic: transparent, explicit comparisons only.
//
// Rules (also covered by tests):
// - A requirement is only ever marked "meets" / "does not meet" when both the
//   programme requirement and the applicant evidence are structured and use
//   the same scale. Grading scales are never converted.
// - Missing programme data yields "insufficient_programme_data"; missing
//   applicant information yields "applicant_information_missing". Missing
//   data is never treated as a failed requirement.
// - Unstructured requirement text yields "needs_manual_review" with the
//   applicant evidence listed for a human to judge.
// - No eligibility percentage, probability, ranking score, or guarantee is
//   produced. Reports are computed fresh per request and never persisted.

import type { PublicProgramme } from "./public-programme";
import { verificationLabel } from "./programme-filters";

export type CompatibilityStatus =
  | "meets_recorded_requirement"
  | "does_not_meet_recorded_requirement"
  | "needs_manual_review"
  | "insufficient_programme_data"
  | "applicant_information_missing";

export const STATUS_LABELS: Record<CompatibilityStatus, string> = {
  meets_recorded_requirement: "Meets recorded requirement",
  does_not_meet_recorded_requirement: "Does not meet recorded requirement",
  needs_manual_review: "Needs manual review",
  insufficient_programme_data: "Insufficient programme data",
  applicant_information_missing: "Applicant information missing",
};

export type CompatibilityCheckKind = "academic_result" | "english" | "experience" | "general";

export interface CompatibilityCheck {
  kind: CompatibilityCheckKind;
  requirement: string;
  status: CompatibilityStatus;
  explanation: string;
  evidence: string[];
  /** Existing profile section the applicant can complete for missing data. */
  missingInfoHref?: string;
}

export interface CompatibilityApplicant {
  education: Array<{
    degreeTitle: string;
    fieldOfStudy?: string;
    institution?: string;
    studyStatus?: string;
    endDate?: string;
    result?: { value: number; scale: number; gradeClass?: string };
  }>;
  languages: Array<{
    testType: string;
    overallScore?: number;
    testDate?: string;
    expiryDate?: string;
  }>;
  experience: Array<{
    organisation: string;
    role: string;
    startDate: string;
    endDate?: string;
    isCurrent?: boolean;
  }>;
}

export interface CompatibilityReport {
  programme: {
    id: string;
    acronym: string;
    name: string;
    verificationLabel: string;
    lastCheckedAt: string | null;
    sources: Array<{ title: string; url: string; checkedAt: string; origin: string }>;
  };
  generatedAt: string;
  checks: CompatibilityCheck[];
  statusCounts: Record<CompatibilityStatus, number>;
  disclaimer: string;
}

export const COMPATIBILITY_DISCLAIMER =
  "This diagnostic compares only explicit, structured values recorded in the catalogue and your saved profile. It is not an eligibility, admission, or funding guarantee. Always confirm requirements on the official programme source.";

const CGPA_PATTERN =
  /\b(?:cgpa|gpa)\b[^0-9]{0,24}?(\d+(?:\.\d+)?)(?:\s*(?:\/|out of|on a scale of)\s*(\d+(?:\.\d+)?))?/i;
const EXPERIENCE_PATTERN =
  /(\d+(?:\.\d+)?)\s*(?:years?|yrs?\.?)\s+(?:of\s+)?(?:relevant\s+)?(?:work\s+|professional\s+)?experience/i;
const IELTS_PATTERN = /\bielts\b[^0-9]{0,24}?(\d+(?:\.\d+)?)/i;
const TOEFL_PATTERN = /\btoefl\b[^0-9]{0,24}?(\d+(?:\.\d+)?)/i;

function emptyCounts(): Record<CompatibilityStatus, number> {
  return {
    meets_recorded_requirement: 0,
    does_not_meet_recorded_requirement: 0,
    needs_manual_review: 0,
    insufficient_programme_data: 0,
    applicant_information_missing: 0,
  };
}

function describeEducation(applicant: CompatibilityApplicant): string[] {
  return applicant.education.map((record) => {
    const parts = [record.degreeTitle, record.institution, record.fieldOfStudy]
      .filter(Boolean)
      .join(" · ");
    const result = record.result
      ? ` — result ${record.result.value}/${record.result.scale}`
      : " — no result recorded";
    const year = record.endDate ? ` (${record.endDate.slice(0, 4)})` : "";
    return `${parts}${year}${result}`;
  });
}

function totalExperienceYears(
  experience: CompatibilityApplicant["experience"],
  now: Date
): number {
  let total = 0;
  for (const record of experience) {
    const start = Date.parse(record.startDate);
    const end = record.isCurrent
      ? now.getTime()
      : record.endDate
        ? Date.parse(record.endDate)
        : Number.NaN;
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) continue;
    total += (end - start) / (365.25 * 86_400_000);
  }
  return Math.round(total * 10) / 10;
}

function academicResultCheck(
  text: string,
  applicant: CompatibilityApplicant
): CompatibilityCheck {
  const match = CGPA_PATTERN.exec(text);
  const minimum = match ? Number(match[1]) : Number.NaN;
  const requiredScale = match?.[2] ? Number(match[2]) : undefined;
  const evidence = describeEducation(applicant);

  if (Number.isNaN(minimum)) {
    return {
      kind: "academic_result",
      requirement: text,
      status: "needs_manual_review",
      explanation:
        "This requirement mentions results without an explicit comparable minimum we can parse. Compare the recorded text with your qualifications manually.",
      evidence,
    };
  }

  if (applicant.education.length === 0) {
    return {
      kind: "academic_result",
      requirement: text,
      status: "applicant_information_missing",
      explanation: `The programme records a minimum of ${minimum}${requiredScale ? `/${requiredScale}` : ""}, but no education records are saved on your profile.`,
      evidence,
      missingInfoHref: "/education",
    };
  }

  const withResult = applicant.education.filter(
    (record) => record.result && Number.isFinite(record.result.value) && Number.isFinite(record.result.scale)
  );
  if (withResult.length === 0) {
    return {
      kind: "academic_result",
      requirement: text,
      status: "applicant_information_missing",
      explanation:
        "Your saved education records have no CGPA/result values to compare with this requirement.",
      evidence,
      missingInfoHref: "/education",
    };
  }

  if (requiredScale === undefined) {
    return {
      kind: "academic_result",
      requirement: text,
      status: "needs_manual_review",
      explanation: `The programme records a minimum of ${minimum} but does not state the grading scale. Scales are never converted, so this needs manual review against ${withResult
        .map((r) => `${r.result?.value}/${r.result?.scale}`)
        .join(", ")}.`,
      evidence,
    };
  }

  const comparable = withResult.filter((record) => record.result?.scale === requiredScale);
  if (comparable.length === 0) {
    return {
      kind: "academic_result",
      requirement: text,
      status: "needs_manual_review",
      explanation: `Your recorded results use a different grading scale than the programme's ${requiredScale} scale. Scales are never converted automatically.`,
      evidence,
    };
  }

  const best = Math.max(...comparable.map((record) => record.result?.value ?? Number.NaN));
  return {
    kind: "academic_result",
    requirement: text,
    status: best >= minimum ? "meets_recorded_requirement" : "does_not_meet_recorded_requirement",
    explanation:
      best >= minimum
        ? `Your best comparable result is ${best}/${requiredScale}, which meets the recorded minimum of ${minimum}/${requiredScale}.`
        : `Your best comparable result is ${best}/${requiredScale}, below the recorded minimum of ${minimum}/${requiredScale}.`,
    evidence,
  };
}

function englishCheck(
  policy: string,
  applicant: CompatibilityApplicant,
  now: Date
): CompatibilityCheck {
  const text = policy.trim();
  const ielts = IELTS_PATTERN.exec(text);
  const toefl = TOEFL_PATTERN.exec(text);
  const mentioned = ielts ? { type: "ielts", minimum: Number(ielts[1]), label: "IELTS" }
    : toefl ? { type: "toefl", minimum: Number(toefl[1]), label: "TOEFL" }
    : null;
  const evidence = applicant.languages.map((record) => {
    const score = record.overallScore !== undefined ? ` overall ${record.overallScore}` : " (no score recorded)";
    const expiry = record.expiryDate ? `, expires ${record.expiryDate}` : "";
    return `${record.testType.toUpperCase()}${score}${expiry}`;
  });

  if (!mentioned) {
    return {
      kind: "english",
      requirement: text,
      status: "needs_manual_review",
      explanation:
        "The recorded English policy has no explicit comparable test score. Confirm in the official programme information whether a test or medium-of-instruction certificate is accepted.",
      evidence,
    };
  }

  if (applicant.languages.length === 0) {
    return {
      kind: "english",
      requirement: text,
      status: "applicant_information_missing",
      explanation: `The programme records a minimum ${mentioned.label} overall of ${mentioned.minimum}, but no language proficiency is saved on your profile.`,
      evidence,
      missingInfoHref: "/languages",
    };
  }

  const matching = applicant.languages.filter(
    (record) => record.testType === mentioned.type && record.overallScore !== undefined
  );
  if (matching.length === 0) {
    return {
      kind: "english",
      requirement: text,
      status: "needs_manual_review",
      explanation: `You have no saved ${mentioned.label} score to compare with the recorded minimum of ${mentioned.minimum}. Other saved tests are listed as evidence.`,
      evidence,
      missingInfoHref: "/languages",
    };
  }

  const usable = matching.filter((record) => {
    if (!record.expiryDate) return true;
    const expiry = Date.parse(record.expiryDate);
    return Number.isNaN(expiry) || expiry >= now.getTime();
  });
  if (usable.length === 0) {
    return {
      kind: "english",
      requirement: text,
      status: "needs_manual_review",
      explanation: `Your saved ${mentioned.label} score(s) appear expired, so they cannot be compared reliably with the recorded minimum of ${mentioned.minimum}.`,
      evidence,
      missingInfoHref: "/languages",
    };
  }

  const best = Math.max(...usable.map((record) => record.overallScore ?? Number.NaN));
  return {
    kind: "english",
    requirement: text,
    status: best >= mentioned.minimum ? "meets_recorded_requirement" : "does_not_meet_recorded_requirement",
    explanation:
      best >= mentioned.minimum
        ? `Your best unexpired ${mentioned.label} overall is ${best}, meeting the recorded minimum of ${mentioned.minimum}.`
        : `Your best unexpired ${mentioned.label} overall is ${best}, below the recorded minimum of ${mentioned.minimum}.`,
    evidence,
  };
}

function experienceCheck(
  text: string,
  requiredYears: number,
  applicant: CompatibilityApplicant,
  now: Date
): CompatibilityCheck {
  const evidence = applicant.experience.map(
    (record) =>
      `${record.role} at ${record.organisation} (${record.startDate.slice(0, 4)} – ${record.isCurrent ? "present" : (record.endDate ?? "unknown").slice(0, 4)})`
  );

  if (applicant.experience.length === 0) {
    return {
      kind: "experience",
      requirement: text,
      status: "applicant_information_missing",
      explanation: `The programme records ${requiredYears} year(s) of experience, but no experience is saved on your profile.`,
      evidence,
      missingInfoHref: "/experience",
    };
  }

  const total = totalExperienceYears(applicant.experience, now);
  return {
    kind: "experience",
    requirement: text,
    status: total >= requiredYears ? "meets_recorded_requirement" : "does_not_meet_recorded_requirement",
    explanation:
      total >= requiredYears
        ? `Your saved experience totals about ${total} year(s) (sum of record durations; overlapping roles may overstate the true span), meeting the recorded ${requiredYears} year(s).`
        : `Your saved experience totals about ${total} year(s) (sum of record durations), below the recorded ${requiredYears} year(s).`,
    evidence,
  };
}

export function buildCompatibilityReport(
  programme: PublicProgramme,
  applicant: CompatibilityApplicant,
  now: Date = new Date()
): CompatibilityReport {
  const checks: CompatibilityCheck[] = [];

  for (const raw of programme.requirements ?? []) {
    const text = raw.trim();
    if (!text) continue;
    if (/\b(?:cgpa|gpa)\b/i.test(text)) {
      checks.push(academicResultCheck(text, applicant));
      continue;
    }
    const experienceMatch = EXPERIENCE_PATTERN.exec(text);
    if (experienceMatch) {
      checks.push(
        experienceCheck(text, Number(experienceMatch[1]), applicant, now)
      );
      continue;
    }
    checks.push({
      kind: "general",
      requirement: text,
      status: "needs_manual_review",
      explanation:
        "This requirement is recorded as unstructured text and cannot be compared automatically. Check it against your saved profile evidence and the official programme information.",
      evidence: describeEducation(applicant),
    });
  }

  const englishPolicy = (programme.englishPolicy ?? "").trim();
  if (englishPolicy) {
    checks.push(englishCheck(englishPolicy, applicant, now));
  }

  if (checks.length === 0) {
    checks.push({
      kind: "general",
      requirement: "Programme academic and English requirements",
      status: "insufficient_programme_data",
      explanation:
        "This catalogue record contains no academic requirements or English policy to compare against. Absence of data is not a pass or a fail — check the official programme website.",
      evidence: describeEducation(applicant),
    });
  }

  const statusCounts = emptyCounts();
  for (const check of checks) statusCounts[check.status] += 1;

  return {
    programme: {
      id: programme.id,
      acronym: programme.acronym,
      name: programme.name,
      verificationLabel: verificationLabel(programme.verificationStatus),
      lastCheckedAt: programme.lastCheckedAt ?? null,
      sources: (programme.sources ?? []).map((source) => ({
        title: source.title,
        url: source.url,
        checkedAt: source.checkedAt,
        origin: source.origin,
      })),
    },
    generatedAt: now.toISOString(),
    checks,
    statusCounts,
    disclaimer: COMPATIBILITY_DISCLAIMER,
  };
}
