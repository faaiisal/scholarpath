import { Router } from "express";
import { healthRouter } from "./health.js";

// All API routes mount under /api. Feature routers are added here in later phases.
export const apiRouter = Router();
apiRouter.use(healthRouter);
