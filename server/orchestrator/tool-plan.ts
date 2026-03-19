import type { IntentType } from "@/types/chat";

export type ToolName = "search_movies" | "get_movie_details" | "get_trailer" | "get_reviews" | "get_availability";

export interface ToolPlan {
  intent: IntentType;
  steps: ToolName[];
}

export function buildToolPlan(intent: IntentType): ToolPlan {
  if (intent === "movie_details") {
    return {
      intent,
      steps: ["search_movies", "get_movie_details", "get_trailer", "get_reviews", "get_availability"],
    };
  }

  if (intent === "movie_compare") {
    return {
      intent,
      steps: ["search_movies", "get_reviews"],
    };
  }

  if (intent === "save_movie") {
    return {
      intent,
      steps: ["search_movies"],
    };
  }

  if (intent === "show_library") {
    return {
      intent,
      steps: [],
    };
  }

  if (intent === "recommendation") {
    return {
      intent,
      steps: ["search_movies", "get_trailer", "get_reviews"],
    };
  }

  return {
    intent: "movie_search",
    steps: ["search_movies", "get_trailer", "get_reviews", "get_availability"],
  };
}
