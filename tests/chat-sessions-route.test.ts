import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST as chatPost } from "@/app/api/chat/route";
import { GET as sessionsGet } from "@/app/api/chat/sessions/route";

let tempDir = "";

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "moviechat-sessions-"));
  process.env.MOVIECHAT_DB_PATH = path.join(tempDir, "db.json");
});

afterEach(async () => {
  delete process.env.MOVIECHAT_DB_PATH;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("chat sessions route", () => {
  it("returns session summaries with titles", async () => {
    const requestOne = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "find thriller movies" }),
    });
    await chatPost(requestOne);

    const requestTwo = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ prompt: "recommend mystery films" }),
    });
    await chatPost(requestTwo);

    const sessionsRequest = new NextRequest("http://localhost/api/chat/sessions", {
      method: "GET",
      headers: { "x-dev-user-id": "test-user" },
    });

    const sessionsResponse = await sessionsGet(sessionsRequest);
    const sessionsPayload = await sessionsResponse.json();

    expect(sessionsResponse.status).toBe(200);
    expect(sessionsPayload.count).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(sessionsPayload.sessions)).toBe(true);
    expect(typeof sessionsPayload.sessions[0].title).toBe("string");
  }, 15000);
});
