/**
 * Memory-bounded sliding-window rate limiter for API routes.
 *
 * Uses per-bucket Maps with a hard key cap (MAX_KEYS_PER_BUCKET) and oldest-key
 * eviction so IP-rotation / key-flooding attacks cannot exhaust Node.js memory.
 */

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const MAX_KEYS_PER_BUCKET = 10_000;
const buckets = new Map<string, Map<string, number[]>>();

function getBucket(name: string): Map<string, number[]> {
  let bucket = buckets.get(name);
  if (!bucket) {
    bucket = new Map();
    buckets.set(name, bucket);
  }
  return bucket;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  return forwarded || realIp || 'unknown';
}

export function checkRateLimit(
  bucketName: string,
  key: string,
  config: RateLimitConfig,
  now = Date.now(),
): RateLimitResult {
  const bucket = getBucket(bucketName);
  const recent = (bucket.get(key) ?? []).filter((at) => now - at < config.windowMs);

  if (recent.length >= config.limit) {
    bucket.set(key, recent);
    const oldest = recent[0] ?? now;
    const resetAt = oldest + config.windowMs;
    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  recent.push(now);
  if (!bucket.has(key) && bucket.size >= MAX_KEYS_PER_BUCKET) {
    const oldestKey = bucket.keys().next().value;
    if (oldestKey !== undefined) bucket.delete(oldestKey);
  }
  bucket.set(key, recent);

  const oldest = recent[0] ?? now;
  const resetAt = oldest + config.windowMs;
  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - recent.length),
    resetAt,
    retryAfterSeconds: 0,
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers['Retry-After'] = String(result.retryAfterSeconds);
  }
  return headers;
}

export function clearRateLimits(bucketName?: string): void {
  if (bucketName) {
    buckets.delete(bucketName);
    return;
  }
  buckets.clear();
}
