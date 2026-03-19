import { NextRequest } from "next/server";
import { ZodError } from "zod";

import { AuthError, requireAuthenticatedUser } from "@/server/auth/require-auth";
import { chatRequestSchema } from "@/server/schemas/chat";
import { generateChatResponse } from "@/server/services/chat-service";
import { errorJson, okJson } from "@/server/utils/http";
import { log } from "@/server/utils/logger";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { createRequestId } from "@/server/utils/request";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const rateLimit = await checkRateLimit(request, {
    key: "api_chat_post",
    limit: 30,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return errorJson(requestId, "Rate limit exceeded", 429, {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  try {
    const auth = await requireAuthenticatedUser(request);
    const body = await request.json();
    const payload = chatRequestSchema.parse(body);
    const response = await generateChatResponse(payload, requestId, auth.userId);
    return okJson(response);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorJson(requestId, error.message, error.status);
    }

    if (error instanceof ZodError) {
      log("warn", {
        requestId,
        message: "Chat request validation failed",
        metadata: {
          issues: error.issues,
        },
      });
      return errorJson(requestId, "Invalid request payload", 422, error.issues);
    }

    log("error", {
      requestId,
      message: "Chat route execution failed",
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
    return errorJson(requestId, "Internal server error", 500);
  }
}
