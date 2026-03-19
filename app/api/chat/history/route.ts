import { NextRequest } from "next/server";
import { ZodError } from "zod";

import { AuthError, requireAuthenticatedUser } from "@/server/auth/require-auth";
import { getSessionMessagesPaged } from "@/server/repositories/chat-repository";
import { chatHistoryQuerySchema } from "@/server/schemas/chat-history";
import { errorJson, okJson } from "@/server/utils/http";
import { log } from "@/server/utils/logger";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { createRequestId } from "@/server/utils/request";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_chat_history_get",
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    await requireAuthenticatedUser(request);
    const parsed = chatHistoryQuerySchema.parse({
      sessionId: request.nextUrl.searchParams.get("sessionId") ?? "",
      limit: request.nextUrl.searchParams.get("limit") ?? undefined,
      offset: request.nextUrl.searchParams.get("offset") ?? undefined,
      role: request.nextUrl.searchParams.get("role") ?? undefined,
      includePayload: request.nextUrl.searchParams.get("includePayload") ?? undefined,
    });

    const messages = await getSessionMessagesPaged({
      sessionId: parsed.sessionId,
      limit: parsed.limit,
      offset: parsed.offset,
      role: parsed.role,
      includePayload: parsed.includePayload,
    });

    return okJson({
      sessionId: parsed.sessionId,
      count: messages.length,
      limit: parsed.limit,
      offset: parsed.offset,
      messages,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      return errorJson(requestId, "Invalid history query", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Chat history route failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });

    return errorJson(requestId, "Internal server error", 500);
  }
}
