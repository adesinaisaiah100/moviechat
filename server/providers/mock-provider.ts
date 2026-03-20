import type { MovieProvider, SearchFilters } from "@/server/providers/types";
import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

const mockMovies: Movie[] = [
  {
    id: "movie-1",
    title: "Se7en",
    year: 1995,
    overview: "Two detectives track a serial killer using the seven deadly sins.",
    posterUrl: "https://image.tmdb.org/t/p/w500/6yoghtyTpznpBik8EngEmJskVUO.jpg",
    genres: ["Thriller", "Crime"],
    rating: 8.6,
    runtimeMinutes: 127,
    externalIds: { tmdb: "807", imdb: "tt0114369", provider: "mock-se7en" },
  },
  {
    id: "movie-2",
    title: "Primal Fear",
    year: 1996,
    overview: "A defense attorney uncovers disturbing truths in a murder trial.",
    posterUrl: "https://image.tmdb.org/t/p/w500/84cJbQZSEfCkJf4Qv2uQ8Ww7L7Q.jpg",
    genres: ["Thriller", "Mystery"],
    rating: 7.7,
    runtimeMinutes: 129,
    externalIds: { tmdb: "1592", imdb: "tt0117381", provider: "mock-primal-fear" },
  },
  {
    id: "movie-3",
    title: "The Game",
    year: 1997,
    overview: "A wealthy banker enters a game where reality and paranoia blur.",
    posterUrl: "https://image.tmdb.org/t/p/w500/7kA0nL1YhQf5Qp2n0mR2fYx6xw.jpg",
    genres: ["Thriller", "Drama"],
    rating: 7.8,
    runtimeMinutes: 129,
    externalIds: { tmdb: "2649", imdb: "tt0119174", provider: "mock-the-game" },
  },
];

const mockTrailers: Record<string, Trailer> = {
  "movie-1": {
    platform: "youtube",
    videoId: "znmZoVkCjpI",
    embedUrl: "https://www.youtube.com/embed/znmZoVkCjpI",
    watchUrl: "https://www.youtube.com/watch?v=znmZoVkCjpI",
    shortUrl: "https://youtu.be/znmZoVkCjpI",
  },
};

const mockReviews: Record<string, ReviewSummary> = {
  "movie-1": {
    score: 8.7,
    sentiment: "positive",
    highlights: [
      "Atmospheric tension and unforgettable ending.",
      "Strong detective performances.",
    ],
    sources: ["MockCritic", "SampleReviews"],
  },
};

const mockAvailability: Record<string, AvailabilityOption[]> = {
  "movie-1": [
    {
      providerName: "Sample Stream",
      type: "stream",
      url: "https://example.com/watch/se7en",
      quality: "1080p",
      verified: true,
    },
  ],
};

export class MockMovieProvider implements MovieProvider {
  async searchMovies(query: string, filters?: SearchFilters): Promise<Movie[]> {
    const normalizedQuery = query.toLowerCase();
    const filtered = mockMovies.filter((movie) => {
      const haystack = `${movie.title} ${movie.overview} ${movie.genres.join(" ")}`.toLowerCase();
      return haystack.includes(normalizedQuery) || normalizedQuery.length < 3;
    });

    return filtered.filter((movie) => {
      if (typeof filters?.minRating === "number" && (movie.rating ?? 0) < filters.minRating) {
        return false;
      }

      if (typeof filters?.yearFrom === "number" && movie.year < filters.yearFrom) {
        return false;
      }

      if (typeof filters?.yearTo === "number" && movie.year > filters.yearTo) {
        return false;
      }

      return true;
    });
  }

  async getMovieDetails(movieId: string): Promise<Movie | null> {
    return mockMovies.find((movie) => movie.id === movieId) ?? null;
  }

  async getTrailer(movieId: string): Promise<Trailer | null> {
    return mockTrailers[movieId] ?? null;
  }

  async getReviews(movieId: string): Promise<ReviewSummary | null> {
    return mockReviews[movieId] ?? null;
  }

  async getAvailability(movieId: string): Promise<AvailabilityOption[]> {
    return mockAvailability[movieId] ?? [];
  }
}
