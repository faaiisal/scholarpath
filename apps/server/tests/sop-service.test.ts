import { describe, expect, it } from "vitest";

import {
  UnconfiguredAiScorer,
  aiInvalidResponse,
  type AiScorer,
  type ScoredRubric,
} from "../src/domain/ai-scorer.js";
import { createSopService, countWords } from "../src/domain/sop-service.js";
import { MemoryOwnerScopedRepository } from "./support/domain-fakes.js";

class FakeScorer implements AiScorer {
  readonly isConfigured = true;
  readonly model = "fake-model";
  calls = 0;
  constructor(private readonly result: () => Promise<ScoredRubric>) {}
  async score(): Promise<ScoredRubric> {
    this.calls += 1;
    return this.result();
  }
}

function validRubric(): ScoredRubric {
  return {
    advisory: true,
    model: "fake-model",
    generatedAt: new Date(),
    overallFeedback: "Solid draft with clear motivation.",
    criteria: [
      {
        criterion: "motivation_and_programme_fit",
        score: 4,
        assessment: "Clear motivation stated.",
        strengths: ["Specific programme reasons"],
        improvements: ["Tie goals to curriculum"],
        suggestions: ["Name one module you want to take"],
      },
    ],
  };
}

function setup(ai: AiScorer = new FakeScorer(async () => validRubric())) {
  const repo = new MemoryOwnerScopedRepository();
  const service = createSopService(repo as never, ai);
  return { service, repo, ai };
}

describe("word count", () => {
  it("counts words and handles empty content", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   ")).toBe(0);
    expect(countWords("one  two\tthree\nfour")).toBe(4);
  });
});

describe("draft lifecycle", () => {
  it("creates with an initial snapshot and word count", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", {
      title: "Data Science SOP",
      programmeId: "prog_1",
      content: "I want to study data science.",
    });
    expect(sop.wordCount).toBe(6);
    expect(sop.currentVersion).toBe(1);
    expect(sop.versions).toHaveLength(1);
    expect(sop.programmeId).toBe("prog_1");
  });

  it("autosaves content without adding versions, preserving other fields", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Draft", content: "v1" });
    const updated = await service.update("owner-a", sop.id, { content: "v1 edited text" });
    expect(updated.content).toBe("v1 edited text");
    expect(updated.versions).toHaveLength(1);
    expect(updated.title).toBe("Draft");
  });

  it("adds a snapshot only when requested", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Draft", content: "v1" });
    const updated = await service.update("owner-a", sop.id, {
      content: "v2 text",
      snapshot: true,
    });
    expect(updated.versions).toHaveLength(2);
    expect(updated.currentVersion).toBe(2);
  });

  it("restores an earlier version without overwriting history", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Draft", content: "original text" });
    await service.update("owner-a", sop.id, { content: "changed text", snapshot: true });
    const restored = await service.restore("owner-a", sop.id, 1);
    expect(restored.content).toBe("original text");
    expect(restored.versions).toHaveLength(3); // restore appended, history intact
    const fetched = await service.get("owner-a", sop.id);
    expect(fetched.versions).toHaveLength(3);
  });

  it("deletes only the owner's draft and enforces ownership everywhere", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Draft", content: "mine" });
    await expect(service.get("owner-b", sop.id)).rejects.toMatchObject({ status: 404 });
    await expect(service.update("owner-b", sop.id, { content: "hacked" })).rejects.toMatchObject({ status: 404 });
    await expect(service.restore("owner-b", sop.id, 1)).rejects.toMatchObject({ status: 404 });
    await expect(service.remove("owner-b", sop.id)).rejects.toMatchObject({ status: 404 });
    await service.remove("owner-a", sop.id);
    await expect(service.get("owner-a", sop.id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects oversize content", async () => {
    const { service } = setup();
    await expect(
      service.create("owner-a", { title: "Big", content: "x".repeat(50_001) })
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("AI scoring", () => {
  it("fails closed with 501 when unconfigured and does not touch the draft", async () => {
    const { service } = setup(new UnconfiguredAiScorer());
    const sop = await service.create("owner-a", { title: "Draft", content: "text" });
    await expect(service.score("owner-a", sop.id)).rejects.toMatchObject({
      status: 501,
      code: "ai_not_configured",
    });
    expect((await service.get("owner-a", sop.id)).content).toBe("text");
  });

  it("returns a validated advisory rubric from the provider", async () => {
    const fake = new FakeScorer(async () => validRubric());
    const { service } = setup(fake);
    const sop = await service.create("owner-a", { title: "Draft", content: "my draft text" });
    const rubric = await service.score("owner-a", sop.id);
    expect(rubric.advisory).toBe(true);
    expect(rubric.criteria[0]?.score).toBe(4);
    expect(fake.calls).toBe(1);
    expect((await service.get("owner-a", sop.id)).content).toBe("my draft text");
  });

  it("preserves the draft when the provider response is invalid", async () => {
    const fake = new FakeScorer(async () => {
      throw aiInvalidResponse();
    });
    const { service } = setup(fake);
    const sop = await service.create("owner-a", { title: "Draft", content: "precious draft" });
    await expect(service.score("owner-a", sop.id)).rejects.toMatchObject({ status: 502 });
    expect((await service.get("owner-a", sop.id)).content).toBe("precious draft");
  });

  it("rate limits scoring per applicant", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Draft", content: "text" });
    for (let i = 0; i < 5; i++) await service.score("owner-a", sop.id);
    await expect(service.score("owner-a", sop.id)).rejects.toMatchObject({ status: 429 });
    // A different applicant is unaffected.
    const other = await service.create("owner-b", { title: "Other", content: "text" });
    await expect(service.score("owner-b", other.id)).resolves.toBeTruthy();
  });

  it("refuses to score an empty draft", async () => {
    const { service } = setup();
    const sop = await service.create("owner-a", { title: "Empty", content: "   " });
    await expect(service.score("owner-a", sop.id)).rejects.toMatchObject({ status: 400 });
  });
});
