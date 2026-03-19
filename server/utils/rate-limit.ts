import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const localBuckets = new Map<string, Bucket>();
let upstashRatelimit: Ratelimit | null = null;

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  source: "upstash" | "memory";
}

function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }

  const realIp = request.headers.get("x-real-ip");
  return realIp ?? "unknown";
}

function getUpstashRatelimit(limit: number, windowMs: number): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  if (!upstashRatelimit) {
    const redis = new Redis({ url, token });
    upstashRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, `${Math.ceil(windowMs / 1000)} s`),
      analytics: false,
      timeout: 3000,
    });
  }

  return upstashRatelimit;
}

async function checkUpstashRateLimit(request: NextRequest, options: RateLimitOptions): Promise<RateLimitResult | null> {
  const ratelimit = getUpstashRatelimit(options.limit, options.windowMs);
  if (!ratelimit) {
    return null;
  }

  const client = getClientIdentifier(request);
  const identifier = `${options.key}:${client}`;
  const result = await ratelimit.limit(identifier);

  return {
    allowed: result.success,
    remaining: Math.max(0, result.remaining),
    retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    source: "upstash",
  };
}

function checkMemoryRateLimit(request: NextRequest, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const client = getClientIdentifier(request);
  const bucketKey = `${options.key}:${client}`;
  const existing = localBuckets.get(bucketKey);

  if (!existing || now >= existing.resetAt) {
    localBuckets.set(bucketKey, {
      count: 1,
      resetAt: now + options.windowMs,
    });

    return {
      allowed: true,
      remaining: options.limit - 1,
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
      source: "memory",
    };
  }

  if (existing.count >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      source: "memory",
    };
  }

  existing.count += 1;
  localBuckets.set(bucketKey, existing);

  return {
    allowed: true,
    remaining: options.limit - existing.count,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    source: "memory",
  };
}

export async function checkRateLimit(request: NextRequest, options: RateLimitOptions): Promise<RateLimitResult> {
  const distributed = await checkUpstashRateLimit(request, options);
  if (distributed) {
    return distributed;
  }

  return checkMemoryRateLimit(request, options);
}
