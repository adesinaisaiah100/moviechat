import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { ChatMessagePayload } from "@/types/chat";
import type { Movie } from "@/types/domain";

export interface DbUser {
  id: string;
  email: string;
  createdAt: string;
}

export interface DbChatSession {
  id: string;
  userId: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
  payload?: ChatMessagePayload;
  requestId?: string;
  createdAt: string;
}

export interface DbSavedMovie {
  id: string;
  userId: string;
  movieId: string;
  tags: string[];
  savedAt: string;
}

export interface DbProviderCacheRecord {
  id: string;
  cacheKey: string;
  source: string;
  responseJson: unknown;
  status: "success" | "stale" | "failed";
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseState {
  users: DbUser[];
  sessions: DbChatSession[];
  messages: DbChatMessage[];
  movies: Movie[];
  savedMovies: DbSavedMovie[];
  providerCache: DbProviderCacheRecord[];
}

const defaultState: DatabaseState = {
  users: [
    {
      id: "local-user",
      email: "local@moviechat.dev",
      createdAt: new Date().toISOString(),
    },
  ],
  sessions: [],
  messages: [],
  movies: [],
  savedMovies: [],
  providerCache: [],
};

let writeQueue: Promise<void> = Promise.resolve();

function getDbFilePath(): string {
  const configured = process.env.MOVIECHAT_DB_PATH;
  if (configured && configured.trim().length > 0) {
    return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  }

  return path.join(process.cwd(), "server", "database", "moviechat-db.json");
}

async function ensureDatabaseFile(): Promise<string> {
  const dbPath = getDbFilePath();
  await mkdir(path.dirname(dbPath), { recursive: true });

  try {
    await readFile(dbPath, "utf8");
  } catch {
    await writeFile(dbPath, JSON.stringify(defaultState, null, 2), "utf8");
  }

  return dbPath;
}

export async function readDatabase(): Promise<DatabaseState> {
  const dbPath = await ensureDatabaseFile();
  const raw = await readFile(dbPath, "utf8");
  const parsed = JSON.parse(raw) as Partial<DatabaseState>;

  return {
    users: parsed.users ?? defaultState.users,
    sessions: parsed.sessions ?? [],
    messages: parsed.messages ?? [],
    movies: parsed.movies ?? [],
    savedMovies: parsed.savedMovies ?? [],
    providerCache: parsed.providerCache ?? [],
  };
}

export async function writeDatabase(nextState: DatabaseState): Promise<void> {
  const dbPath = await ensureDatabaseFile();

  writeQueue = writeQueue.then(async () => {
    await writeFile(dbPath, JSON.stringify(nextState, null, 2), "utf8");
  });

  await writeQueue;
}

export async function updateDatabase<T>(mutator: (state: DatabaseState) => T | Promise<T>): Promise<T> {
  const current = await readDatabase();
  const result = await mutator(current);
  await writeDatabase(current);
  return result;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}
