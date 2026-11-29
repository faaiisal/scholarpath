import { z } from "zod";

// Shared API contracts. Keep this package lightweight: schemas, types and constants only.
// No backend or frontend business logic belongs here.

export const HealthResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ApiErrorSchema = z.object({
  success: z.literal(false),
  message: z.string(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
