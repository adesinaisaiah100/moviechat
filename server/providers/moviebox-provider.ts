import type { AvailabilityOption, Movie, ReviewSummary, Trailer } from "@/types/domain";

import type { MovieProvider, SearchFilters } from "@/server/providers/types";

const DEFAULT_MOVIEBOX_BASE_URL = "https://moviebox.ph";

interface MovieboxEnvelope<T> {
  code?: number;
  message?: string;
  data?: T;
}

interface MovieboxSearchItem {
  subjectId: string;
  subjectType: number;
  title?: string;
  description?: string;
  releaseDate?: string;
  genre?: string[] | string;
  imdbRatingValue?: number;
  cover?: { url?: string };
  trailer?: string | null;
  detailPath?: string;
}

interface MovieboxSearchData {
  items?: MovieboxSearchItem[];
}

interface MovieboxDownloadFile {
  url?: string;
  resolution?: number;
}

interface MovieboxDownloadData {
  downloads?: MovieboxDownloadFile[];
}

interface MovieboxResolvedMeta {
  subjectId: string;
  detailPath?: string;
  trailerUrl?: string;
}

function toYear(value?: string): number {
  if (!value || value.length < 4) return 0;
  const year = Number(value.slice(0, 4));
  return Number.isFinite(year) ? year : 0;
}

function normalizeGenres(input?: string[] | string): string[] {
  if (Array.isArray(input)) return input;
  if (typeof input === "string") {
    return input
      .split(",")
      .map((genre) => genre.trim())
      .filter(Boolean);
  }

  return [];
}

function parseMovieboxId(movieId: string): string {
  return movieId.replace("moviebox-", "");
}

function normalizeBaseUrl(url?: string): string {
  const candidate = (url ?? "").trim() || DEFAULT_MOVIEBOX_BASE_URL;
  return candidate.endsWith("/") ? candidate.slice(0, -1) : candidate;
}

