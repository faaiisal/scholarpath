import { config as loadDotenv } from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

import { connectMongo, disconnectMongo } from "../database/mongo.js";
import { loadEnv } from "../config/env.js";
import {
  createSuperAdminBootstrapService,
  BootstrapError,
} from "../permissions/bootstrap.js";
import {
  MongoAuditLogRepository,
  MongoTransactionRunner,
} from "../permissions/mongo.js";
import { createLogger } from "../utils/logger.js";

loadDotenv({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

interface Args {
  email?: string;
  confirm: boolean;
  dryRun: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { confirm: false, dryRun: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--email" && argv[index + 1]) {
      args.email = argv[++index];
    } else if (value === "--confirm") {
      args.confirm = true;
    } else if (value === "--dry-run") {
      args.dryRun = true;
    }
  }
  return args;
}

function usage(): void {
  process.stderr.write(
    [
      "Usage:",
      "  npx tsx src/cli/promote-super-admin.ts --email <address> [--dry-run] [--confirm]",
      "",
      "A dry run is the default. --confirm performs the one-time promotion.",
      "The target must already exist, have a verified email, and be active.",
    ].join("\n") + "\n"
  );
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.email) {
    usage();
    process.exitCode = 1;
    return;
  }

  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  await connectMongo(
    { uri: env.MONGODB_URI, dbName: env.MONGODB_DB },
    logger
  );

  try {
    const db = mongoose.connection.db;
    if (!db) throw new BootstrapError("Database connection is not ready.");

    const service = createSuperAdminBootstrapService({
      db,
      audit: new MongoAuditLogRepository(db),
      transactions: new MongoTransactionRunner(db),
      logger,
    });

    const preview = await service.preview(args.email);
    process.stdout.write(
      [
        `Target: ${args.email}`,
        `Found: ${preview.found ? "yes" : "no"}`,
        `Current role: ${preview.currentRole ?? "n/a"}`,
        `Email verified: ${preview.emailVerified === true ? "yes" : "no"}`,
        `Account status: ${preview.accountStatus ?? "n/a"}`,
        `Super Admin exists: ${preview.superAdminExists ? "yes" : "no"}`,
        `Bootstrap lock present: ${preview.lockExists ? "yes" : "no"}`,
        `Eligible: ${preview.eligible ? "yes" : `no (${preview.reason ?? "unknown"})`}`,
      ].join("\n") + "\n"
    );

    if (!preview.eligible) {
      process.exitCode = 1;
      return;
    }
    if (args.dryRun || !args.confirm) {
      process.stdout.write(
        args.dryRun
          ? "Dry run complete. No changes were made.\n"
          : "Preview only. Re-run with --confirm to perform the promotion.\n"
      );
      return;
    }

    const result = await service.promote(args.email);
    process.stdout.write(
      `Promoted account ${result.userId} from ${result.previousRole} to super_admin.\n`
    );
  } finally {
    await disconnectMongo(logger);
  }
}

main().catch((err: unknown) => {
  process.stderr.write(
    `${err instanceof BootstrapError ? err.message : "Super Admin bootstrap failed safely."}\n`
  );
  process.exitCode = 1;
});
