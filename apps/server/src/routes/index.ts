import { Router } from "express";
import type { Auth } from "../auth/auth.js";
import { healthRouter } from "./health.js";
import { createMeRouter } from "./me.js";

// All API routes mount under /api. Feature routers are added here in later phases.
export function createApiRouter(auth: Auth): Router {
  const router = Router();
  router.use(healthRouter);
  router.use(createMeRouter(auth));
  return router;
}
