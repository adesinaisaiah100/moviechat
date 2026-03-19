import { NextRequest } from "next/server";
import { ZodError } from "zod";

import { AuthError, requireAuthenticatedUser } from "@/server/auth/require-auth";
import { listSessionsPaged } from "@/server/repositories/chat-repository";
import { chatSessionsQuerySchema } from "@/server/schemas/chat-sessions";
import { errorJson, okJson } from "@/server/utils/http";
import { log } from "@/server/utils/logger";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { createRequestId } from "@/server/utils/request";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_chat_sessions_get",
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    const auth = await requireAuthenticatedUser(request);
    const parsed = chatSessionsQuerySchema.parse({
      userId: request.nextUrl.searchParams.get("userId") ?? undefined,
      limit: request.nextUrl.searchParams.get("limit") ?? undefined,
      offset: request.nextUrl.searchParams.get("offset") ?? undefined,
      search: request.nextUrl.searchParams.get("search") ?? undefined,
    });
    const userId = auth.userId;
    const sessions = await listSessionsPaged({
      userId,
      limit: parsed.limit,
      offset: parsed.offset,
      search: parsed.search,
    });

    return okJson({
      userId,
      count: sessions.length,
      limit: parsed.limit,
      offset: parsed.offset,
      sessions,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      return errorJson(requestId, "Invalid sessions query", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Chat sessions route failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });

    return errorJson(requestId, "Internal server error", 500);
  }
}
