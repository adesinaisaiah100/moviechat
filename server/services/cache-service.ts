import { cacheKey, getCached, setCached } from "@/server/repositories/cache-repository";

export interface CacheStats {
  hits: number;
  misses: number;
}

export async function readThroughCache<T>(params: {
  source: string;
  keyParts: Array<string | number | undefined>;
  ttlMs: number;
  loader: () => Promise<T>;
  stats: CacheStats;
}): Promise<T> {
  const key = cacheKey([params.source, ...params.keyParts]);
  const cached = await getCached<T>(key);

  if (cached !== null) {
    params.stats.hits += 1;
    return cached;
  }

  params.stats.misses += 1;
  const loaded = await params.loader();
  await setCached({
    cacheKey: key,
    source: params.source,
    ttlMs: params.ttlMs,
    value: loaded,
  });

  return loaded;
}
