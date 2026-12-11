// Pure, shared profile-completion logic for applicant-facing pages.
//
// The section statuses below preserve the six-section calculation already used
// by the dashboard and onboarding checklist. This module only centralises it;
// it does not add a scoring model or infer eligibility.

export type SectionStatus = "not_started" | "in_progress" | "completed";

// A structural subset of ApplicantProfileDTO. Keeping this local avoids a
// module-load dependency on the API client (and its environment checks) in
// pure unit tests.
export interface ProfileLike {
  profileStatus?: SectionStatus;
  fullLegalName?: string;
  countryOfResidence?: string;
  intendedFieldOfStudy?: string;
  nationality?: string[];
}

export interface ProfileCounts {
  education: number;
  languages: number;
  experience: number;
  achievements: number;
  references: number;
}

export interface ProfileSection {
  key: string;
  label: string;
  href: string;
  status: SectionStatus;
  missing: string[];
}

export interface ProfileCompletion {
  sections: ProfileSection[];
  completedCount: number;
  total: number;
  percent: number;
}

function count(value: number | undefined): number {
  return Number.isFinite(value) && (value ?? 0) > 0 ? Math.floor(value as number) : 0;
}

export function getMissingProfileFields(profile: ProfileLike | null): string[] {
  const missing: string[] = [];
  if (!profile?.fullLegalName?.trim()) missing.push("Full legal name");
  if (!profile?.countryOfResidence?.trim()) missing.push("Country of residence");
  if (!profile?.intendedFieldOfStudy?.trim()) missing.push("Intended field of study");
  return missing;
}

export function getProfileCompletion(
  profile: ProfileLike | null,
  counts: ProfileCounts
): ProfileCompletion {
  const hasText = (value?: string) => Boolean(value?.trim());
  const profileComplete =
    profile?.profileStatus === "completed" ||
    (hasText(profile?.fullLegalName) &&
      hasText(profile?.countryOfResidence) &&
      hasText(profile?.intendedFieldOfStudy));

  const sections: ProfileSection[] = [
    {
      key: "profile",
      label: "Personal information",
      href: "/profile",
      status: profileComplete
        ? "completed"
        : profile
          ? "in_progress"
          : "not_started",
      missing: profileComplete ? [] : getMissingProfileFields(profile),
    },
    {
      key: "education",
      label: "Education",
      href: "/education",
      status: count(counts.education) > 0 ? "completed" : "not_started",
      missing: count(counts.education) > 0 ? [] : ["Add at least one degree or qualification"],
    },
    {
      key: "languages",
      label: "Languages",
      href: "/languages",
      status: count(counts.languages) > 0 ? "completed" : "not_started",
      missing: count(counts.languages) > 0 ? [] : ["Add a language test or medium-of-instruction record"],
    },
    {
      key: "experience",
      label: "Experience",
      href: "/experience",
      status: count(counts.experience) > 0 ? "completed" : "not_started",
      missing: count(counts.experience) > 0 ? [] : ["Add work, research or volunteer experience"],
    },
    {
      key: "achievements",
      label: "Achievements",
      href: "/achievements",
      status: count(counts.achievements) > 0 ? "completed" : "not_started",
      missing: count(counts.achievements) > 0 ? [] : ["Add an award, publication or project"],
    },
    {
      key: "references",
      label: "References",
      href: "/references",
      status: count(counts.references) > 0 ? "completed" : "not_started",
      missing: count(counts.references) > 0 ? [] : ["Add at least one referee"],
    },
  ];

  const completedCount = sections.filter((s) => s.status === "completed").length;
  const total = sections.length;

  return {
    sections,
    completedCount,
    total,
    percent: total === 0 ? 0 : Math.round((completedCount / total) * 100),
  };
}
