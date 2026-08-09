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

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const current = buckets.get(key)

  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 }
  }

  if (current.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    }
  }

  current.count += 1
  return {
    ok: true,
    remaining: limit - current.count,
    retryAfterSec: 0,
  }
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
