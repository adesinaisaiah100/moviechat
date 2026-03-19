import type { IntentType } from "@/types/chat";

export interface IntentContext {
  intent: IntentType;
  query: string;
  movieHint?: string;
  filters: {
    minRating?: number;
    maxRating?: number;
    yearFrom?: number;
    yearTo?: number;
  };
}

function extractRatingFilter(prompt: string): { minRating?: number; maxRating?: number } {
  const lowered = prompt.toLowerCase();

  const underMatch = lowered.match(/under\s+(\d+(?:\.\d+)?)/);
  if (underMatch) {
    return { maxRating: Number(underMatch[1]) };
  }

  const overMatch = lowered.match(/(over|above|greater than)\s+(\d+(?:\.\d+)?)/);
  if (overMatch) {
    return { minRating: Number(overMatch[2]) };
  }

  const atLeastMatch = lowered.match(/(at least|min(?:imum)?)\s+(\d+(?:\.\d+)?)/);
  if (atLeastMatch) {
    return { minRating: Number(atLeastMatch[2]) };
  }

  return {};
}

function extractYearFilter(prompt: string): { yearFrom?: number; yearTo?: number } {
  const lowered = prompt.toLowerCase();
  const fromToMatch = lowered.match(/from\s+(\d{4})\s+to\s+(\d{4})/);
  if (fromToMatch) {
    return { yearFrom: Number(fromToMatch[1]), yearTo: Number(fromToMatch[2]) };
  }

  const decadeMatch = lowered.match(/(\d{2})s/);
  if (decadeMatch) {
    const decadeStart = Number(`19${decadeMatch[1]}`);
    if (decadeStart >= 1900 && decadeStart <= 2090) {
      return { yearFrom: decadeStart, yearTo: decadeStart + 9 };
    }
  }

  return {};
}

function inferIntent(prompt: string): IntentType {
  const lowered = prompt.toLowerCase();

  if (lowered.includes("save") || lowered.includes("bookmark")) return "save_movie";
  if (lowered.includes("library") || lowered.includes("saved movies")) return "show_library";
  if (lowered.includes("compare") || lowered.includes("vs")) return "movie_compare";
  if (lowered.includes("recommend") || lowered.includes("similar")) return "recommendation";
  if (lowered.includes("details") || lowered.includes("about")) return "movie_details";
  if (lowered.trim().length > 0) return "movie_search";
  return "unknown";
}

export function classifyIntent(prompt: string): IntentContext {
  const filters = {
    ...extractRatingFilter(prompt),
    ...extractYearFilter(prompt),
  };

  return {
    intent: inferIntent(prompt),
    query: prompt.trim(),
    filters,
  };
}
