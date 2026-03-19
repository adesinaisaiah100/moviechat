import { describe, expect, it } from "vitest";

import { classifyIntent } from "@/server/orchestrator/intent";
import { runChatOrchestrator } from "@/server/orchestrator/chat-orchestrator";
import type { MovieProvider } from "@/server/providers/types";

describe("intent classification", () => {
  it("classifies save intent", () => {
    const result = classifyIntent("save this movie for later");
    expect(result.intent).toBe("save_movie");
  });

  it("extracts max rating filter", () => {
    const result = classifyIntent("find thrillers under 7");
    expect(result.filters.maxRating).toBe(7);
  });
});

describe("orchestrator fallback", () => {
  it("returns graceful payload when provider fails", async () => {
    const brokenProvider: MovieProvider = {
      async searchMovies() {
        throw new Error("provider down");
      },
      async getMovieDetails() {
        return null;
      },
      async getTrailer() {
        return null;
      },
      async getReviews() {
        return null;
      },
      async getAvailability() {
        return [];
      },
    };

    const response = await runChatOrchestrator(brokenProvider, "find thrillers", "req-test", 25, "local-user", "session-1");

    expect(response.payload.meta.requestId).toBe("req-test");
    expect(response.payload.movies).toHaveLength(0);
    expect(response.payload.followUps.length).toBeGreaterThan(0);
    expect(response.payload.meta.sessionId).toBe("session-1");
  });
});
