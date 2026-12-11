import { describe, expect, it } from "vitest";

import {
  getMissingProfileFields,
  getProfileCompletion,
  type ProfileCounts,
} from "@/lib/profile-completion";

const emptyCounts: ProfileCounts = {
  education: 0,
  languages: 0,
  experience: 0,
  achievements: 0,
  references: 0,
};

describe("profile completion", () => {
  it("starts empty with no profile or records", () => {
    const result = getProfileCompletion(null, emptyCounts);
    expect(result.percent).toBe(0);
    expect(result.completedCount).toBe(0);
    expect(result.total).toBe(6);
    expect(result.sections.every((section) => section.status === "not_started")).toBe(true);
    expect(result.sections[0]?.missing).toEqual([
      "Full legal name",
      "Country of residence",
      "Intended field of study",
    ]);
  });

  it("uses the existing six-section calculation for the personal section", () => {
    const fields = {
      fullLegalName: "Test Applicant",
      countryOfResidence: "Finland",
      intendedFieldOfStudy: "Computer Science",
    };
    const byFields = getProfileCompletion(fields, emptyCounts);
    expect(byFields.sections[0]?.status).toBe("completed");
    expect(byFields.percent).toBe(Math.round(100 / 6));

    const byStatus = getProfileCompletion({ profileStatus: "completed" }, emptyCounts);
    expect(byStatus.sections[0]?.status).toBe("completed");
    expect(byStatus.sections[0]?.missing).toEqual([]);
  });

  it("treats a partially filled profile as in progress", () => {
    const result = getProfileCompletion({ fullLegalName: "Test Applicant" }, emptyCounts);
    expect(result.sections[0]?.status).toBe("in_progress");
    expect(result.sections[0]?.missing).toEqual([
      "Country of residence",
      "Intended field of study",
    ]);
  });

  it("marks collection sections complete only when records exist", () => {
    const result = getProfileCompletion(null, {
      education: 2,
      languages: 1,
      experience: 0,
      achievements: 0,
      references: 1,
    });
    const statuses = Object.fromEntries(result.sections.map((s) => [s.key, s.status]));
    expect(statuses).toMatchObject({
      education: "completed",
      languages: "completed",
      experience: "not_started",
      achievements: "not_started",
      references: "completed",
    });
    expect(result.completedCount).toBe(3);
    expect(result.percent).toBe(50);
  });

  it("handles negative, fractional and non-finite counts safely", () => {
    const result = getProfileCompletion(null, {
      education: -3,
      languages: Number.NaN,
      experience: 1.9,
      achievements: Number.POSITIVE_INFINITY,
      references: 1,
    });
    expect(result.sections[0]?.status).toBe("not_started");
    expect(result.sections.find((s) => s.key === "experience")?.status).toBe("completed");
    expect(result.sections.find((s) => s.key === "achievements")?.status).toBe("not_started");
    expect(result.sections.find((s) => s.key === "languages")?.status).toBe("not_started");
  });

  it("does not mutate its inputs", () => {
    const counts = { ...emptyCounts };
    const profile = { fullLegalName: "Test Applicant" };
    const beforeCounts = JSON.stringify(counts);
    const beforeProfile = JSON.stringify(profile);
    getProfileCompletion(profile, counts);
    expect(JSON.stringify(counts)).toBe(beforeCounts);
    expect(JSON.stringify(profile)).toBe(beforeProfile);
  });

  it("does not count whitespace-only personal fields as complete", () => {
    const result = getProfileCompletion(
      {
        fullLegalName: "   ",
        countryOfResidence: "  ",
        intendedFieldOfStudy: "\t",
      },
      emptyCounts
    );
    expect(result.sections[0]?.status).toBe("in_progress");
    expect(getMissingProfileFields({ fullLegalName: "  " })).toContain("Full legal name");
  });

  it("reports only the essential personal fields as missing", () => {
    expect(
      getMissingProfileFields({
        fullLegalName: "Test Applicant",
        countryOfResidence: "Finland",
        intendedFieldOfStudy: "Computer Science",
        nationality: [],
      })
    ).toEqual([]);
  });
});
