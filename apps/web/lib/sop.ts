// SOP editor shared types and helpers (mirrors apps/server ai-scorer rubric).

export const RUBRIC_CRITERIA = [
  "motivation_and_programme_fit",
  "academic_preparation",
  "relevant_experience",
  "career_goals",
  "research_or_professional_interests",
  "clarity_and_structure",
  "evidence_and_specificity",
  "grammar_and_readability",
] as const;

export type RubricCriterionKey = (typeof RUBRIC_CRITERIA)[number];

export const CRITERION_LABELS: Record<RubricCriterionKey, string> = {
  motivation_and_programme_fit: "Motivation and programme fit",
  academic_preparation: "Academic preparation",
  relevant_experience: "Relevant experience",
  career_goals: "Career goals",
  research_or_professional_interests: "Research or professional interests",
  clarity_and_structure: "Clarity and structure",
  evidence_and_specificity: "Evidence and specificity",
  grammar_and_readability: "Grammar and readability",
};

export interface RubricCriterionResult {
  criterion: RubricCriterionKey;
  score: number;
  assessment: string;
  strengths: string[];
  improvements: string[];
  suggestions: string[];
}

export interface RubricResult {
  criteria: RubricCriterionResult[];
  overallFeedback: string;
  advisory: true;
  model: string;
  generatedAt: string;
}

export function countWords(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}
