import type { Document } from "mongodb";

import {
  aiNotConfigured,
  type AiScorer,
  type ScoredRubric,
} from "./ai-scorer.js";
import { DomainError, invalidRequest, notFound } from "./errors.js";
import type { ListResult, OwnerScopedRepository } from "./repositories.js";
import type { Pagination } from "./schemas.js";
import type { SopDraft, SopVersion } from "./types.js";

// Owner-scoped SOP draft service: autosave updates the working draft,
// explicit snapshots preserve history, and restore never overwrites history
// (it appends the restored content as a new version).

export const MAX_SOP_CONTENT_CHARS = 50_000;
export const MAX_SCORE_REQUESTS_PER_MINUTE = 5;

export function countWords(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export interface SopDtoVersion {
  version: number;
  wordCount: number;
  createdAt: Date;
}

export interface SopDto {
  id: string;
  ownerId: string;
  title: string;
  programmeId?: string;
  content: string;
  wordCount: number;
  currentVersion: number;
  versions: SopDtoVersion[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SopService {
  list(ownerId: string, pagination: Pagination): Promise<ListResult<SopDto>>;
  get(ownerId: string, id: string): Promise<SopDto>;
  create(ownerId: string, input: { title: string; programmeId?: string; content: string }): Promise<SopDto>;
  update(
    ownerId: string,
    id: string,
    input: { title?: string; programmeId?: string; content?: string; snapshot?: boolean }
  ): Promise<SopDto>;
  restore(ownerId: string, id: string, version: number): Promise<SopDto>;
  remove(ownerId: string, id: string): Promise<void>;
  score(ownerId: string, id: string): Promise<ScoredRubric>;
}

type SopRepo = OwnerScopedRepository<SopDraft, Document, Document>;

function toSopDto(doc: SopDraft): SopDto {
  const versions: SopDtoVersion[] = [...(doc.versions ?? [])]
    .sort((a, b) => a.version - b.version)
    .map((version) => ({
      version: version.version,
      wordCount: version.wordCount,
      createdAt: version.createdAt,
    }));
  return {
    id: doc.id,
    ownerId: doc.ownerId,
    title: doc.title,
    ...(doc.programmeId ? { programmeId: doc.programmeId } : {}),
    content: doc.content ?? "",
    wordCount: countWords(doc.content ?? ""),
    currentVersion: versions.length ? versions[versions.length - 1]!.version : 0,
    versions,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function assertContentLength(content: string): void {
  if (content.length > MAX_SOP_CONTENT_CHARS) {
    throw invalidRequest(`Draft exceeds the ${MAX_SOP_CONTENT_CHARS} character limit.`);
  }
}

export function createSopService(repo: SopRepo, aiScorer: AiScorer): SopService {
  const scoreAttempts = new Map<string, number[]>();

  function checkRateLimit(ownerId: string): void {
    const now = Date.now();
    const windowStart = now - 60_000;
    const recent = (scoreAttempts.get(ownerId) ?? []).filter((t) => t > windowStart);
    if (recent.length >= MAX_SCORE_REQUESTS_PER_MINUTE) {
      scoreAttempts.set(ownerId, recent);
      throw new DomainError(
        "rate_limited",
        429,
        "Too many scoring requests. Please wait a minute and try again."
      );
    }
    recent.push(now);
    scoreAttempts.set(ownerId, recent);
  }

  async function requireDraft(ownerId: string, id: string): Promise<SopDraft> {
    const doc = await repo.findById(ownerId, id);
    if (!doc || doc.deletedAt) throw notFound();
    return doc;
  }

  function nextVersion(doc: SopDraft, content: string): SopVersion {
    const version = (doc.versions ?? []).reduce((max, v) => Math.max(max, v.version), 0) + 1;
    return { version, content, wordCount: countWords(content), createdAt: new Date() };
  }

  return {
    async list(ownerId, pagination) {
      const result = await repo.listWhere(ownerId, { deletedAt: null }, pagination);
      return { items: result.items.map(toSopDto), total: result.total };
    },

    async get(ownerId, id) {
      return toSopDto(await requireDraft(ownerId, id));
    },

    async create(ownerId, input) {
      assertContentLength(input.content);
      const content = input.content ?? "";
      const doc = await repo.create(ownerId, {
        title: input.title.trim(),
        ...(input.programmeId ? { programmeId: input.programmeId } : {}),
        content,
        versions: [
          { version: 1, content, wordCount: countWords(content), createdAt: new Date() },
        ],
      });
      return toSopDto(doc);
    },

    async update(ownerId, id, input) {
      const doc = await requireDraft(ownerId, id);
      if (input.content !== undefined) assertContentLength(input.content);
      const content = input.content ?? doc.content ?? "";

      const patch: Record<string, unknown> = { content };
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.programmeId !== undefined) {
        patch.programmeId = input.programmeId || undefined;
      }
      if (input.snapshot) {
        patch.versions = [...(doc.versions ?? []), nextVersion(doc, content)] as unknown as Document;
      }

      const updated = await repo.updateById(ownerId, id, patch as Document);
      if (!updated) throw notFound();
      return toSopDto(updated);
    },

    async restore(ownerId, id, version) {
      const doc = await requireDraft(ownerId, id);
      const target = (doc.versions ?? []).find((v) => v.version === version);
      if (!target) throw notFound();
      const restored = nextVersion(doc, target.content);
      const updated = await repo.updateById(ownerId, id, {
        content: target.content,
        versions: [...(doc.versions ?? []), restored] as unknown as Document,
      });
      if (!updated) throw notFound();
      return toSopDto(updated);
    },

    async remove(ownerId, id) {
      await requireDraft(ownerId, id);
      const deleted = await repo.softDeleteById(ownerId, id);
      if (!deleted) throw notFound();
    },

    async score(ownerId, id) {
      const doc = await requireDraft(ownerId, id);
      if (!aiScorer.isConfigured) throw aiNotConfigured();
      const content = (doc.content ?? "").trim();
      if (!content) throw invalidRequest("Write some draft content before scoring.");
      assertContentLength(content);
      checkRateLimit(ownerId);
      // Scoring never writes to the draft — failures leave it untouched.
      return aiScorer.score({ title: doc.title, content: doc.content ?? "" });
    },
  };
}
