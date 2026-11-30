import type { NextFunction, Request, Response } from "express";
import type { Logger } from "../utils/logger.js";

// Consistent JSON error shape for every failure. Stack traces and internal
// messages are logged server-side only, never returned to the client.
export function notFound(_req: Request, res: Response) {
  res.status(404).json({ success: false, message: "Not found" });
}

export function errorHandler(logger: Logger) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === "object" && err !== null && "status" in err && typeof (err as { status: unknown }).status === "number"
        ? (err as { status: number }).status
        : 500;
    logger.error("unhandled_error", {
      status,
      error: err instanceof Error ? err.message : "unknown",
    });
    if (res.headersSent) return;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      success: false,
      message: status >= 500 ? "Internal server error" : "Request failed",
    });
  };
}
