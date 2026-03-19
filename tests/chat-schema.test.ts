import { describe, expect, it } from "vitest";

import { chatRequestSchema, chatResponseSchema } from "@/server/schemas/chat";

describe("chat schemas", () => {
  it("accepts a valid chat request", () => {
    const parsed = chatRequestSchema.parse({ prompt: "find me thrillers" });
    expect(parsed.prompt).toBe("find me thrillers");
  });

  it("rejects an empty prompt", () => {
    const result = chatRequestSchema.safeParse({ prompt: "" });
    expect(result.success).toBe(false);
  });

  it("accepts a valid chat response payload", () => {
    const result = chatResponseSchema.safeParse({
      message: "ok",
      intent: "movie_search",
      movies: [],
      uiBlocks: [],
      actions: [],
      followUps: [],
      meta: {
        requestId: "req-1",
        durationMs: 1,
        source: "mock",
        cache: {
          hits: 0,
          misses: 0,
        },
      },
    });

    expect(result.success).toBe(true);
  });
});
