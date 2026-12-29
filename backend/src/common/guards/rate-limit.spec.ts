import { SlidingWindowLimiter } from './rate-limit.guard';

describe('SlidingWindowLimiter (Brute-Force Rate Limiting)', () => {
  it('allows requests up to the limit, blocks excess with retryAfter, and recovers after window expires', () => {
    const limiter = new SlidingWindowLimiter(3, 60_000);
    const t0 = 1_000_000;

    expect(limiter.consume('login:127.0.0.1:a@b.c', t0).allowed).toBe(true);
    expect(limiter.consume('login:127.0.0.1:a@b.c', t0 + 100).allowed).toBe(true);
    const third = limiter.consume('login:127.0.0.1:a@b.c', t0 + 200);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);

    const blocked = limiter.consume('login:127.0.0.1:a@b.c', t0 + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(59);

    // Different email bucket stays unaffected
    expect(limiter.consume('login:127.0.0.1:other@b.c', t0 + 300).allowed).toBe(true);

    // After sliding window passes, original key is allowed again
    expect(limiter.consume('login:127.0.0.1:a@b.c', t0 + 61_000).allowed).toBe(true);
  });
});
