import { getAuthHeaders } from "@/lib/api/auth";
import type { ChatMessagePayload } from "@/types/chat";

export interface HistoryMessage {
  role: string;
  content: string;
  createdAt: string;
  payload?: ChatMessagePayload;
}

export interface ChatHistoryResponse {
  sessionId: string;
  count: number;
  messages: HistoryMessage[];
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  preview: string;
}

export async function getChatHistory(params: {
  sessionId: string;
  limit?: number;
  offset?: number;
  role?: "user" | "assistant" | "system";
  includePayload?: boolean;
}): Promise<ChatHistoryResponse> {
  const query = new URLSearchParams();
  query.set("sessionId", params.sessionId);
  if (typeof params.limit === "number") query.set("limit", String(params.limit));
  if (typeof params.offset === "number") query.set("offset", String(params.offset));
  if (params.role) query.set("role", params.role);
  if (typeof params.includePayload === "boolean") query.set("includePayload", String(params.includePayload));

  const response = await fetch(`/api/chat/history?${query.toString()}`, {
    headers: {
      ...getAuthHeaders(),
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(typeof data?.error?.message === "string" ? data.error.message : "Failed to load chat history");
  }

  return data as ChatHistoryResponse;
}

export async function getChatSessions(params?: { limit?: number; offset?: number; search?: string }): Promise<ChatSessionSummary[]> {
  const query = new URLSearchParams();
  if (typeof params?.limit === "number") query.set("limit", String(params.limit));
  if (typeof params?.offset === "number") query.set("offset", String(params.offset));
  if (params?.search) query.set("search", params.search);

  const response = await fetch(`/api/chat/sessions${query.toString().length > 0 ? `?${query.toString()}` : ""}`, {
    headers: {
      ...getAuthHeaders(),
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(typeof data?.error?.message === "string" ? data.error.message : "Failed to load sessions");
  }

  return Array.isArray(data.sessions) ? (data.sessions as ChatSessionSummary[]) : [];
}
