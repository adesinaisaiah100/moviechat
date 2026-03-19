import { z } from "zod";

export const chatHistoryQuerySchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  role: z.enum(["user", "assistant", "system"]).optional(),
  includePayload: z.coerce.boolean().default(true),
});
