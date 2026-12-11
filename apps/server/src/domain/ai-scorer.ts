import { z } from "zod";

import { DomainError } from "./errors.js";

// AI rubric scoring for SOP drafts.
//
// Provider: any OpenAI-compatible chat-completions endpoint, configured
// server-side only (OPENAI_API_KEY). When unconfigured the scorer fails
// closed with 501 — feedback is never faked. The draft text is sent to the
// provider only when the applicant explicitly requests scoring in the UI.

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

const CriterionSchema = z
  .object({
    criterion: z.enum(RUBRIC_CRITERIA),
    score: z.number().int().min(1).max(5),
    assessment: z.string().trim().min(1).max(2000),
    strengths: z.array(z.string().trim().min(1).max(500)).max(5),
    improvements: z.array(z.string().trim().min(1).max(500)).max(5),
    suggestions: z.array(z.string().trim().min(1).max(500)).max(5),
  })
  .strict();

export const RubricResultSchema = z
  .object({
    criteria: z.array(CriterionSchema).min(1).max(RUBRIC_CRITERIA.length),
    overallFeedback: z.string().trim().min(1).max(4000),
  })
  .strict();

export type RubricCriterion = z.infer<typeof CriterionSchema>;
export type RubricResult = z.infer<typeof RubricResultSchema>;

export interface ScoredRubric extends RubricResult {
  /** Advisory only — not an admission or scholarship probability. */
  advisory: true;
  model: string;
  generatedAt: Date;
}

export interface AiScorer {
  readonly isConfigured: boolean;
  readonly model: string;
  score(input: { title: string; content: string }): Promise<ScoredRubric>;
}

export function aiNotConfigured(): DomainError {
  return new DomainError(
    "ai_not_configured",
    501,
    "AI rubric scoring is not configured on this deployment. Your draft was not sent anywhere and nothing was scored."
  );
}

export function aiInvalidResponse(): DomainError {
  return new DomainError(
    "ai_invalid_response",
    502,
    "The AI provider returned a response that could not be verified. Your draft is unchanged — please retry."
  );
}

const SYSTEM_PROMPT = [
  "You are an advisory writing coach for a Statement of Purpose (SOP).",
  "Assess only the text provided. Never invent achievements, experiences, or personal details that are not in the text.",
  "If evidence for a criterion is absent from the text, say so in the assessment and score honestly.",
  "Scores are 1 (weak) to 5 (strong) per criterion and are advisory writing feedback only — not admission or scholarship probabilities.",
  "Respond with strict JSON only, matching this shape:",
  '{"criteria":[{"criterion":"motivation_and_programme_fit","score":3,"assessment":"...","strengths":["..."],"improvements":["..."],"suggestions":["..."]}],"overallFeedback":"..."}',
  `Use each of these criterion keys exactly once: ${RUBRIC_CRITERIA.join(", ")}.`,
].join("\n");

export interface OpenAiConfig {
  apiKey: string;
  model: string;
  baseUrl: string;
}

export function openAiConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): OpenAiConfig | null {
  const provider = env.AI_PROVIDER?.trim().toLowerCase();
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (provider !== "openai" || !apiKey) return null;
  return {
    apiKey,
    model: env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    baseUrl: (env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, ""),
  };
}

export class OpenAiRubricScorer implements AiScorer {
  readonly isConfigured = true;
  readonly model: string;

  constructor(
    private readonly config: OpenAiConfig,
    private readonly fetchFn: typeof fetch = fetch
  ) {
    this.model = config.model;
  }

  async score(input: { title: string; content: string }): Promise<ScoredRubric> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.config.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `Draft title: ${input.title}\n\nDraft:\n${input.content}`,
            },
          ],
        }),
      });
    } catch {
      throw new DomainError(
        "ai_unavailable",
        502,
        "The AI provider could not be reached. Your draft is unchanged — please retry."
      );
    }

    if (!response.ok) {
      throw new DomainError(
        "ai_unavailable",
        502,
        "The AI provider returned an error. Your draft is unchanged — please retry."
      );
    }

    const body = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const raw = body?.choices?.[0]?.message?.content;
    if (!raw) throw aiInvalidResponse();

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw aiInvalidResponse();
    }
    const validated = RubricResultSchema.safeParse(parsed);
    if (!validated.success) throw aiInvalidResponse();

    // Every criterion exactly once — reject duplicates or invented criteria.
    const keys = validated.data.criteria.map((c) => c.criterion);
    if (new Set(keys).size !== keys.length) throw aiInvalidResponse();

    return {
      ...validated.data,
      advisory: true,
      model: this.config.model,
      generatedAt: new Date(),
    };
  }
}

export class UnconfiguredAiScorer implements AiScorer {
  readonly isConfigured = false;
  readonly model = "";
  async score(): Promise<ScoredRubric> {
    throw aiNotConfigured();
  }
}

export function createAiScorer(
  env: Record<string, string | undefined> = process.env
): AiScorer {
  const config = openAiConfigFromEnv(env);
  return config ? new OpenAiRubricScorer(config) : new UnconfiguredAiScorer();
}
