import express from "express";
import helmet from "helmet";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import type { Env } from "./config/env.js";
import type { Logger } from "./utils/logger.js";
import type { Auth } from "./auth/auth.js";
import { requestLogger } from "./middleware/request-logger.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import type { ApplicantServices } from "./domain/services.js";
import type { PermissionService } from "./permissions/service.js";
import { createApiRouter } from "./routes/index.js";

export interface AppDeps {
  env: Env;
  logger: Logger;
  // Created by the caller after the database is connected.
  auth: Auth;
  // Injected by the caller. When absent, the permission-management routes are
  // not mounted at all (fail closed). Production always supplies it.
  permissionService?: PermissionService;
  // Applicant domain services. Routes are not mounted when absent.
  applicantServices?: ApplicantServices;
}

export function createApp({
  env,
  logger,
  auth,
  permissionService,
  applicantServices,
}: AppDeps) {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(requestLogger(logger));
  // Explicit allow-list only. No wildcard origin. Same list Better Auth trusts.
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );

  // Better Auth must read its own request bodies, so it is mounted before express.json().
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: "100kb" }));

  app.use("/api", createApiRouter(auth, permissionService, applicantServices));
  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
