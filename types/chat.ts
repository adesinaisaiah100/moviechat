import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

export type IntentType =
  | "movie_search"
  | "movie_details"
  | "movie_compare"
  | "save_movie"
  | "show_library"
  | "recommendation"
  | "unknown";

export type UIBlockType =
  | "movie_list"
  | "movie_highlight"
  | "review_summary"
  | "provider_options"
  | "action_row";

export interface UIBlock {
  id: string;
  type: UIBlockType;
  title?: string;
  payload: Record<string, unknown>;
}

export interface ChatAction {
  label: string;
  action: "watch_trailer" | "save_movie" | "open_provider" | "show_details";
  movieId?: string;
  url?: string;
}

export interface ChatMeta {
  requestId: string;
  durationMs: number;
  source: "mock" | "provider";
  sessionId?: string;
  cache: {
    hits: number;
    misses: number;
  };
}

export interface ChatMessagePayload {
  message: string;
  intent: IntentType;
  movies: Movie[];
  trailers?: Trailer[];
  reviews?: ReviewSummary[];
  availability?: AvailabilityOption[];
  uiBlocks: UIBlock[];
  actions: ChatAction[];
  followUps: string[];
  meta: ChatMeta;
}

export interface ChatRequestPayload {
  prompt: string;
  sessionId?: string;
}
