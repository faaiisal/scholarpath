import { Router } from "express";

export const healthRouter = Router();

// Public by design. Do not add authentication here.
healthRouter.get("/health", (_req, res) => {
  res.json({ success: true, message: "ScholarPath API is running" });
});
