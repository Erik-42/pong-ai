/**
 * Rate-limit mémoire par clé (IP / email). Suffisant pour 1 process Node (PM2 fork).
 * En multi-instances, préférer Redis ou limit_req nginx.
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export type RateLimitResult = {
  ok: boolean
  remaining: number
  retryAfterSec: number
}

function readBucket(key: string, windowMs: number): Bucket {
  const now = Date.now()
  const current = buckets.get(key)
  if (!current || now >= current.resetAt) {
    const fresh = { count: 0, resetAt: now + windowMs }
    buckets.set(key, fresh)
    return fresh
  }
  return current
}

/** Vérifie sans incrémenter (ex. avant un login). */
export function rateLimitCheck(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const current = readBucket(key, windowMs)
  if (current.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - Date.now()) / 1000)),
    }
  }
  return {
    ok: true,
    remaining: limit - current.count,
    retryAfterSec: 0,
  }
}

/** Incrémente le compteur (échec login, etc.). */
export function rateLimitHit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const current = readBucket(key, windowMs)
  current.count += 1
  if (current.count > limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - Date.now()) / 1000)),
    }
  }
  return {
    ok: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterSec: 0,
  }
}

/** Compat : check + hit en une fois (APIs hors login). */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const peek = rateLimitCheck(key, limit, windowMs)
  if (!peek.ok) {
    return peek
  }
  return rateLimitHit(key, limit, windowMs)
}

export function rateLimitClear(key: string) {
  buckets.delete(key)
}

/** IP client derrière Nginx (X-Forwarded-For) ou socket. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) {
      return first
    }
  }
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) {
    return real
  }
  return 'unknown'
}
