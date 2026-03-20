import { z } from "zod";

export const intentSchema = z.enum([
  "movie_search",
  "movie_details",
  "movie_compare",
  "save_movie",
  "show_library",
  "recommendation",
  "unknown",
]);

export const uiBlockTypeSchema = z.enum([
  "movie_list",
  "movie_highlight",
  "review_summary",
  "provider_options",
  "action_row",
]);

export const movieSchema = z.object({
  id: z.string(),
  title: z.string(),
  year: z.number().int(),
  overview: z.string(),
  posterUrl: z.string().url(),
  backdropUrl: z.string().url().optional(),
  genres: z.array(z.string()),
  runtimeMinutes: z.number().int().optional(),
  rating: z.number().min(0).max(10).optional(),
  externalIds: z.record(z.string(), z.string().optional()),
});

export const trailerSchema = z.object({
  platform: z.enum(["youtube", "other"]),
  videoId: z.string(),
  embedUrl: z.string().url(),
  watchUrl: z.string().url().optional(),
  shortUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
});

export const reviewSummarySchema = z.object({
  score: z.number().min(0).max(10),
  sentiment: z.enum(["positive", "mixed", "negative"]),
  highlights: z.array(z.string()),
  sources: z.array(z.string()),
});

export const availabilityOptionSchema = z.object({
  providerName: z.string(),
  type: z.enum(["stream", "rent", "buy", "download"]),
  url: z.string().url(),
  quality: z.string().optional(),
  verified: z.boolean(),
});

export const uiBlockSchema = z.object({
  id: z.string(),
  type: uiBlockTypeSchema,
  title: z.string().optional(),
  payload: z.record(z.string(), z.unknown()),
});

export const chatActionSchema = z.object({
  label: z.string(),
  action: z.enum(["watch_trailer", "save_movie", "open_provider", "show_details"]),
  movieId: z.string().optional(),
  url: z.string().url().optional(),
});

export const chatMetaSchema = z.object({
  requestId: z.string(),
  durationMs: z.number().int().nonnegative(),
  source: z.enum(["mock", "provider"]),
  sessionId: z.string().optional(),
  cache: z.object({
    hits: z.number().int().nonnegative(),
    misses: z.number().int().nonnegative(),
  }),
});

export const chatRequestSchema = z.object({
  prompt: z.string().min(1, "prompt is required"),
  sessionId: z.string().optional(),
});

export const chatResponseSchema = z.object({
  message: z.string(),
  intent: intentSchema,
  movies: z.array(movieSchema),
  trailers: z.array(trailerSchema).optional(),
  reviews: z.array(reviewSummarySchema).optional(),
  availability: z.array(availabilityOptionSchema).optional(),
  uiBlocks: z.array(uiBlockSchema),
  actions: z.array(chatActionSchema),
  followUps: z.array(z.string()),
  meta: chatMetaSchema,
});

export type ChatRequestSchema = z.infer<typeof chatRequestSchema>;
export type ChatResponseSchema = z.infer<typeof chatResponseSchema>;
