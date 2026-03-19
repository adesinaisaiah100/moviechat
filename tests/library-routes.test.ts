import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DELETE as deleteLibrary, GET as getLibrary, POST as postLibrary } from "@/app/api/library/route";

const sampleMovie = {
  id: "movie-test-1",
  title: "Test Movie",
  year: 1999,
  overview: "A test movie for library CRUD.",
  posterUrl: "https://example.com/poster.jpg",
  genres: ["Thriller"],
  externalIds: { provider: "test-1" },
};

let tempDir = "";

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "moviechat-lib-"));
  process.env.MOVIECHAT_DB_PATH = path.join(tempDir, "db.json");
});

afterEach(async () => {
  delete process.env.MOVIECHAT_DB_PATH;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("library route", () => {
  it("saves and lists movies", async () => {
    const saveRequest = new NextRequest("http://localhost/api/library", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ movie: sampleMovie }),
    });

    const saveResponse = await postLibrary(saveRequest);
    const savePayload = await saveResponse.json();
    expect(saveResponse.status).toBe(200);
    expect(savePayload.saved).toBe(true);

    const listRequest = new NextRequest("http://localhost/api/library", { method: "GET", headers: { "x-dev-user-id": "test-user" } });
    const listResponse = await getLibrary(listRequest);
    const listPayload = await listResponse.json();

    expect(listResponse.status).toBe(200);
    expect(listPayload.count).toBe(1);
    expect(listPayload.movies[0].id).toBe(sampleMovie.id);
  });

  it("deletes saved movie", async () => {
    const saveRequest = new NextRequest("http://localhost/api/library", {
      method: "POST",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ movie: sampleMovie }),
    });
    await postLibrary(saveRequest);

    const deleteRequest = new NextRequest("http://localhost/api/library", {
      method: "DELETE",
      headers: { "content-type": "application/json", "x-dev-user-id": "test-user" },
      body: JSON.stringify({ movieId: sampleMovie.id }),
    });

    const deleteResponse = await deleteLibrary(deleteRequest);
    const deletePayload = await deleteResponse.json();

    expect(deleteResponse.status).toBe(200);
    expect(deletePayload.removed).toBe(true);
  });
});
