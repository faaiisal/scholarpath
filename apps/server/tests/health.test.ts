import { describe, it, expect } from "vitest";
import type { Db } from "mongodb";
import { createApp } from "../src/app.js";
import { createAuth } from "../src/auth/auth.js";
import { createLogger } from "../src/utils/logger.js";
import type { Env } from "../src/config/env.js";
import { loadEnv } from "../src/config/env.js";

// Better Auth's MongoDB adapter creates its field indexes eagerly at
// construction time: for every unique/indexed field it runs
// `db.collection(model).createIndex(...)` inside a floating promise. With a
// bare `{}` stub that call throws, and because it is not awaited it surfaces as
// an unhandled rejection. These tests exercise HTTP routing only and must never
// touch MongoDB Atlas, so they pass a stub that implements just enough of the
// driver for construction: `collection(name)` returns a collection whose
// `createIndex` resolves. No socket is ever opened.
//
// Data methods (find/insert/update/delete) are deliberately NOT implemented, so
// if a future test accidentally tries to read or write, it fails loudly with
// "is not a function" instead of silently passing against fake data.
function stubCollection() {
  return {
    createIndex: async () => "stub-index",
    // Touched only if createIndex rejects; kept so the adapter's error path can
    // resolve instead of throwing again. Returns no indexes.
    listIndexes: () => ({ toArray: async () => [] as unknown[] }),
  };
}

function stubDb(): Db {
  const collections = new Map<string, ReturnType<typeof stubCollection>>();
  return {
    collection(name: string) {
      let collection = collections.get(name);
      if (!collection) {
        collection = stubCollection();
        collections.set(name, collection);
      }
      return collection;
    },
  } as unknown as Db;
}

const testDb = stubDb();

function testEnv(overrides: Record<string, string> = {}): Env {
  return loadEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    BETTER_AUTH_SECRET: "test-secret-value-that-is-at-least-32-chars-long",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    ...overrides,
  });
}

// Binds the real app to an ephemeral port for this test only, then closes it.
async function withApp<T>(run: (baseUrl: string) => Promise<T>): Promise<T> {
  const env = testEnv();
  const logger = createLogger("error");
  const auth = createAuth({ db: testDb, env });
  const app = createApp({ env, logger, auth });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no port");
  try {
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

describe("GET /api/health", () => {
  it("returns HTTP 200 with the expected JSON body", async () => {
    await withApp(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      const body = await res.json();
      expect(body).toEqual({
        success: true,
        message: "ScholarPath API is running",
      });
    });
  });

  it("does not require authentication headers or cookies", async () => {
    await withApp(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, { headers: {} });
      expect(res.status).toBe(200);
    });
  });
});

describe("unknown routes", () => {
  it("return a JSON 404 through the centralized handler", async () => {
    await withApp(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/does-not-exist`);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ success: false, message: "Not found" });
    });
  });
});
