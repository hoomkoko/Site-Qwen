import Redis from "ioredis";
import { log } from "@/lib/logger";

let _client: Redis | null = null;

/**
 * Returns a lazy-initialized Redis client.
 * Returns null if REDIS_URL is not set (graceful degradation).
 */
export function getRedisClient(): Redis | null {
  if (!process.env.REDIS_URL) return null;

  if (!_client) {
    _client = new Redis(process.env.REDIS_URL, {
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: 3,
      enableReadyCheck: false,
      lazyConnect: true,
    });

    _client.on("error", (err) => {
      log("error", "REDIS_ERROR", { details: { error: String(err) } });
    });
  }

  return _client;
}

/**
 * Simple cache helper — get/set with TTL (seconds).
 * Falls back to null when Redis is unavailable.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const value = await client.get(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // Non-fatal — cache miss is acceptable
  }
}

export async function cacheDelete(key: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.del(key);
  } catch {
    // Non-fatal
  }
}
