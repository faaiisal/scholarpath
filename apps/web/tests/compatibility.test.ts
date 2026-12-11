import { describe, expect, it } from "vitest";

import {
  buildCompatibilityReport,
  type CompatibilityApplicant,
} from "@/lib/compatibility";
import type { PublicProgramme } from "@/lib/public-programme";

const now = new Date(2026, 11, 10);

function programme(overrides: Partial<PublicProgramme> = {}): PublicProgramme {
  return {
    id: "prog_1",
    acronym: "TEST",
    name: "Test Programme",
    countries: ["Finland"],
    consortium: [],
    urls: { official: "https://example.test" },
    intakeYear: 2027,
    applicationDeadline: undefined,
    deadlineTimezone: "UTC",
    courseStart: undefined,
    courseEnd: undefined,
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    contact: undefined,
    sources: [
      { url: "https://example.test/src", title: "Official source", checkedAt: "2026-11-01", origin: "user_supplied" },
    ],
    verificationStatus: "verified_official_2027_call",
    lastCheckedAt: "2026-11-30",
    ...overrides,
  };
}

function applicant(overrides: Partial<CompatibilityApplicant> = {}): CompatibilityApplicant {
  return {
    education: [
      {
        degreeTitle: "B.Sc. Computer Science",
        fieldOfStudy: "Computer Science",
        institution: "Test University",
        studyStatus: "completed",
        endDate: "2024-06-01",
        result: { value: 3.4, scale: 4 },
      },
    ],
    languages: [{ testType: "ielts", overallScore: 7, testDate: "2026-01-01", expiryDate: "2028-01-01" }],
    experience: [
      { organisation: "Acme", role: "Developer", startDate: "2022-01-01", endDate: "2026-01-01", isCurrent: false },
    ],
    ...overrides,
  };
}

describe("explicit academic result requirements", () => {
  it("meets when the comparable scale result reaches the recorded minimum", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0/4.0"] }),
      applicant(),
      now
    );
    expect(report.checks[0]).toMatchObject({ status: "meets_recorded_requirement" });
    expect(report.checks[0]?.evidence.join(" ")).toContain("3.4/4");
  });

  it("does not meet when the comparable result is below the recorded minimum", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.5/4.0"] }),
      applicant(),
      now
    );
    expect(report.checks[0]?.status).toBe("does_not_meet_recorded_requirement");
  });

  it("never converts incompatible grading scales", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0/4.0"] }),
      applicant({
        education: [
          { degreeTitle: "B.Sc.", result: { value: 68, scale: 100 } },
        ],
      }),
      now
    );
    expect(report.checks[0]?.status).toBe("needs_manual_review");
    expect(report.checks[0]?.explanation).toMatch(/different grading scale/i);
  });

  it("needs manual review when the programme omits the scale", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0"] }),
      applicant(),
      now
    );
    expect(report.checks[0]?.status).toBe("needs_manual_review");
    expect(report.checks[0]?.explanation).toMatch(/does not state the grading scale/i);
  });

  it("reports missing applicant information instead of failing", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0/4.0"] }),
      applicant({ education: [] }),
      now
    );
    expect(report.checks[0]?.status).toBe("applicant_information_missing");
    expect(report.checks[0]?.missingInfoHref).toBe("/education");
  });

  it("reports missing results instead of failing", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0/4.0"] }),
      applicant({ education: [{ degreeTitle: "B.Sc." }] }),
      now
    );
    expect(report.checks[0]?.status).toBe("applicant_information_missing");
  });
});

describe("english requirements", () => {
  it("meets an explicit IELTS minimum with an unexpired score", () => {
    const report = buildCompatibilityReport(
      programme({ englishPolicy: "IELTS 6.5 overall" }),
      applicant(),
      now
    );
    expect(report.checks[0]).toMatchObject({ kind: "english", status: "meets_recorded_requirement" });
  });

  it("does not meet when the score is below the recorded minimum", () => {
    const report = buildCompatibilityReport(
      programme({ englishPolicy: "IELTS 7.5 overall" }),
      applicant(),
      now
    );
    expect(report.checks[0]?.status).toBe("does_not_meet_recorded_requirement");
  });

  it("requires manual review for an expired score", () => {
    const report = buildCompatibilityReport(
      programme({ englishPolicy: "IELTS 6.5 overall" }),
      applicant({
        languages: [{ testType: "ielts", overallScore: 8, expiryDate: "2020-01-01" }],
      }),
      now
    );
    expect(report.checks[0]?.status).toBe("needs_manual_review");
  });

  it("requires manual review when only a different test is saved", () => {
    const report = buildCompatibilityReport(
      programme({ englishPolicy: "IELTS 6.5 overall" }),
      applicant({ languages: [{ testType: "toefl", overallScore: 95 }] }),
      now
    );
    expect(report.checks[0]?.status).toBe("needs_manual_review");
  });

  it("reports missing language information with a profile link", () => {
    const report = buildCompatibilityReport(
      programme({ englishPolicy: "IELTS 6.5 overall" }),
      applicant({ languages: [] }),
      now
    );
    expect(report.checks[0]?.status).toBe("applicant_information_missing");
    expect(report.checks[0]?.missingInfoHref).toBe("/languages");
  });
});

