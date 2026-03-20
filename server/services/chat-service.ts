import { validateServerEnv } from "@/lib/constants/env";
import { ensureSession, persistChatMessage } from "@/server/repositories/chat-repository";
import type { ChatRequestSchema, ChatResponseSchema } from "@/server/schemas/chat";
import { runChatOrchestrator } from "@/server/orchestrator/chat-orchestrator";
import { MockMovieProvider } from "@/server/providers/mock-provider";
import { MovieboxMovieProvider } from "@/server/providers/moviebox-provider";
import { TmdbMovieProvider } from "@/server/providers/tmdb-provider";
import { log, serializeError, startTimer } from "@/server/utils/logger";
import { isOpenRouterConfigured } from "@/server/llm/openrouter";

export async function generateChatResponse(
  request: ChatRequestSchema,
  requestId: string,
  userId: string,
): Promise<ChatResponseSchema> {
  validateServerEnv(process.env);
  const stopTimer = startTimer();
  const providerKey = (process.env.MOVIE_PROVIDER ?? "").trim().toLowerCase();
  const provider =
    providerKey === "moviebox"
      ? new MovieboxMovieProvider()
      : process.env.TMDB_API_KEY
        ? new TmdbMovieProvider()
        : new MockMovieProvider();

  let sessionId = request.sessionId;

  try {
    sessionId = await ensureSession(request.sessionId, userId, request.prompt.slice(0, 70));

    log("info", {
      requestId,
      message: "Chat generation started",
      metadata: {
        promptLength: request.prompt.length,
        sessionId,
        userId,
        provider: provider.constructor.name,
        providerKey: providerKey || "default",
        openRouterConfigured: isOpenRouterConfigured(),
        tmdbConfigured: Boolean(process.env.TMDB_API_KEY),
      },
    });

    await persistChatMessage({
      sessionId,
      role: "user",
      content: request.prompt,
      requestId,
    });

    const orchestration = await runChatOrchestrator(provider, request.prompt, requestId, stopTimer(), userId, sessionId);
    const response = orchestration.payload;
    response.meta.sessionId = sessionId;

    await persistChatMessage({
      sessionId,
      role: "assistant",
      content: response.message,
      payload: response,
      requestId,
    });

    log("info", {
      requestId,
      message: "Chat generation completed",
      metadata: {
        movieCount: response.movies.length,
        durationMs: response.meta.durationMs,
        planSteps: orchestration.planSteps,
        intent: response.intent,
        sessionId,
        cache: orchestration.cacheStats,
      },
    });

    return response;
  } catch (error) {
    log("error", {
      requestId,
      message: "Chat generation failed",
      metadata: {
        sessionId,
        userId,
        promptLength: request.prompt.length,
        provider: provider.constructor.name,
        error: serializeError(error),
      },
    });

    throw error;
  }
}
