interface RateLimitBucket {
  count: number;
  resetTime: number;
}

const rateLimitBuckets = new Map<string, RateLimitBucket>();

/**
 * Determine whether a request for a specific user and key is allowed under the configured rate limit.
 *
 * If no active bucket exists for the given user/key or the current window has expired, a new window is started and the request is allowed. Otherwise the bucket is advanced and the request is denied once the configured limit is reached.
 *
 * @param userId - Identifier for the user or entity being rate limited
 * @param key - Logical key (for example an endpoint or action) used to namespace the rate limit
 * @param limit - Maximum number of allowed requests within the window
 * @param windowMs - Sliding window duration in milliseconds
 * @returns `true` if the request is allowed under the current window, `false` if the rate limit has been reached
 */
export function checkRateLimit(
  userId: string,
  key: string,
  limit: number,
  windowMs: number
): boolean {
  const bucketKey = `${userId}:${key}`;
  const now = Date.now();
  const bucket = rateLimitBuckets.get(bucketKey);

  if (!bucket || now > bucket.resetTime) {
    rateLimitBuckets.set(bucketKey, {
      count: 1,
      resetTime: now + windowMs,
    });
    return true;
  }

  if (bucket.count >= limit) {
    return false;
  }

  bucket.count += 1;
  return true;
}

/**
 * Get the number of remaining requests and the window reset time for a user's key.
 *
 * @returns An object with `remaining` and `resetTime` — `remaining` is the number of requests left in the current window (0 or greater), `resetTime` is the epoch timestamp in milliseconds when the window resets.
 */
export function getRateLimitRemaining(
  userId: string,
  key: string,
  limit: number,
  windowMs: number
): { remaining: number; resetTime: number } {
  const bucketKey = `${userId}:${key}`;
  const now = Date.now();
  const bucket = rateLimitBuckets.get(bucketKey);
  if (!bucket || now > bucket.resetTime) {
    return { remaining: limit, resetTime: now + windowMs };
  }
  return { remaining: Math.max(0, limit - bucket.count), resetTime: bucket.resetTime };
}