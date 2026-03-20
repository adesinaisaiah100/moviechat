import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

import type { MovieProvider, SearchFilters } from "@/server/providers/types";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

interface TmdbMovieResult {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  genre_ids?: number[];
}

interface TmdbGenreResult {
  id: number;
  name: string;
}

function toYear(value?: string): number {
  if (!value || value.length < 4) return 0;
  return Number(value.slice(0, 4));
}

function imageUrl(path?: string | null, size = "w500"): string {
  if (!path) {
    return "https://via.placeholder.com/500x750?text=No+Poster";
  }

  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export class TmdbMovieProvider implements MovieProvider {
  private readonly apiKey: string;
  private genreById: Map<number, string> = new Map();

  constructor() {
    const key = process.env.TMDB_API_KEY;
    if (!key) {
      throw new Error("TMDB_API_KEY is required for TmdbMovieProvider");
    }

    this.apiKey = key;
  }

  private async getJson<T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T> {
    const url = new URL(`${TMDB_BASE}${path}`);
    url.searchParams.set("api_key", this.apiKey);

    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && String(v).length > 0) {
        url.searchParams.set(k, String(v));
      }
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`TMDB request failed (${response.status}): ${body}`);
    }

    return (await response.json()) as T;
  }

  private async ensureGenresLoaded(): Promise<void> {
    if (this.genreById.size > 0) return;

    const payload = await this.getJson<{ genres: TmdbGenreResult[] }>("/genre/movie/list", { language: "en-US" });
    this.genreById = new Map(payload.genres.map((item) => [item.id, item.name]));
  }

  private mapMovie(item: TmdbMovieResult): Movie {
    const title = item.title ?? item.name ?? "Unknown";
    const year = toYear(item.release_date ?? item.first_air_date);

    const genres = (item.genre_ids ?? []).map((id) => this.genreById.get(id)).filter((v): v is string => Boolean(v));

    return {
      id: `tmdb-${item.id}`,
      title,
      year,
      overview: item.overview ?? "",
      posterUrl: imageUrl(item.poster_path, "w500"),
      backdropUrl: item.backdrop_path ? imageUrl(item.backdrop_path, "w780") : undefined,
      genres,
      rating: typeof item.vote_average === "number" ? Number(item.vote_average.toFixed(1)) : undefined,
      externalIds: {
        tmdb: String(item.id),
      },
    };
  }

  async searchMovies(query: string, filters?: SearchFilters): Promise<Movie[]> {
    await this.ensureGenresLoaded();

    const payload = await this.getJson<{ results: TmdbMovieResult[] }>("/search/movie", {
      query,
      include_adult: "false",
      language: "en-US",
      page: 1,
      year: filters?.yearFrom === filters?.yearTo ? filters?.yearFrom : undefined,
    });

    let movies = payload.results.map((item) => this.mapMovie(item));

    if (typeof filters?.minRating === "number") {
      movies = movies.filter((movie) => (movie.rating ?? 0) >= filters.minRating!);
    }

    if (typeof filters?.yearFrom === "number") {
      movies = movies.filter((movie) => movie.year >= filters.yearFrom!);
    }

    if (typeof filters?.yearTo === "number") {
      movies = movies.filter((movie) => movie.year <= filters.yearTo!);
    }

    if (filters?.genres && filters.genres.length > 0) {
      const genreSet = new Set(filters.genres.map((item) => item.toLowerCase()));
      movies = movies.filter((movie) => movie.genres.some((genre) => genreSet.has(genre.toLowerCase())));
    }

    return movies.slice(0, 20);
  }

  async getMovieDetails(movieId: string): Promise<Movie | null> {
    await this.ensureGenresLoaded();
    const tmdbId = movieId.replace("tmdb-", "");

    const item = await this.getJson<{
      id: number;
      title: string;
      release_date?: string;
      overview?: string;
      poster_path?: string | null;
      backdrop_path?: string | null;
      vote_average?: number;
      runtime?: number;
      genres?: Array<{ id: number; name: string }>;
      imdb_id?: string | null;
    }>(`/movie/${tmdbId}`, { language: "en-US" });

    return {
      id: `tmdb-${item.id}`,
      title: item.title,
      year: toYear(item.release_date),
      overview: item.overview ?? "",
      posterUrl: imageUrl(item.poster_path, "w500"),
      backdropUrl: item.backdrop_path ? imageUrl(item.backdrop_path, "w780") : undefined,
      genres: (item.genres ?? []).map((genre) => genre.name),
      runtimeMinutes: item.runtime ?? undefined,
      rating: typeof item.vote_average === "number" ? Number(item.vote_average.toFixed(1)) : undefined,
      externalIds: {
        tmdb: String(item.id),
        imdb: item.imdb_id ?? undefined,
      },
    };
  }

  async getTrailer(movieId: string): Promise<Trailer | null> {
    const tmdbId = movieId.replace("tmdb-", "");
    const payload = await this.getJson<{
      results: Array<{
        key: string;
        site: string;
        type: string;
        official?: boolean;
        published_at?: string;
      }>;
    }>(`/movie/${tmdbId}/videos`, { language: "en-US" });

    const trailers = payload.results.filter((video) => video.site === "YouTube" && video.type === "Trailer");
    if (trailers.length === 0) return null;

    const selected = trailers.sort((a, b) => {
      if (a.official && !b.official) return -1;
      if (!a.official && b.official) return 1;
      return (b.published_at ?? "").localeCompare(a.published_at ?? "");
    })[0];

    return {
      platform: "youtube",
      videoId: selected.key,
      embedUrl: `https://www.youtube.com/embed/${selected.key}`,
      watchUrl: `https://www.youtube.com/watch?v=${selected.key}`,
      shortUrl: `https://youtu.be/${selected.key}`,
      thumbnailUrl: `https://img.youtube.com/vi/${selected.key}/hqdefault.jpg`,
    };
  }

  async getReviews(movieId: string): Promise<ReviewSummary | null> {
    const tmdbId = movieId.replace("tmdb-", "");
    const payload = await this.getJson<{
      results: Array<{ author: string; content: string }>;
    }>(`/movie/${tmdbId}/reviews`, { language: "en-US", page: 1 });

    if (!payload.results || payload.results.length === 0) {
      return null;
    }

    const highlights = payload.results.slice(0, 3).map((item) => item.content.trim().replace(/\s+/g, " ").slice(0, 140));

    return {
      score: 7.5,
      sentiment: "mixed",
      highlights,
      sources: payload.results.slice(0, 3).map((item) => item.author),
    };
  }

  async getAvailability(movieId: string): Promise<AvailabilityOption[]> {
    const tmdbId = movieId.replace("tmdb-", "");
    const payload = await this.getJson<{
      results: Record<
        string,
        {
          link?: string;
          flatrate?: Array<{ provider_name: string }>;
          rent?: Array<{ provider_name: string }>;
          buy?: Array<{ provider_name: string }>;
        }
      >;
    }>(`/movie/${tmdbId}/watch/providers`);

    const us = payload.results?.US ?? payload.results?.NG;
    if (!us) {
      return [];
    }

    const options: AvailabilityOption[] = [];

    for (const provider of us.flatrate ?? []) {
      options.push({
        providerName: provider.provider_name,
        type: "stream",
        url: us.link ?? "https://www.themoviedb.org/",
        verified: true,
      });
    }

    for (const provider of us.rent ?? []) {
      options.push({
        providerName: provider.provider_name,
        type: "rent",
        url: us.link ?? "https://www.themoviedb.org/",
        verified: true,
      });
    }

    for (const provider of us.buy ?? []) {
      options.push({
        providerName: provider.provider_name,
        type: "buy",
        url: us.link ?? "https://www.themoviedb.org/",
        verified: true,
      });
    }

    return options;
  }
}
