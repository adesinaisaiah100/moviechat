import type { ChatAction, ChatMessagePayload, UIBlock } from "@/types/chat";

export interface TimelineEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  payload?: ChatMessagePayload;
  uiBlocks?: UIBlock[];
  actions?: ChatAction[];
  isPending?: boolean;
  isError?: boolean;
}
