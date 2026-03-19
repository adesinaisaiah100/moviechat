import type { ChatMessagePayload, ChatRequestPayload } from "@/types/chat";
import { getAuthHeaders } from "@/lib/api/auth";

export async function sendChatPrompt(payload: ChatRequestPayload): Promise<ChatMessagePayload> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    const message = typeof data?.error?.message === "string" ? data.error.message : "Chat request failed";
    throw new Error(message);
  }

  return data as ChatMessagePayload;
}
