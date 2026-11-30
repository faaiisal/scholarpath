import type { NextFunction, Request, Response } from "express";
import type { Logger } from "../utils/logger.js";

// Logs method, path, status and duration. Query strings and bodies are not logged
// because they can contain personal applicant data.
export function requestLogger(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction) => {
    const started = process.hrtime.bigint();
    res.on("finish", () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      logger.info("request", {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(ms * 10) / 10,
      });
    });
    next();
  };
}
