import { validateServerEnv } from "@/lib/constants/env";
import { ensureSession, persistChatMessage } from "@/server/repositories/chat-repository";
import type { ChatRequestSchema, ChatResponseSchema } from "@/server/schemas/chat";
import { runChatOrchestrator } from "@/server/orchestrator/chat-orchestrator";
import { MockMovieProvider } from "@/server/providers/mock-provider";
import { TmdbMovieProvider } from "@/server/providers/tmdb-provider";
import { log, startTimer } from "@/server/utils/logger";

export async function generateChatResponse(
  request: ChatRequestSchema,
  requestId: string,
  userId: string,
): Promise<ChatResponseSchema> {
  validateServerEnv(process.env);
  const stopTimer = startTimer();
  const provider = process.env.TMDB_API_KEY ? new TmdbMovieProvider() : new MockMovieProvider();
  const sessionId = await ensureSession(request.sessionId, userId, request.prompt.slice(0, 70));

  log("info", {
    requestId,
    message: "Chat generation started",
    metadata: { promptLength: request.prompt.length, sessionId },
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
}
