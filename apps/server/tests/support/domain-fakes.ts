import { ObjectId, type ClientSession, type Document } from "mongodb";

import { isObjectIdString } from "../../src/domain/ids.js";
import type {
  ApplicationEventRepository,
  ListResult,
  OwnerScopedRepository,
} from "../../src/domain/repositories.js";
import type { Pagination } from "../../src/domain/schemas.js";
import type {
  ApplicationEventRecord,
  ApplicationEventType,
  OwnedEntity,
} from "../../src/domain/types.js";
import type { TransactionRunner } from "../../src/permissions/assignment.js";

export interface Snapshottable {
  snapshot(): unknown;
  restore(value: unknown): void;
}

function stripReserved(input: Document): Document {
  const {
    ownerId: _ownerId,
    id: _id,
    _id: _mongoId,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    deletedAt: _deletedAt,
    ...safe
  } = input;
  return safe;
}

function matches(row: Record<string, unknown>, filter: Document): boolean {
  return Object.entries(filter).every(([key, value]) => {
    return row[key] === value;
  });
}

export class MemoryOwnerScopedRepository<
  T extends OwnedEntity,
  C extends Document,
  U extends Document,
> implements OwnerScopedRepository<T, C, U>, Snapshottable
{
  readonly rows = new Map<string, T>();

  async findById(ownerId: string, id: string): Promise<T | null> {
    if (!isObjectIdString(id)) return null;
    const row = this.rows.get(id);
    return row?.ownerId === ownerId && row.deletedAt === null ? row : null;
  }

  async findOne(ownerId: string, filter: Document): Promise<T | null> {
    return (
      [...this.rows.values()].find(
        (row) =>
          row.ownerId === ownerId &&
          matches(row as unknown as Record<string, unknown>, filter)
      ) ?? null
    );
  }

  async list(
    ownerId: string,
    pagination: Pagination,
    sort?: Document
  ): Promise<ListResult<T>> {
    return this.listWhere(ownerId, { deletedAt: null }, pagination, sort);
  }

  async listWhere(
    ownerId: string,
    filter: Document,
    pagination: Pagination,
    _sort?: Document
  ): Promise<ListResult<T>> {
    const all = [...this.rows.values()].filter(
      (row) =>
        row.ownerId === ownerId &&
        matches(row as unknown as Record<string, unknown>, filter)
    );
    const start = (pagination.page - 1) * pagination.limit;
    return {
      items: all.slice(start, start + pagination.limit),
      total: all.length,
    };
  }

  async create(ownerId: string, input: C): Promise<T> {
    const now = new Date();
    const row = {
      ...stripReserved(input),
      id: new ObjectId().toHexString(),
      ownerId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as unknown as T;
    this.rows.set(row.id, row);
    return row;
  }

  async updateById(ownerId: string, id: string, input: U): Promise<T | null> {
    const existing = await this.findById(ownerId, id);
    if (!existing || existing.deletedAt !== null) return null;
    const updated = {
      ...existing,
      ...stripReserved(input),
      updatedAt: new Date(),
    } as T;
    this.rows.set(id, updated);
    return updated;
  }

  async softDeleteById(ownerId: string, id: string): Promise<boolean> {
    const existing = await this.findById(ownerId, id);
    if (!existing || existing.deletedAt !== null) return false;
    this.rows.set(id, {
      ...existing,
      deletedAt: new Date(),
      updatedAt: new Date(),
    });
    return true;
  }

  snapshot(): T[] {
    return structuredClone([...this.rows.values()]);
  }

  restore(snapshot: T[]): void {
    this.rows.clear();
    for (const row of snapshot) this.rows.set(row.id, structuredClone(row));
  }
}

export class MemoryApplicationEventRepository
  implements ApplicationEventRepository, Snapshottable
{
  readonly rows: ApplicationEventRecord[] = [];

  async append(
    input: Omit<ApplicationEventRecord, "id" | "createdAt"> & {
      createdAt?: Date;
    }
  ): Promise<ApplicationEventRecord> {
    const event: ApplicationEventRecord = {
      id: new ObjectId().toHexString(),
      ownerId: input.ownerId,
      applicationId: input.applicationId,
      type: input.type,
      actor: input.actor,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      note: input.note,
      createdAt: input.createdAt ?? new Date(),
    };
    this.rows.push(event);
    return event;
  }

  async listByApplication(
    ownerId: string,
    applicationId: string,
    pagination: Pagination
  ): Promise<ListResult<ApplicationEventRecord>> {
    const all = this.rows.filter(
      (event) => event.ownerId === ownerId && event.applicationId === applicationId
    );
    const start = (pagination.page - 1) * pagination.limit;
    return {
      items: all.slice(start, start + pagination.limit),
      total: all.length,
    };
  }

  snapshot(): ApplicationEventRecord[] {
    return structuredClone(this.rows);
  }

  restore(snapshot: ApplicationEventRecord[]): void {
    this.rows.length = 0;
    this.rows.push(...structuredClone(snapshot));
  }
}

export class MemoryTransactionRunner implements TransactionRunner {
  mode: "ok" | "fail-before" | "fail-commit" = "ok";

  constructor(private readonly stores: Snapshottable[]) {}

  async run<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
    if (this.mode === "fail-before") throw new Error("transactions unavailable");
    const snapshots = this.stores.map((store) => store.snapshot());
    try {
      const result = await fn({} as ClientSession);
      if (this.mode === "fail-commit") throw new Error("commit failed");
      return result;
    } catch (err) {
      this.stores.forEach((store, index) => store.restore(snapshots[index]));
      throw err;
    }
  }
}

export function memoryRepositories() {
  return {
    profile: new MemoryOwnerScopedRepository(),
    education: new MemoryOwnerScopedRepository(),
    course: new MemoryOwnerScopedRepository(),
    language: new MemoryOwnerScopedRepository(),
    experience: new MemoryOwnerScopedRepository(),
    achievement: new MemoryOwnerScopedRepository(),
    reference: new MemoryOwnerScopedRepository(),
    shortlist: new MemoryOwnerScopedRepository(),
    application: new MemoryOwnerScopedRepository(),
    document: new MemoryOwnerScopedRepository(),
    sopDraft: new MemoryOwnerScopedRepository(),
    applicationEvent: new MemoryApplicationEventRepository(),
  };
}

export type FakeEventType = ApplicationEventType;
