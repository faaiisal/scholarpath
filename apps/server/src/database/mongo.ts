import mongoose from "mongoose";
import type { Logger } from "../utils/logger.js";

// Owns the MongoDB connection lifecycle only. No schemas or collections live here.
// Logs never include the connection string or credentials.

export interface MongoConfig {
  uri: string;
  dbName: string;
}

export class DatabaseConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConnectionError";
  }
}

// Strip credentials and query string before any message can reach a log.
export function redactUri(uri: string): string {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/)[^@/]*@/, "$1***@").replace(/\?.*$/, "");
}

export async function connectMongo(cfg: MongoConfig, logger: Logger): Promise<typeof mongoose> {
  try {
    await mongoose.connect(cfg.uri, {
      dbName: cfg.dbName,
      serverSelectionTimeoutMS: 10_000,
    });
    logger.info("mongo_connected", { db: cfg.dbName });
    return mongoose;
  } catch (err) {
    const reason = err instanceof Error ? err.name : "UnknownError";
    logger.error("mongo_connection_failed", { db: cfg.dbName, reason, target: redactUri(cfg.uri) });
    throw new DatabaseConnectionError(
      `Could not connect to MongoDB database "${cfg.dbName}" (${reason}). Check MONGODB_URI and network access.`
    );
  }
}

export async function disconnectMongo(logger: Logger): Promise<void> {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
  logger.info("mongo_disconnected");
}
