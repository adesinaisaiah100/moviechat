import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST as chatPost } from "@/app/api/chat/route";
import { readDatabase } from "@/server/database/client";

let tempDir = "";

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "moviechat-chat-"));
  process.env.MOVIECHAT_DB_PATH = path.join(tempDir, "db.json");
});

afterEach(async () => {
  delete process.env.MOVIECHAT_DB_PATH;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("chat persistence", () => {
  it("persists user and assistant messages in a session", async () => {
    const firstRequest = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "find thriller movies" }),
    });

    const firstResponse = await chatPost(firstRequest);
    const firstPayload = await firstResponse.json();

    expect(firstResponse.status).toBe(200);
    expect(typeof firstPayload.meta.sessionId).toBe("string");

    const secondRequest = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "show details", sessionId: firstPayload.meta.sessionId }),
    });

    const secondResponse = await chatPost(secondRequest);
    const secondPayload = await secondResponse.json();

    expect(secondResponse.status).toBe(200);
    expect(secondPayload.meta.sessionId).toBe(firstPayload.meta.sessionId);

    const state = await readDatabase();
    const messages = state.messages.filter((item) => item.sessionId === firstPayload.meta.sessionId);

    expect(messages.length).toBeGreaterThanOrEqual(4);
    expect(messages.some((message) => message.role === "user")).toBe(true);
    expect(messages.some((message) => message.role === "assistant")).toBe(true);
  }, 15000);
});
