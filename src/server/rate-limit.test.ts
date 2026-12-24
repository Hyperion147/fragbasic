import { describe, expect, it } from "vitest";
import { createRateLimiter, extractClientIp } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows attempts under the limit and blocks once maxAttempts failures occur", () => {
    const limiter = createRateLimiter({ maxAttempts: 3, windowMs: 60_000 });
    const t0 = 1_000_000;

    expect(limiter.check("ip:1", t0)).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.recordFailure("ip:1", t0)).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.recordFailure("ip:1", t0 + 1000)).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.recordFailure("ip:1", t0 + 2000)).toEqual({ allowed: false, retryAfterSeconds: 58 });
    expect(limiter.check("ip:1", t0 + 10_000)).toEqual({ allowed: false, retryAfterSeconds: 50 });

    // After the oldest attempt falls outside the sliding window, access is restored.
    expect(limiter.check("ip:1", t0 + 60_001)).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("clears failures on reset", () => {
    const limiter = createRateLimiter({ maxAttempts: 2, windowMs: 60_000 });
    limiter.recordFailure("k", 1000);
    limiter.recordFailure("k", 2000);
    expect(limiter.check("k", 3000).allowed).toBe(false);

    limiter.reset("k");
    expect(limiter.check("k", 3000)).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("bounds stored keys to maxKeys", () => {
    const limiter = createRateLimiter({ maxAttempts: 1, windowMs: 60_000, maxKeys: 2 });
    limiter.recordFailure("a", 1000);
    limiter.recordFailure("b", 2000);
    limiter.recordFailure("c", 3000);

    // Oldest key "a" was evicted to respect maxKeys=2
    expect(limiter.check("a", 4000).allowed).toBe(true);
    expect(limiter.check("b", 4000).allowed).toBe(false);
    expect(limiter.check("c", 4000).allowed).toBe(false);
  });
});

describe("extractClientIp", () => {
  it("prefers first x-forwarded-for address, then x-real-ip, then unknown", () => {
    expect(
      extractClientIp(
        new Request("https://fragbasic.fun/api/admin/login", {
          headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
        }),
      ),
    ).toBe("203.0.113.10");

    expect(
      extractClientIp(
        new Request("https://fragbasic.fun/api/admin/login", {
          headers: { "x-real-ip": "198.51.100.7" },
        }),
      ),
    ).toBe("198.51.100.7");

    expect(
      extractClientIp(new Request("https://fragbasic.fun/api/admin/login")),
    ).toBe("unknown");
  });
});
