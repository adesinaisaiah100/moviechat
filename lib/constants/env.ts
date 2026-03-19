import { z } from "zod";

export function getMissingEnvVars(env: NodeJS.ProcessEnv): string[] {
  const missing: string[] = [];
  const hasSupabaseUrl = Boolean(env.SUPABASE_URL);
  const hasSupabaseKey = Boolean(env.SUPABASE_SERVICE_ROLE_KEY);
  const hasPublicSupabaseUrl = Boolean(env.NEXT_PUBLIC_SUPABASE_URL);
  const hasPublicSupabaseAnon = Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const hasOpenRouterKey = Boolean(env.OPENROUTER_API_KEY);
  const hasOpenRouterModel = Boolean(env.OPENROUTER_MODEL);

  if (hasSupabaseUrl && !hasSupabaseKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (hasSupabaseKey && !hasSupabaseUrl) missing.push("SUPABASE_URL");
  if (hasPublicSupabaseUrl && !hasPublicSupabaseAnon) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (hasPublicSupabaseAnon && !hasPublicSupabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (hasOpenRouterKey && !hasOpenRouterModel) missing.push("OPENROUTER_MODEL");
  if (hasOpenRouterModel && !hasOpenRouterKey) missing.push("OPENROUTER_API_KEY");
  if (env.UPSTASH_REDIS_REST_URL && !env.UPSTASH_REDIS_REST_TOKEN) missing.push("UPSTASH_REDIS_REST_TOKEN");
  if (env.UPSTASH_REDIS_REST_TOKEN && !env.UPSTASH_REDIS_REST_URL) missing.push("UPSTASH_REDIS_REST_URL");

  return missing;
}

export function validateServerEnv(env: NodeJS.ProcessEnv): void {
  const missing = getMissingEnvVars(env);
  if (missing.length > 0 && env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

export const optionalEnvSchema = z.object({
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().optional(),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  TMDB_API_KEY: z.string().optional(),
  YOUTUBE_API_KEY: z.string().optional(),
  MOVIE_PROVIDER_API_KEY: z.string().optional(),
  MOVIE_PROVIDER_BASE_URL: z.string().optional(),
  MOVIECHAT_DB_PATH: z.string().optional(),
});
