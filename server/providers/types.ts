import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

export interface SearchFilters {
  minRating?: number;
  yearFrom?: number;
  yearTo?: number;
  genres?: string[];
}

export interface MovieProvider {
  searchMovies(query: string, filters?: SearchFilters): Promise<Movie[]>;
  getMovieDetails(movieId: string): Promise<Movie | null>;
  getTrailer(movieId: string): Promise<Trailer | null>;
  getReviews(movieId: string): Promise<ReviewSummary | null>;
  getAvailability(movieId: string): Promise<AvailabilityOption[]>;
}
