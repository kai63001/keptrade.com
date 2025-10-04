interface RateLimitBucket {
  count: number;
  resetTime: number;
}

const rateLimitBuckets = new Map<string, RateLimitBucket>();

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
