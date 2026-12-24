export type RateLimitCheck = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export type RateLimiter = {
  check: (key: string, now?: number) => RateLimitCheck;
  recordFailure: (key: string, now?: number) => RateLimitCheck;
  reset: (key: string) => void;
};

export function createRateLimiter({
  maxAttempts,
  windowMs,
  maxKeys = 1000,
}: {
  maxAttempts: number;
  windowMs: number;
  maxKeys?: number;
}): RateLimiter {
  const attempts = new Map<string, number[]>();

  function prune(key: string, now: number): number[] {
    const cutoff = now - windowMs;
    const existing = attempts.get(key);
    if (!existing) return [];
    const recent = existing.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      attempts.delete(key);
    } else {
      attempts.set(key, recent);
    }
    return recent;
  }

  function evictIfNeeded(now: number) {
    if (attempts.size < maxKeys) return;
    const cutoff = now - windowMs;
    for (const [k, list] of attempts.entries()) {
      const recent = list.filter((ts) => ts > cutoff);
      if (recent.length === 0) {
        attempts.delete(k);
      } else {
        attempts.set(k, recent);
      }
    }
    while (attempts.size >= maxKeys) {
      const oldestKey = attempts.keys().next().value;
      if (oldestKey === undefined) break;
      attempts.delete(oldestKey);
    }
  }

  function evaluate(recent: number[], now: number): RateLimitCheck {
    if (recent.length < maxAttempts) {
      return { allowed: true, retryAfterSeconds: 0 };
    }
    const oldestInWindow = recent[0] ?? now;
    const retryAfterMs = Math.max(0, oldestInWindow + windowMs - now);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  return {
    check(key: string, now = Date.now()): RateLimitCheck {
      return evaluate(prune(key, now), now);
    },
    recordFailure(key: string, now = Date.now()): RateLimitCheck {
      const recent = prune(key, now);
      if (recent.length === 0) {
        evictIfNeeded(now);
      }
      recent.push(now);
      attempts.set(key, recent);
      return evaluate(recent, now);
    },
    reset(key: string) {
      attempts.delete(key);
    },
  };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export const adminLoginRateLimiter = createRateLimiter({
  maxAttempts: 10,
  windowMs: 15 * 60 * 1000,
  maxKeys: 1000,
});