describe("experience requirements", () => {
  it("meets an explicit years-of-experience requirement", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["2 years of relevant work experience"] }),
      applicant(),
      now
    );
    expect(report.checks[0]).toMatchObject({ kind: "experience", status: "meets_recorded_requirement" });
  });

  it("does not meet when saved experience is shorter", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["10 years of experience"] }),
      applicant(),
      now
    );
    expect(report.checks[0]?.status).toBe("does_not_meet_recorded_requirement");
  });

  it("reports missing experience instead of failing", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["2 years of experience"] }),
      applicant({ experience: [] }),
      now
    );
    expect(report.checks[0]?.status).toBe("applicant_information_missing");
    expect(report.checks[0]?.missingInfoHref).toBe("/experience");
  });
});

describe("unstructured and missing programme data", () => {
  it("sends unstructured requirements to manual review with evidence", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["A bachelor's degree in a relevant subject"] }),
      applicant(),
      now
    );
    expect(report.checks[0]?.status).toBe("needs_manual_review");
    expect(report.checks[0]?.evidence).toHaveLength(1);
  });

  it("reports insufficient programme data when nothing is recorded", () => {
    const report = buildCompatibilityReport(programme(), applicant(), now);
    expect(report.checks).toHaveLength(1);
    expect(report.checks[0]?.status).toBe("insufficient_programme_data");
  });

  it("handles invalid applicant values without crashing or failing them", () => {
    const report = buildCompatibilityReport(
      programme({ requirements: ["Minimum CGPA 3.0/4.0"], englishPolicy: "IELTS 6.5" }),
      applicant({
        education: [{ degreeTitle: "B.Sc.", result: { value: Number.NaN, scale: 4 } }],
        languages: [{ testType: "ielts" }],
        experience: [{ organisation: "X", role: "Y", startDate: "not-a-date" }],
      }),
      now
    );
    expect(report.checks.map((c) => c.status)).not.toContain("does_not_meet_recorded_requirement");
  });
});

describe("report integrity", () => {
  it("never emits scores, probabilities, rankings, or eligibility verdicts", () => {
    const report = buildCompatibilityReport(
      programme({
        requirements: ["Minimum CGPA 3.0/4.0", "2 years of experience"],
        englishPolicy: "IELTS 6.5 overall",
      }),
      applicant(),
      now
    );
    const serialized = JSON.stringify(report);
    expect(serialized).not.toMatch(/score|percent|probability|rank|guarantee(d|s)? (eligib|admiss|fund)/i);
    expect(report.disclaimer).toMatch(/not an eligibility/i);
    expect(Object.keys(report)).not.toContain("overallScore");
    expect(Object.keys(report)).not.toContain("eligibility");
  });

  it("carries programme provenance and counts statuses factually", () => {
    const report = buildCompatibilityReport(
      programme({
        requirements: ["Minimum CGPA 3.0/4.0"],
        englishPolicy: "IELTS 6.5 overall",
      }),
      applicant(),
      now
    );
    expect(report.programme.verificationLabel).toBe("Recorded: official 2027 call");
    expect(report.programme.lastCheckedAt).toBe("2026-11-30");
    expect(report.programme.sources[0]?.origin).toBe("user_supplied");
    expect(report.statusCounts.meets_recorded_requirement).toBe(2);
    expect(report.generatedAt).toBe(now.toISOString());
  });

  it("does not mutate its inputs", () => {
    const p = programme({ requirements: ["Minimum CGPA 3.0/4.0"] });
    const a = applicant();
    const before = JSON.stringify({ p, a });
    buildCompatibilityReport(p, a, now);
    expect(JSON.stringify({ p, a })).toBe(before);
  });
});