function tryParseJsonScriptTag(html: string): Record<string, unknown> | null {
  const match = html.match(/<script\s+type=["']application\/json["']>([\s\S]*?)<\/script>/i);
  if (!match?.[1]) {
    return null;
  }

  try {
    const data = JSON.parse(match[1]) as unknown;
    if (!Array.isArray(data)) {
      return null;
    }

    const firstObjectEntry = data.find((entry) => typeof entry === "object" && entry !== null && !Array.isArray(entry));
    if (!firstObjectEntry || typeof firstObjectEntry !== "object") {
      return null;
    }

    const resolved = Object.create(null) as Record<string, unknown>;
    for (const [key, index] of Object.entries(firstObjectEntry as Record<string, unknown>)) {
      if (typeof index === "number") {
        resolved[key] = data[index];
      }
    }

    return resolved;
  } catch {
    return null;
  }
}

export class MovieboxMovieProvider implements MovieProvider {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly cookieJar = new Map<string, string>();
  private cookiesInitialized = false;
  private readonly movieMetaById = new Map<string, MovieboxResolvedMeta>();
  private readonly movieById = new Map<string, Movie>();

  constructor() {
    this.baseUrl = normalizeBaseUrl(process.env.MOVIE_PROVIDER_BASE_URL);
    const host = new URL(this.baseUrl).host;

    this.defaultHeaders = {
      "Accept": "application/json",
      "Accept-Language": "en-US,en;q=0.5",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
      "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
      "Referer": `${this.baseUrl}/`,
      "Host": host,
    };
  }

  private getCookieHeader(): string | undefined {
    if (this.cookieJar.size === 0) {
      return undefined;
    }

    return Array.from(this.cookieJar.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }

  private ingestSetCookies(response: Response): void {
    const headersWithGetSetCookie = response.headers as Headers & { getSetCookie?: () => string[] };
    const setCookies = typeof headersWithGetSetCookie.getSetCookie === "function" ? headersWithGetSetCookie.getSetCookie() : [];

    for (const line of setCookies) {
      const firstPart = line.split(";", 1)[0];
      const separator = firstPart.indexOf("=");
      if (separator <= 0) continue;

      const name = firstPart.slice(0, separator).trim();
      const value = firstPart.slice(separator + 1).trim();
      if (!name || !value) continue;
      this.cookieJar.set(name, value);
    }
  }

  private async initializeCookies(): Promise<void> {
    if (this.cookiesInitialized) {
      return;
    }

    const url = `${this.baseUrl}/wefeed-h5-bff/app/get-latest-app-pkgs?app_name=moviebox`;
    const response = await fetch(url, {
      method: "GET",
      headers: this.defaultHeaders,
    });

    this.ingestSetCookies(response);
    this.cookiesInitialized = true;
  }

  private async requestApi<T>(path: string, options?: { method?: "GET" | "POST"; query?: Record<string, string | number | undefined>; body?: Record<string, unknown>; headers?: Record<string, string> }): Promise<T> {
    await this.initializeCookies();

    const method = options?.method ?? "GET";
    const url = new URL(`${this.baseUrl}${path}`);

    for (const [key, value] of Object.entries(options?.query ?? {})) {
      if (value !== undefined && value !== null && String(value).length > 0) {
        url.searchParams.set(key, String(value));
      }
    }

    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...(options?.headers ?? {}),
    };

    const cookieHeader = this.getCookieHeader();
    if (cookieHeader) {
      headers.Cookie = cookieHeader;
    }

    let body: string | undefined;
    if (method === "POST") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options?.body ?? {});
    }

    const response = await fetch(url.toString(), { method, headers, body });
    this.ingestSetCookies(response);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Moviebox request failed (${response.status}): ${text}`);
    }

    const payload = (await response.json()) as MovieboxEnvelope<T>;
    if (payload.code !== 0 || payload.message !== "ok" || payload.data === undefined) {
      throw new Error(`Moviebox API returned unsuccessful payload for ${path}`);
    }

    return payload.data;
  }

  private mapSearchItemToMovie(item: MovieboxSearchItem): Movie {
    const id = `moviebox-${item.subjectId}`;
    const movie: Movie = {
      id,
      title: item.title ?? "Unknown",
      year: toYear(item.releaseDate),
      overview: item.description ?? "",
      posterUrl: item.cover?.url ?? "https://via.placeholder.com/500x750?text=No+Poster",
      genres: normalizeGenres(item.genre),
      rating: typeof item.imdbRatingValue === "number" ? Number(item.imdbRatingValue.toFixed(1)) : undefined,
      externalIds: {
        provider: item.subjectId,
        movieboxSubjectId: item.subjectId,
        movieboxDetailPath: item.detailPath,
      },
    };

    this.movieMetaById.set(id, {
      subjectId: item.subjectId,
      detailPath: item.detailPath,
      trailerUrl: item.trailer ?? undefined,
    });
    this.movieById.set(id, movie);

    return movie;
  }

  private getMeta(movieId: string): MovieboxResolvedMeta {
    const cached = this.movieMetaById.get(movieId);
    if (cached) {
      return cached;
    }

    return { subjectId: parseMovieboxId(movieId) };
  }

  async searchMovies(query: string, filters?: SearchFilters): Promise<Movie[]> {
    const data = await this.requestApi<MovieboxSearchData>("/wefeed-h5-bff/web/subject/search", {
      method: "POST",
      body: {
        keyword: query,
        page: 1,
        perPage: 24,
        subjectType: 1,
      },
    });

    let movies = (data.items ?? [])
      .filter((item) => item.subjectType === 1)
      .map((item) => this.mapSearchItemToMovie(item));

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
      const selectedGenres = new Set(filters.genres.map((entry) => entry.toLowerCase()));
      movies = movies.filter((movie) => movie.genres.some((entry) => selectedGenres.has(entry.toLowerCase())));
    }

    return movies.slice(0, 20);
  }

  async getMovieDetails(movieId: string): Promise<Movie | null> {
    return this.movieById.get(movieId) ?? null;
  }

  async getTrailer(movieId: string): Promise<Trailer | null> {
    const meta = this.getMeta(movieId);

    if (meta.trailerUrl) {
      return {
        platform: "other",
        videoId: meta.subjectId,
        embedUrl: meta.trailerUrl,
        watchUrl: meta.trailerUrl,
      };
    }

    if (!meta.detailPath) {
      return null;
    }

    const detailUrl = `${this.baseUrl}/detail/${meta.detailPath}?id=${meta.subjectId}`;
    const response = await fetch(detailUrl, {
      method: "GET",
      headers: this.defaultHeaders,
    });

    if (!response.ok) {
      return null;
    }

    const html = await response.text();
    const parsed = tryParseJsonScriptTag(html);
    const subject = (parsed?.resData as Record<string, unknown> | undefined)?.subject as Record<string, unknown> | undefined;
    const trailer = subject?.trailer as Record<string, unknown> | undefined;
    const videoAddress = trailer?.videoAddress as Record<string, unknown> | undefined;
    const trailerUrl = typeof videoAddress?.url === "string" ? videoAddress.url : undefined;

    if (!trailerUrl) {
      return null;
    }

    return {
      platform: "other",
      videoId: meta.subjectId,
      embedUrl: trailerUrl,
      watchUrl: trailerUrl,
    };
  }

  async getReviews(movieId: string): Promise<ReviewSummary | null> {
    const meta = this.getMeta(movieId);
    if (!meta.detailPath) {
      return null;
    }

    const detailUrl = `${this.baseUrl}/detail/${meta.detailPath}?id=${meta.subjectId}`;
    const response = await fetch(detailUrl, {
      method: "GET",
      headers: this.defaultHeaders,
    });

    if (!response.ok) {
      return null;
    }

    const html = await response.text();
    const parsed = tryParseJsonScriptTag(html);
    const postList = (parsed?.resData as Record<string, unknown> | undefined)?.postList as Record<string, unknown> | undefined;
    const items = Array.isArray(postList?.items) ? (postList.items as Array<Record<string, unknown>>) : [];

    if (items.length === 0) {
      return null;
    }

    const highlights = items
      .slice(0, 3)
      .map((item) => (typeof item.content === "string" ? item.content.trim().replace(/\s+/g, " ").slice(0, 140) : ""))
      .filter(Boolean);

    const sources = items
      .slice(0, 3)
      .map((item) => {
        const user = item.user as Record<string, unknown> | null | undefined;
        return typeof user?.nickname === "string" ? user.nickname : "Moviebox User";
      })
      .filter(Boolean);

    if (highlights.length === 0) {
      return null;
    }

    return {
      score: 7.5,
      sentiment: "mixed",
      highlights,
      sources,
    };
  }

  async getAvailability(movieId: string): Promise<AvailabilityOption[]> {
    const meta = this.getMeta(movieId);
    if (!meta.detailPath) {
      return [];
    }

    const data = await this.requestApi<MovieboxDownloadData>("/wefeed-h5-bff/web/subject/download", {
      method: "GET",
      query: {
        subjectId: meta.subjectId,
        se: 1,
        ep: 1,
      },
      headers: {
        Referer: `${this.baseUrl}/movies/${meta.detailPath}`,
      },
    });

    return (data.downloads ?? [])
      .filter((entry) => typeof entry.url === "string" && entry.url.length > 0)
      .map((entry) => ({
        providerName: "Moviebox",
        type: "download" as const,
        url: entry.url!,
        quality: typeof entry.resolution === "number" ? `${entry.resolution}p` : undefined,
        verified: false,
      }));
  }
}
