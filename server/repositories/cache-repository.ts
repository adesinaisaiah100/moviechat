import { nowIso, readDatabase, updateDatabase } from "@/server/database/client";
import { getSupabaseClient, isSupabaseConfigured } from "@/server/database/supabase";

export async function getCached<T>(cacheKey: string): Promise<T | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("provider_cache")
      .select("response_json,expires_at,status,updated_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return null;
    }

    if (new Date(data.expires_at).getTime() < Date.now()) {
      await supabase
        .from("provider_cache")
        .update({ status: "stale", updated_at: nowIso() })
        .eq("cache_key", cacheKey);

      return null;
    }

    return data.response_json as T;
  }

  return updateDatabase((state) => {
    const item = state.providerCache.find((entry) => entry.cacheKey === cacheKey);
    if (!item) {
      return null;
    }

    if (new Date(item.expiresAt).getTime() < Date.now()) {
      item.status = "stale";
      item.updatedAt = nowIso();
      return null;
    }

    return item.responseJson as T;
  });
}

export async function setCached<T>(params: {
  cacheKey: string;
  source: string;
  ttlMs: number;
  value: T;
}): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const now = nowIso();
    const expiresAt = new Date(Date.now() + params.ttlMs).toISOString();

    const { error } = await supabase.from("provider_cache").upsert(
      {
        cache_key: params.cacheKey,
        source: params.source,
        response_json: params.value,
        status: "success",
        expires_at: expiresAt,
        updated_at: now,
        created_at: now,
      },
      { onConflict: "cache_key" },
    );

    if (error) {
      throw error;
    }

    return;
  }

  await updateDatabase((state) => {
    const now = nowIso();
    const expiresAt = new Date(Date.now() + params.ttlMs).toISOString();
    const existing = state.providerCache.find((item) => item.cacheKey === params.cacheKey);

    if (existing) {
      existing.source = params.source;
      existing.responseJson = params.value;
      existing.status = "success";
      existing.expiresAt = expiresAt;
      existing.updatedAt = now;
      return;
    }

    state.providerCache.push({
      id: `cache-${params.cacheKey}`,
      cacheKey: params.cacheKey,
      source: params.source,
      responseJson: params.value,
      status: "success",
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });
  });
}

export function cacheKey(parts: Array<string | number | undefined>): string {
  return parts
    .filter((part): part is string | number => part !== undefined)
    .map((part) => String(part).trim())
    .join("::")
    .toLowerCase();
}

export async function getCacheStats(): Promise<{ hits: number; misses: number; records: number }> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase.from("provider_cache").select("cache_key", { count: "exact", head: true });

    if (error) {
      throw error;
    }

    return { hits: 0, misses: 0, records: count ?? 0 };
  }

  const state = await readDatabase();
  return { hits: 0, misses: 0, records: state.providerCache.length };
}
