import { getProfile, getProgrammes } from "./repo";
import type { Assessment } from "./types";

const SUBJECT_KEYWORDS: Record<string, string[]> = {
  ai: ["artificial intelligence", "ai", "machine learning", "pattern recognition", "neuroinformatics"],
  programming: ["programming", "software", "structured programming"],
  math: ["mathematics", "numerical analysis", "calculus", "statistics", "discrete"],
  databases: ["database", "databases"],
  systems: ["system analysis", "embedded", "operating"],
};

export function inferTopics(courseName: string): string[] {
  const n = courseName.toLowerCase();
  const out: string[] = [];
  for (const [k, words] of Object.entries(SUBJECT_KEYWORDS)) {
    if (words.some((w) => n.includes(w))) out.push(k);
  }
  if (out.length === 0) out.push("other");
  return out;
}

export function buildAssessment(programmeId: string): Assessment {
  const profile = getProfile();
  const prog = getProgrammes().find((p) => p.id === programmeId)!;
  const matched: { courseId: string; reason: string }[] = [];
  const topics = new Set(profile.courses.flatMap((c) => c.topics.length ? c.topics : inferTopics(c.name)));
  // generic: all programmes get moderate if CS topics present
  const hasAI = topics.has("ai");
  const hasMath = topics.has("math");
  const hasProgramming = topics.has("programming");
  for (const c of profile.courses) {
    if (c.status === "waived") continue;
    const t = c.topics.length ? c.topics : inferTopics(c.name);
    if (t.includes("ai") || t.includes("programming") || t.includes("math") || t.includes("databases") || t.includes("systems")) {
      matched.push({ courseId: c.id, reason: `Course "${c.name}" contributes ${t.join(", ")} topics` });
    }
  }
  const subjectFit: Assessment["subjectFit"] =
    hasAI && hasProgramming ? "moderate" : hasProgramming ? "weak" : "unknown";
  const eligibilityStatus: Assessment["eligibilityStatus"] =
    profile.degrees.length >= 1 ? "likely" : "unclear";
  const scholarship: Assessment["scholarshipCompetitiveness"] =
    (profile.degrees.find((d) => d.level === "bsc")?.cgpa ?? 0) >= 3.0 ? "medium" : "low";
  const gaps: string[] = [];
  if (!hasMath) gaps.push("Mathematics foundation may need verification");
  if ((profile.degrees.find((d) => d.level === "bsc")?.cgpa ?? 0) < 3.0) gaps.push("BSc CGPA below 3.0 may weaken scholarship ranking");
  gaps.push("162 local credits are not automatically 162 ECTS; equivalence programme-specific");
  if (profile.graduationDateDiscrepancy) gaps.push("Resolve BSc graduation date discrepancy before applying");
  const rationale = `Matched ${matched.length} completed courses. Subject fit ${subjectFit}. Formal eligibility ${eligibilityStatus} (not an official decision). Scholarship competitiveness ${scholarship}.`;
  return {
    id: `asm_${programmeId}`,
    programmeId,
    subjectFit,
    eligibilityStatus,
    scholarshipCompetitiveness: scholarship,
    confidence: "low",
    matchedCourses: matched,
    gaps,
    rationale,
    updatedAt: new Date().toISOString(),
  };
}

export function getAllAssessments(): Assessment[] {
  const existing = new Map((require("./repo").getAssessments() as Assessment[]).map((a) => [a.programmeId, a]));
  const out: Assessment[] = [];
  for (const p of getProgrammes()) {
    out.push(existing.get(p.id) ?? buildAssessment(p.id));
  }
  return out;
}