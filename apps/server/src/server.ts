import { config as loadDotenv } from "dotenv";
import { fileURLToPath } from "node:url";
import type { Server } from "node:http";
import { ObjectId } from "mongodb";
import mongoose from "mongoose";
import { loadEnv } from "./config/env.js";
import { createLogger } from "./utils/logger.js";
import {
  createResendEmailSender,
  passwordResetEmail,
  verificationEmail,
} from "./email/sender.js";
import { createApp } from "./app.js";
import { connectMongo, disconnectMongo } from "./database/mongo.js";
import { createAuth } from "./auth/auth.js";
import {
  createApplicantRepositories,
  ensureApplicantIndexes,
} from "./domain/mongo.js";
import { createApplicantServices } from "./domain/services.js";
import { createDocumentStorage } from "./domain/document-storage.js";
import { createAiScorer } from "./domain/ai-scorer.js";
import { createPermissionService } from "./permissions/service.js";
import {
  createAuthAccountLookup,
  createMongoTransactionalAccountLookup,
  ensurePermissionIndexes,
  MongoAssignmentRepository,
  MongoAuditLogRepository,
  MongoTransactionRunner,
  USER_COLLECTION,
} from "./permissions/mongo.js";

// Load apps/server/.env relative to this file, not the working directory.
// Turborepo and npm can start the process from different folders.
// This file lives in src/, so ../.env is apps/server/.env.
loadDotenv({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

async function main() {
  let env;
  try {
    env = loadEnv();
  } catch (err) {
    fail(err instanceof Error ? err.message : "Invalid environment configuration.");
    return;
  }

  const logger = createLogger(env.LOG_LEVEL);
  const emailConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
  if (env.NODE_ENV === "production" && !emailConfigured) {
    fail(
      "Email delivery is required in production. Set RESEND_API_KEY and EMAIL_FROM."
    );
    return;
  }
  if (!emailConfigured) {
    logger.warn("email_delivery_not_configured", {
      detail: "Verification and password reset emails will not be sent.",
    });
  }

  try {
    // Fail fast: the API does not start without a database connection.
    await connectMongo({ uri: env.MONGODB_URI, dbName: env.MONGODB_DB }, logger);
  } catch (err) {
    fail(
      `Server cannot start: MongoDB connection failed. ${
        err instanceof Error ? err.message : ""
      }`.trim()
    );
    return;
  }

  // Database is connected above, so mongoose.connection.db is ready here.
  const db = mongoose.connection.db!;

  // Idempotent index creation only. No backfill, migration, or data rewrite.
  await ensurePermissionIndexes(db, logger);
  await ensureApplicantIndexes(db, logger);

  const sender = emailConfigured
    ? createResendEmailSender({
        apiKey: env.RESEND_API_KEY!,
        from: env.EMAIL_FROM!,
        logger,
      })
    : null;
  const auth = createAuth({
    db,
    env,
    ...(sender
      ? {
          sendVerificationEmail: async ({ user, url }) =>
            verificationEmail(sender, { email: user.email, name: user.name, url }),
          sendResetPassword: async ({ user, url }) =>
            passwordResetEmail(sender, { email: user.email, name: user.name, url }),
        }
      : {}),
  });
  const transactions = new MongoTransactionRunner(db);
  const audit = new MongoAuditLogRepository(db);
  const permissionService = createPermissionService({
    assignments: new MongoAssignmentRepository(db),
    audit: new MongoAuditLogRepository(db),
    transactions,
    accounts: createAuthAccountLookup(auth),
    transactionalAccounts: createMongoTransactionalAccountLookup(db),
    updateUserRole: async (userId, role, session) => {
      const result = await db.collection(USER_COLLECTION).updateOne(
        { _id: new ObjectId(userId) },
        { $set: { role, updatedAt: new Date() } },
        { session }
      );
      if (result.modifiedCount !== 1) {
        throw new Error("Failed to update user role.");
      }
    },
    logger,
  });
  const applicantServices = createApplicantServices({
    repos: createApplicantRepositories(db),
    transactions,
    audit,
    permissionService,
    documentStorage: createDocumentStorage(env as unknown as Record<string, string | undefined>),
    aiScorer: createAiScorer(env as unknown as Record<string, string | undefined>),
  });
  const app = createApp({ env, logger, auth, permissionService, applicantServices });
  const server: Server = app.listen(env.PORT, () => {
    logger.info("server_started", { port: env.PORT, env: env.NODE_ENV });
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      fail(`Server cannot start: port ${env.PORT} is already in use. Stop the other process or change PORT in apps/server/.env.`);
    }
    fail(`Server cannot start: ${err.message}`);
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("server_stopping", { signal });
    // Stop accepting requests, then close the database, then exit.
    server.close(() => {
      disconnectMongo(logger)
        .catch((err: unknown) =>
          logger.error("mongo_disconnect_failed", { error: err instanceof Error ? err.name : "unknown" })
        )
        .finally(() => process.exit(0));
    });
    // Force exit if in-flight requests never finish.
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

void main();
