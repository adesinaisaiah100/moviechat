import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { GET as healthGet } from "@/app/api/health/route";
import { POST as chatPost } from "@/app/api/chat/route";

describe("api routes", () => {
  it("returns health status", async () => {
    const req = new NextRequest("http://localhost/api/health", { method: "GET" });
    const response = await healthGet(req);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.service).toBe("moviechat-api");
    expect(typeof payload.requestId).toBe("string");
  });

  it("returns structured chat payload for valid request", async () => {
    const req = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "psychological thriller" }),
    });

    const response = await chatPost(req);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.intent).toBe("movie_search");
    expect(Array.isArray(payload.movies)).toBe(true);
    expect(Array.isArray(payload.uiBlocks)).toBe(true);
    expect(payload.meta.source).toBe("mock");
    expect(typeof payload.meta.sessionId).toBe("string");
    expect(typeof payload.meta.cache.hits).toBe("number");
    expect(typeof payload.meta.cache.misses).toBe("number");
  });

  it("returns 422 for invalid chat payload", async () => {
    const req = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "" }),
    });

    const response = await chatPost(req);
    const payload = await response.json();

    expect(response.status).toBe(422);
    expect(payload.error.message).toBe("Invalid request payload");
    expect(typeof payload.error.requestId).toBe("string");
  });
});
