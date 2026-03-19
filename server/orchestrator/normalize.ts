import type { IntentType } from "@/types/chat";
import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

interface NormalizeParams {
  intent: IntentType;
  movies: Movie[];
  trailer: Trailer | null;
  review: ReviewSummary | null;
  availability: AvailabilityOption[];
  minRating?: number;
  maxRating?: number;
}

export interface NormalizedResult {
  movies: Movie[];
  trailer: Trailer | null;
  review: ReviewSummary | null;
  availability: AvailabilityOption[];
  intent: IntentType;
}

function filterByRating(movies: Movie[], minRating?: number, maxRating?: number): Movie[] {
  return movies.filter((movie) => {
    if (typeof movie.rating !== "number") {
      return true;
    }

    if (typeof minRating === "number" && movie.rating < minRating) {
      return false;
    }

    if (typeof maxRating === "number" && movie.rating > maxRating) {
      return false;
    }

    return true;
  });
}

export function normalizeOrchestrationResult(params: NormalizeParams): NormalizedResult {
  const filtered = filterByRating(params.movies, params.minRating, params.maxRating);
  const sorted = filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  return {
    intent: params.intent,
    movies: sorted,
    trailer: params.trailer,
    review: params.review,
    availability: params.availability,
  };
}
