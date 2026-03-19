import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST as chatPost } from "@/app/api/chat/route";
import { GET as historyGet } from "@/app/api/chat/history/route";

let tempDir = "";

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "moviechat-history-"));
  process.env.MOVIECHAT_DB_PATH = path.join(tempDir, "db.json");
});

afterEach(async () => {
  delete process.env.MOVIECHAT_DB_PATH;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("chat history route", () => {
  it("returns persisted messages by session", async () => {
    const chatRequest = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "find thrillers" }),
    });

    const chatResponse = await chatPost(chatRequest);
    const chatPayload = await chatResponse.json();

    const sessionId = chatPayload.meta.sessionId as string;
    expect(typeof sessionId).toBe("string");

    const historyRequest = new NextRequest(`http://localhost/api/chat/history?sessionId=${sessionId}`, {
      method: "GET",
      headers: { "x-dev-user-id": "test-user" },
    });

    const historyResponse = await historyGet(historyRequest);
    const historyPayload = await historyResponse.json();

    expect(historyResponse.status).toBe(200);
    expect(historyPayload.sessionId).toBe(sessionId);
    expect(historyPayload.count).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(historyPayload.messages)).toBe(true);
    expect(historyPayload.messages.some((item: { role: string }) => item.role === "user")).toBe(true);
    expect(historyPayload.messages.some((item: { role: string }) => item.role === "assistant")).toBe(true);
  }, 15000);

  it("returns 422 when sessionId is missing", async () => {
    const historyRequest = new NextRequest("http://localhost/api/chat/history", {
      method: "GET",
      headers: { "x-dev-user-id": "test-user" },
    });
    const historyResponse = await historyGet(historyRequest);
    const historyPayload = await historyResponse.json();

    expect(historyResponse.status).toBe(422);
    expect(historyPayload.error.message).toBe("Invalid history query");
  });
});
