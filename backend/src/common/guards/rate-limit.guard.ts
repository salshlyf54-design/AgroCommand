import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface RateLimitWindow {
  timestamps: number[];
}

export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, RateLimitWindow>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  consume(key: string, now = Date.now()) {
    const cutoff = now - this.windowMs;
    const entry = this.buckets.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= this.maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, entry);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSec,
      };
    }

    entry.timestamps.push(now);
    this.buckets.set(key, entry);
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - entry.timestamps.length),
      retryAfterSec: 0,
    };
  }

  reset() {
    this.buckets.clear();
  }
}

/**
 * Protects POST /api/v1/auth/login against brute-force credential stuffing attacks.
 * Emits standard X-RateLimit-* headers and responds with 429 Too Many Requests when exceeded.
 */
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly limiter: SlidingWindowLimiter;

  constructor() {
    const maxAttempts = Number(process.env.AUTH_RATE_LIMIT_MAX || 12);
    const windowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 60_000);
    this.limiter = new SlidingWindowLimiter(maxAttempts, windowMs);
  }

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const email = String((req.body as any)?.email || 'anonymous').trim().toLowerCase();
    const key = `login:${ip}:${email}`;

    const result = this.limiter.consume(key);
    res.setHeader('X-RateLimit-Limit', String(result.limit));
    res.setHeader('X-RateLimit-Remaining', String(result.remaining));

    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      throw new HttpException(
        'تم تجاوز الحد المسموح لمحاولات تسجيل الدخول لحماية الحساب. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  resetForTests() {
    this.limiter.reset();
  }
}
