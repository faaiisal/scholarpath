import { z } from "zod";

// Backend-only environment. Never import this from apps/web.
// Values are validated here. Error messages name the variable, never its value.

const optionalUrl = z
  .string()
  .trim()
  .url()
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

  // Browser origin allowed to call the API. Single origin, no wildcard.
  FRONTEND_URL: z.string().trim().url().default("http://localhost:3000"),
  // Optional comma-separated override. When set, it replaces FRONTEND_URL for CORS.
  CORS_ORIGINS: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",").map((o) => o.trim()).filter(Boolean) : undefined)),

  // MongoDB Atlas. Required at startup. Secret: never log the URI.
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, "is empty. Set it in apps/server/.env (see apps/server/.env.example)")
    .refine((v) => /^mongodb(\+srv)?:\/\//.test(v), "must start with mongodb:// or mongodb+srv://"),
  MONGODB_DB: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,63}$/, "must be 1 to 63 letters, digits, '_' or '-'")
    .default("scholarpath"),

  // Reserved for the auth phase. Optional now so the server starts without them.
  BETTER_AUTH_SECRET: z.string().optional(),
  BETTER_AUTH_URL: optionalUrl,
});

export type Env = z.infer<typeof EnvSchema> & {
  // Resolved origin list used by CORS.
  corsOrigins: string[];
};

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    // Names only. Values are never echoed, because MONGODB_URI is a credential.
    const problems = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "env"} ${i.message}`)
      .join("\n");
    throw new EnvConfigError(problems);
  }
  const data = parsed.data;
  return {
    ...data,
    corsOrigins: data.CORS_ORIGINS ?? [data.FRONTEND_URL],
  };
}

export class EnvConfigError extends Error {
  constructor(details: string) {
    super(`Server cannot start: invalid environment configuration.\n${details}`);
    this.name = "EnvConfigError";
  }
}
