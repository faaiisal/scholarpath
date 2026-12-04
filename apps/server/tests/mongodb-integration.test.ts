import { MongoClient, ObjectId, type Collection, type Document } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testUri = process.env.TEST_MONGODB_URI?.trim();
const testDbName = process.env.TEST_MONGODB_DB?.trim();
const enabled = Boolean(testUri && testDbName);

describe.runIf(enabled)("dedicated MongoDB integration tests", () => {
  let client: MongoClient;
  let dbName: string;
  let collection: Collection<Document>;
  const collectionName = `auth_integration_${process.pid}_${Date.now()}`;

  beforeAll(async () => {
    if (!testUri || !testDbName) throw new Error("Test MongoDB configuration missing.");
    client = new MongoClient(testUri);
    await client.connect();
    dbName = testDbName;
    collection = client.db(dbName).collection(collectionName);
    await collection.createIndex({ email: 1 }, { unique: true });
  });

  afterAll(async () => {
    if (client && collection) await collection.drop().catch(() => undefined);
    await client?.close();
  });

  it("uses ObjectIds and enforces a unique email index", async () => {
    const id = new ObjectId();
    await collection.insertOne({ _id: id, email: "mongo.integration@example.test" });
    const found = await collection.findOne({ _id: id });
    expect(found?._id).toBeInstanceOf(ObjectId);
    await expect(
      collection.insertOne({ email: "mongo.integration@example.test" })
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("rolls back a MongoDB transaction", async () => {
    if (!client) throw new Error("MongoDB client not initialized.");
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        await collection.insertOne(
          { email: "transaction.rollback@example.test" },
          { session }
        );
        throw new Error("forced rollback");
      });
      throw new Error("Transaction unexpectedly committed.");
    } catch (err) {
      expect((err as Error).message).not.toBe("Transaction unexpectedly committed.");
    } finally {
      await session.endSession();
    }
    expect(
      await collection.findOne({ email: "transaction.rollback@example.test" })
    ).toBeNull();
  });
});
