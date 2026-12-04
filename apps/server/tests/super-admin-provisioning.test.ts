import { MongoServerError, ObjectId, type ClientSession, type Db, type Document } from "mongodb";
import { beforeEach, describe, expect, it } from "vitest";

import { createSuperAdminBootstrapService, BootstrapError } from "../src/permissions/bootstrap.js";
import type { AuditLogRepository, TransactionRunner } from "../src/permissions/assignment.js";
import { createLogger } from "../src/utils/logger.js";

interface UserRow extends Document {
  _id: ObjectId;
  email: string;
  name: string;
  emailVerified: boolean;
  role: string;
  accountStatus: string;
}

function user(overrides: Partial<UserRow> = {}): UserRow {
  return {
    _id: new ObjectId(),
    email: "operator@example.test",
    name: "Operator",
    emailVerified: true,
    role: "applicant",
    accountStatus: "active",
    ...overrides,
  };
}

class FakeDb {
  readonly users = new Map<string, UserRow>();
  readonly locks = new Map<string, Document>();

  add(row: UserRow): void {
    this.users.set(row._id.toHexString(), row);
  }

  collection(name: string) {
    if (name === "user") return this.userCollection();
    if (name === "superAdminBootstrapLock") return this.lockCollection();
    throw new Error(`unexpected collection ${name}`);
  }

  private userCollection() {
    return {
      findOne: async (filter: Document) => {
        const rows = [...this.users.values()];
        if (typeof filter.email === "string") {
          return rows.find((row) => row.email === filter.email) ?? null;
        }
        if (filter._id instanceof ObjectId) {
          return this.users.get(filter._id.toHexString()) ?? null;
        }
        return null;
      },
      countDocuments: async (filter: Document) =>
        [...this.users.values()].filter((row) =>
          Object.entries(filter).every(([key, value]) => row[key] === value)
        ).length,
      updateOne: async (filter: Document, update: Document) => {
        const id = filter._id instanceof ObjectId ? filter._id.toHexString() : "";
        const row = this.users.get(id);
        if (!row || filter.role?.$ne === row.role) {
          return { modifiedCount: 0 };
        }
        this.users.set(id, { ...row, ...update.$set });
        return { modifiedCount: 1 };
      },
    };
  }

  private lockCollection() {
    return {
      findOne: async (filter: Document) => this.locks.get(String(filter._id)) ?? null,
      insertOne: async (doc: Document) => {
        const id = String(doc._id);
        if (this.locks.has(id)) {
          throw new MongoServerError({ code: 11000, errmsg: "duplicate key" });
        }
        this.locks.set(id, doc);
        return { insertedId: doc._id };
      },
    };
  }

  asDb(): Db {
    return this as unknown as Db;
  }

  snapshot() {
    return {
      users: structuredClone([...this.users.entries()]),
      locks: structuredClone([...this.locks.entries()]),
    };
  }

  restore(snapshot: ReturnType<FakeDb["snapshot"]>): void {
    this.users.clear();
    this.locks.clear();
    for (const [id, row] of snapshot.users) this.users.set(id, row);
    for (const [id, doc] of snapshot.locks) this.locks.set(id, doc);
  }
}

class FakeAudit implements AuditLogRepository {
  readonly entries: Document[] = [];
  failNextAppend = false;

  async append(entry: Document): Promise<void> {
    if (this.failNextAppend) throw new Error("audit unavailable");
    this.entries.push(entry);
  }

  snapshot(): Document[] {
    return structuredClone(this.entries);
  }

  restore(snapshot: Document[]): void {
    this.entries.length = 0;
    this.entries.push(...snapshot);
  }
}

class FakeTransactions implements TransactionRunner {
  mode: "ok" | "fail" = "ok";

  constructor(
    private readonly db: FakeDb,
    private readonly audit: FakeAudit
  ) {}

  async run<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
    if (this.mode === "fail") throw new Error("transactions unavailable");
    const dbSnapshot = this.db.snapshot();
    const auditSnapshot = this.audit.snapshot();
    try {
      return await fn({} as ClientSession);
    } catch (err) {
      this.db.restore(dbSnapshot);
      this.audit.restore(auditSnapshot);
      throw err;
    }
  }
}

function setup() {
  const db = new FakeDb();
  const audit = new FakeAudit();
  const transactions = new FakeTransactions(db, audit);
  const service = createSuperAdminBootstrapService({
    db: db.asDb(),
    audit,
    transactions,
    logger: createLogger("error"),
  });
  return { db, audit, transactions, service };
}

async function expectBootstrapError(promise: Promise<unknown>, message: RegExp) {
  try {
    await promise;
    throw new Error("Expected BootstrapError");
  } catch (err) {
    expect(err).toBeInstanceOf(BootstrapError);
    expect((err as Error).message).toMatch(message);
  }
}

describe("Super Admin bootstrap", () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
    ctx.db.add(user({ email: "operator@example.test" }));
  });

  it("previews an eligible verified active account without changing it", async () => {
    const preview = await ctx.service.preview(" Operator@Example.Test ");
    expect(preview).toMatchObject({
      found: true,
      eligible: true,
      currentRole: "applicant",
      superAdminExists: false,
    });
    expect(ctx.db.locks.size).toBe(0);
  });

  it("rejects unverified or non-active accounts", async () => {
    ctx.db.users.clear();
    ctx.db.add(user({ emailVerified: false }));
    expect((await ctx.service.preview("operator@example.test")).eligible).toBe(false);

    ctx.db.users.clear();
    ctx.db.add(user({ accountStatus: "suspended" }));
    expect((await ctx.service.preview("operator@example.test")).eligible).toBe(false);
  });

  it("rejects promotion when a Super Admin already exists", async () => {
    ctx.db.users.set("existing@example.test", user({ role: "super_admin" }));
    await expectBootstrapError(
      ctx.service.promote("operator@example.test"),
      /already exists/i
    );
  });

  it("promotes the account and writes one audit record atomically", async () => {
    const result = await ctx.service.promote("operator@example.test");
    expect(result.previousRole).toBe("applicant");
    expect([...ctx.db.users.values()][0]?.role).toBe("super_admin");
    expect(ctx.audit.entries).toHaveLength(1);
    expect(ctx.audit.entries[0]).toMatchObject({
      action: "super_admin.bootstrap",
      targetType: "user",
      targetId: result.userId,
      outcome: "success",
    });
  });

  it("prevents concurrent bootstrap with the singleton lock", async () => {
    await ctx.service.promote("operator@example.test");
    await expectBootstrapError(
      ctx.service.promote("operator@example.test"),
      /locked|already exists/i
    );
  });

  it("fails safely and leaves no change when the audit write fails", async () => {
    ctx.audit.failNextAppend = true;
    await expectBootstrapError(
      ctx.service.promote("operator@example.test"),
      /failed safely/i
    );
    expect([...ctx.db.users.values()][0]?.role).toBe("applicant");
    expect(ctx.audit.entries).toHaveLength(0);
    expect(ctx.db.locks.size).toBe(0);
  });

  it("fails safely when transactions are unavailable", async () => {
    ctx.transactions.mode = "fail";
    await expectBootstrapError(
      ctx.service.promote("operator@example.test"),
      /failed safely/i
    );
    expect([...ctx.db.users.values()][0]?.role).toBe("applicant");
  });
});
