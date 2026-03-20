import { runOpenRouterToolLoop, isOpenRouterConfigured } from "@/server/llm/openrouter";
import { classifyIntent } from "@/server/orchestrator/intent";
import { normalizeOrchestrationResult } from "@/server/orchestrator/normalize";
import { buildToolPlan } from "@/server/orchestrator/tool-plan";
import type { MovieProvider } from "@/server/providers/types";
import { searchYouTubeTrailers } from "@/server/providers/youtube-scrape-provider";
import { chatResponseSchema, type ChatResponseSchema } from "@/server/schemas/chat";
import { readThroughCache, type CacheStats } from "@/server/services/cache-service";
import { getLibrary } from "@/server/services/library-service";
import { withRetry, withTimeout } from "@/server/utils/resilience";
import type { Trailer } from "@/types/domain";

interface OrchestratorResult {
  payload: ChatResponseSchema;
  planSteps: string[];
  cacheStats: CacheStats;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

async function executeDeterministicPlan(params: {
  provider: MovieProvider;
  query: string;
  filters: { minRating?: number; maxRating?: number; yearFrom?: number; yearTo?: number };
  planSteps: string[];
  cacheStats: CacheStats;
}): Promise<{
  movies: Awaited<ReturnType<MovieProvider["searchMovies"]>>;
  trailers: Trailer[];
  trailer: Awaited<ReturnType<MovieProvider["getTrailer"]>>;
  review: Awaited<ReturnType<MovieProvider["getReviews"]>>;
  availability: Awaited<ReturnType<MovieProvider["getAvailability"]>>;
}> {
  let movies = [] as Awaited<ReturnType<MovieProvider["searchMovies"]>>;
  let trailers = [] as Trailer[];
  let trailer = null as Awaited<ReturnType<MovieProvider["getTrailer"]>>;
  let review = null as Awaited<ReturnType<MovieProvider["getReviews"]>>;
  let availability = [] as Awaited<ReturnType<MovieProvider["getAvailability"]>>;

  if (params.planSteps.includes("search_movies")) {
    movies = await withRetry(
      () =>
        readThroughCache({
          source: "search_movies",
          keyParts: [params.query, params.filters.minRating, params.filters.maxRating, params.filters.yearFrom, params.filters.yearTo],
          ttlMs: 1000 * 60 * 10,
          stats: params.cacheStats,
          loader: () => withTimeout(() => params.provider.searchMovies(params.query, params.filters), 3500),
        }),
      2,
      120,
    );
  }

  const primaryMovie = movies[0];

  if (primaryMovie && params.planSteps.includes("get_trailer")) {
    trailers = await withRetry(() =>
      readThroughCache({
        source: "search_youtube_trailers",
        keyParts: [primaryMovie.id, primaryMovie.title, primaryMovie.year, "top3"],
        ttlMs: 1000 * 60 * 30,
        stats: params.cacheStats,
        loader: () =>
          withTimeout(() => searchYouTubeTrailers({ query: `${primaryMovie.title} ${primaryMovie.year} official trailer`, limit: 3 }), 3500),
      }),
    );

    trailer = trailers[0] ?? null;

    if (!trailer) {
    trailer = await withRetry(() =>
      readThroughCache({
        source: "get_trailer",
        keyParts: [primaryMovie.id],
        ttlMs: 1000 * 60 * 60,
        stats: params.cacheStats,
        loader: () => withTimeout(() => params.provider.getTrailer(primaryMovie.id), 2500),
      }),
    );
      trailers = trailer ? [trailer] : [];
    }
  }

  if (primaryMovie && params.planSteps.includes("get_reviews")) {
    review = await withRetry(() =>
      readThroughCache({
        source: "get_reviews",
        keyParts: [primaryMovie.id],
        ttlMs: 1000 * 60 * 30,
        stats: params.cacheStats,
        loader: () => withTimeout(() => params.provider.getReviews(primaryMovie.id), 2500),
      }),
    );
  }

  if (primaryMovie && params.planSteps.includes("get_availability")) {
    availability = await withRetry(() =>
      readThroughCache({
        source: "get_availability",
        keyParts: [primaryMovie.id],
        ttlMs: 1000 * 60 * 5,
        stats: params.cacheStats,
        loader: () => withTimeout(() => params.provider.getAvailability(primaryMovie.id), 2500),
      }),
    );
  }

  return { movies, trailers, trailer, review, availability };
}

export async function runChatOrchestrator(
  provider: MovieProvider,
  prompt: string,
  requestId: string,
  durationMs: number,
  userId: string,
  sessionId: string,
): Promise<OrchestratorResult> {
  const intentContext = classifyIntent(prompt);
  const deterministicPlan = buildToolPlan(intentContext.intent);
  const cacheStats: CacheStats = { hits: 0, misses: 0 };

  let movies = [] as Awaited<ReturnType<MovieProvider["searchMovies"]>>;
  let trailers = [] as Trailer[];
  let trailer = null as Awaited<ReturnType<MovieProvider["getTrailer"]>>;
  let review = null as Awaited<ReturnType<MovieProvider["getReviews"]>>;
  let availability = [] as Awaited<ReturnType<MovieProvider["getAvailability"]>>;
  let libraryMovies = [] as Awaited<ReturnType<typeof getLibrary>>;
  let assistantMessage = "";
  let planSteps: string[] = [...deterministicPlan.steps];

  try {
    if (isOpenRouterConfigured()) {
      const openRouter = await runOpenRouterToolLoop({
        prompt,
        tools: [
          {
            type: "function",
            function: {
              name: "search_movies",
              description: "Search movies by query and optional filters.",
              parameters: {
                type: "object",
                properties: {
                  query: { type: "string" },
                  minRating: { type: "number" },
                  maxRating: { type: "number" },
                  yearFrom: { type: "number" },
                  yearTo: { type: "number" },
                },
              },
            },
          },
          {
            type: "function",
            function: {
              name: "get_trailer",
              description: "Get trailer for a movie id. Uses first search result if omitted.",
              parameters: {
                type: "object",
                properties: { movieId: { type: "string" } },
              },
            },
          },
          {
            type: "function",
            function: {
              name: "get_reviews",
              description: "Get review summary for a movie id.",
              parameters: {
                type: "object",
                properties: { movieId: { type: "string" } },
              },
            },
          },
          {
            type: "function",
            function: {
              name: "get_availability",
              description: "Get availability options for a movie id.",
              parameters: {
                type: "object",
                properties: { movieId: { type: "string" } },
              },
            },
          },
          {
            type: "function",
            function: {
              name: "get_library",
              description: "Get saved movies from the user library.",
              parameters: {
                type: "object",
                properties: {},
              },
            },
          },
        ],
        executeTool: async (name, args) => {
          if (name === "search_movies") {
            const query = (args.query as string) || intentContext.query;
            const toolFilters = {
              minRating: asNumber(args.minRating) ?? intentContext.filters.minRating,
              maxRating: asNumber(args.maxRating) ?? intentContext.filters.maxRating,
              yearFrom: asNumber(args.yearFrom) ?? intentContext.filters.yearFrom,
              yearTo: asNumber(args.yearTo) ?? intentContext.filters.yearTo,
            };

            movies = await readThroughCache({
              source: "search_movies",
              keyParts: [query, toolFilters.minRating, toolFilters.maxRating, toolFilters.yearFrom, toolFilters.yearTo],
              ttlMs: 1000 * 60 * 10,
              stats: cacheStats,
              loader: () => provider.searchMovies(query, toolFilters),
            });

            return {
              count: movies.length,
              movies: movies.slice(0, 6).map((movie) => ({ id: movie.id, title: movie.title, year: movie.year, rating: movie.rating })),
            };
          }

          const selectedMovieId = (args.movieId as string) || movies[0]?.id;
          if (!selectedMovieId && name !== "get_library") {
            return { error: "No movieId available" };
          }

          if (name === "get_trailer") {
            const selectedMovie = movies.find((item) => item.id === selectedMovieId) ?? movies[0];

            trailers =
              selectedMovie
                ? await readThroughCache({
                    source: "search_youtube_trailers",
                    keyParts: [selectedMovie.id, selectedMovie.title, selectedMovie.year, "top3"],
                    ttlMs: 1000 * 60 * 30,
                    stats: cacheStats,
                    loader: () =>
                      searchYouTubeTrailers({
                        query: `${selectedMovie.title} ${selectedMovie.year} official trailer`,
                        limit: 3,
                      }),
                  })
                : [];

            trailer = trailers[0] ?? null;
            if (!trailer) {
              trailer = await readThroughCache({
                source: "get_trailer",
                keyParts: [selectedMovieId],
                ttlMs: 1000 * 60 * 60,
                stats: cacheStats,
                loader: () => provider.getTrailer(selectedMovieId!),
              });
              trailers = trailer ? [trailer] : [];
            }

            return trailers.length > 0 ? { count: trailers.length, trailers } : { message: "No trailer found" };
          }

          if (name === "get_reviews") {
            review = await readThroughCache({
              source: "get_reviews",
              keyParts: [selectedMovieId],
              ttlMs: 1000 * 60 * 30,
              stats: cacheStats,
              loader: () => provider.getReviews(selectedMovieId!),
            });
            return review ?? { message: "No review found" };
          }

          if (name === "get_availability") {
            availability = await readThroughCache({
              source: "get_availability",
              keyParts: [selectedMovieId],
              ttlMs: 1000 * 60 * 5,
              stats: cacheStats,
              loader: () => provider.getAvailability(selectedMovieId!),
            });
            return { count: availability.length, options: availability };
          }

          if (name === "get_library") {
            libraryMovies = await getLibrary(userId);
            return { count: libraryMovies.length, movies: libraryMovies.map((movie) => ({ id: movie.id, title: movie.title })) };
          }

          return { error: "Unknown tool" };
        },
      });

      assistantMessage = openRouter.assistantMessage;
      if (openRouter.calledTools.length > 0) {
        planSteps = Array.from(new Set(openRouter.calledTools));
      }
    } else {
      const deterministic = await executeDeterministicPlan({
        provider,
        query: intentContext.query,
        filters: intentContext.filters,
        planSteps: deterministicPlan.steps,
        cacheStats,
      });
      movies = deterministic.movies;
      trailers = deterministic.trailers;
      trailer = deterministic.trailer;
      review = deterministic.review;
      availability = deterministic.availability;
    }
  } catch {
    const fallback = chatResponseSchema.parse({
      message: "I hit an orchestration issue while fetching results. Please retry in a moment.",
      intent: intentContext.intent,
      movies: [],
      uiBlocks: [],
      actions: [],
      followUps: ["Try again", "Search with a simpler prompt"],
      meta: {
        requestId,
        durationMs,
        source: isOpenRouterConfigured() ? "provider" : "mock",
        sessionId,
        cache: cacheStats,
      },
    });

    return {
      payload: fallback,
      planSteps,
      cacheStats,
    };
  }

  const normalized = normalizeOrchestrationResult({
    intent: intentContext.intent,
    movies,
    trailer,
    review,
    availability,
    minRating: intentContext.filters.minRating,
    maxRating: intentContext.filters.maxRating,
  });

  if (intentContext.intent === "show_library" || planSteps.includes("get_library")) {
    const moviesToReturn = libraryMovies.length > 0 ? libraryMovies : await getLibrary(userId);

    const libraryPayload = chatResponseSchema.parse({
      message:
        moviesToReturn.length > 0
          ? `You currently have ${moviesToReturn.length} saved movie${moviesToReturn.length > 1 ? "s" : ""}.`
          : "Your saved library is empty right now. Save a movie from search results to build it.",
      intent: "show_library",
      movies: moviesToReturn,
      uiBlocks: [
        {
          id: "block-library",
          type: moviesToReturn.length > 0 ? "movie_list" : "action_row",
          title: "Library",
          payload: moviesToReturn.length > 0 ? { movieIds: moviesToReturn.map((movie) => movie.id) } : { state: "empty" },
        },
      ],
      actions: [],
      followUps: ["Find me thrillers", "Recommend a mystery movie"],
      meta: {
        requestId,
        durationMs,
        source: isOpenRouterConfigured() ? "provider" : "mock",
        sessionId,
        cache: cacheStats,
      },
    });

    return {
      payload: libraryPayload,
      planSteps,
      cacheStats,
    };
  }

  const primaryMovie = normalized.movies[0];

  const payload: ChatResponseSchema = {
    message:
      assistantMessage ||
      (normalized.movies.length > 0
        ? `I found ${normalized.movies.length} movie${normalized.movies.length > 1 ? "s" : ""} for this request.`
        : "I could not find a strong match yet, try refining the prompt."),
    intent: normalized.intent,
    movies: normalized.movies,
    trailers: trailers.length > 0 ? trailers : normalized.trailer ? [normalized.trailer] : undefined,
    reviews: normalized.review ? [normalized.review] : undefined,
    availability: normalized.availability.length > 0 ? normalized.availability : undefined,
    uiBlocks: [
      {
        id: "block-movie-list",
        type: "movie_list",
        title: "Top Matches",
        payload: { movieIds: normalized.movies.map((movie) => movie.id) },
      },
      ...(normalized.review
        ? [
            {
              id: "block-review-summary",
              type: "review_summary" as const,
              title: "Review Summary",
              payload: { hasReview: true },
            },
          ]
        : []),
      ...(primaryMovie && (trailers[0]?.watchUrl ?? normalized.trailer?.watchUrl)
        ? [
            {
              id: "block-provider-options",
              type: "provider_options" as const,
              title: "Trailer Links",
              payload: { source: "youtube" },
            },
          ]
        : []),
      {
        id: "block-actions",
        type: "action_row",
        title: "Actions",
        payload: { count: 2 },
      },
    ],
    actions: [
      ...normalized.movies.slice(0, 1).map((movie) => ({
        label: `Save ${movie.title}`,
        action: "save_movie" as const,
        movieId: movie.id,
      })),
      ...(primaryMovie && normalized.trailer
        ? [
            {
              label: `Watch trailer: ${primaryMovie.title}`,
              action: "watch_trailer" as const,
              movieId: primaryMovie.id,
              url: normalized.trailer.embedUrl,
            },
          ]
        : []),
      ...(primaryMovie && (trailers[0]?.watchUrl ?? normalized.trailer?.watchUrl)
        ? [
            {
              label: `Watch on YouTube: ${primaryMovie.title}`,
              action: "open_provider" as const,
              movieId: primaryMovie.id,
              url: trailers[0]?.watchUrl ?? normalized.trailer?.watchUrl,
            },
          ]
        : []),
    ],
    followUps: ["Show trailer", "Save first movie", "Find similar picks"],
    meta: {
      requestId,
      durationMs,
      source: isOpenRouterConfigured() ? "provider" : "mock",
      sessionId,
      cache: cacheStats,
    },
  };

  return {
    payload: chatResponseSchema.parse(payload),
    planSteps,
    cacheStats,
  };
}
