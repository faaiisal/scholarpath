import { ObjectId, type Db, type Document } from "mongodb";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectMongo, disconnectMongo } from "../src/database/mongo.js";
import { loadEnv, type Env } from "../src/config/env.js";
import { createLogger } from "../src/utils/logger.js";

// Gated integration tests against a dedicated non-production MongoDB database.
// These tests only run when TEST_MONGODB_URI is explicitly configured. They
// never fall back to MONGODB_URI and never touch production data.
function testEnv(): Env {
  return loadEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    BETTER_AUTH_SECRET: "test-secret-value-that-is-at-least-32-chars-long",
    MONGODB_URI: process.env.TEST_MONGODB_URI ?? "",
    MONGODB_DB: process.env.TEST_MONGODB_DB ?? "scholarpath_test",
  });
}

const isConfigured = () => Boolean(process.env.TEST_MONGODB_URI);

describe.skipIf(!isConfigured())("MongoDB integration (gated)", () => {
  let env: Env;
  let db: Db;

  beforeAll(async () => {
    env = testEnv();
    const logger = createLogger("error");
    const mongoose = await connectMongo(
      { uri: env.MONGODB_URI, dbName: env.MONGODB_DB },
      logger
    );
    db = mongoose.connection.db!;
  });

  afterAll(async () => {
    await disconnectMongo(createLogger("error"));
  });

  afterEach(async () => {
    // Only clean up collections we created, never arbitrary databases.
    const collections = [
      "adminPermissionAssignment",
      "auditLog",
      "applicantProfile",
      "educationRecord",
      "educationCourse",
      "languageRecord",
      "experienceRecord",
      "achievementRecord",
      "reference",
      "shortlistItem",
      "application",
      "applicationEvent",
    ];
    for (const name of collections) {
      try {
        await db.collection(name).deleteMany({});
      } catch {
        // Collection may not exist yet.
      }
    }
  });

  it("ObjectId conversion accepts valid 24-char hex ids", () => {
    const id = new ObjectId();
    expect(ObjectId.isValid(id.toHexString())).toBe(true);
    expect(ObjectId.isValid("not-an-id")).toBe(false);
  });

  it("unique index prevents duplicate active shortlist targets", async () => {
    const shortlist = db.collection("shortlistItem");
    await shortlist.createIndex(
      { ownerId: 1, targetType: 1, targetId: 1 },
      {
        unique: true,
        partialFilterExpression: { deletedAt: null },
        name: "integration_uniq_shortlist",
      }
    );

    const ownerId = "owner_1";
    await shortlist.insertOne({
      ownerId,
      targetType: "scheme",
      targetId: "scheme_1",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    });

    // Duplicate active target should fail with E11000.
    let duplicateError: Error | null = null;
    try {
      await shortlist.insertOne({
        ownerId,
        targetType: "scheme",
        targetId: "scheme_1",
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      });
    } catch (err) {
      duplicateError = err as Error;
    }
    expect(duplicateError).not.toBeNull();
    expect((duplicateError as { code?: number }).code).toBe(11000);

    // Soft-deleting the first record allows re-creation.
    await shortlist.updateOne(
      { ownerId, targetType: "scheme", targetId: "scheme_1" },
      { $set: { deletedAt: new Date(), updatedAt: new Date() } }
    );
    await shortlist.insertOne({
      ownerId,
      targetType: "scheme",
      targetId: "scheme_1",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    });
  });

  it("owner-scoped queries exclude other owners", async () => {
    const profile = db.collection("applicantProfile");
    await profile.createIndex({ ownerId: 1 }, { unique: true, name: "integration_uniq_profile" });

    await profile.insertOne({
      ownerId: "owner_a",
      profileStatus: "completed",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    });

    const own = await profile.findOne({ ownerId: "owner_a", deletedAt: null });
    expect(own).not.toBeNull();

    const other = await profile.findOne({ ownerId: "owner_b", deletedAt: null });
    expect(other).toBeNull();
  });

  it("transaction rollback leaves no partial changes", async () => {
    const session = db.client.startSession();
    let errorThrown = false;

    try {
      await session.withTransaction(async () => {
        await db.collection("auditLog").insertOne({
          actorId: "actor_1",
          actorRole: "super_admin",
          actorPermissions: [],
          action: "super_admin.bootstrap",
          targetType: "user",
          targetId: "user_1",
          outcome: "success",
          createdAt: new Date(),
        });
        throw new Error("simulated failure");
      });
    } catch {
      errorThrown = true;
    }

    expect(errorThrown).toBe(true);
    const count = await db.collection("auditLog").countDocuments({});
    expect(count).toBe(0);
    await session.endSession();
  });

  it("super admin bootstrap lock prevents concurrent promotion", async () => {
    const locks = db.collection("superAdminBootstrapLock");
    await locks.createIndex({ _id: 1 }, { name: "integration_lock" });

    await locks.insertOne({ _id: "singleton" as unknown as ObjectId, createdAt: new Date(), actor: "cli" });
    let duplicateError: Error | null = null;
    try {
      await locks.insertOne({ _id: "singleton" as unknown as ObjectId, createdAt: new Date(), actor: "cli" });
    } catch (err) {
      duplicateError = err as Error;
    }
    expect(duplicateError).not.toBeNull();
    expect((duplicateError as { code?: number }).code).toBe(11000);
  });
});

// Document ID conversion test (no DB required, tests utility logic).
describe("domain ID utilities", () => {
  it("validates ObjectId string format", () => {
    expect(ObjectId.isValid(new ObjectId().toHexString())).toBe(true);
    expect(ObjectId.isValid("000000000000000000000000")).toBe(true);
    expect(ObjectId.isValid("not-an-id")).toBe(false);
    expect(ObjectId.isValid("")).toBe(false);
  });
});
