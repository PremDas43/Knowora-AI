import { ApiError } from '@/lib/http/api-error'

type Bucket = { hits: number[] }

// In-memory sliding window. Good for a single server; swap for Redis if you run many instances.
const buckets = new Map<string, Bucket>()
let lastSweep = Date.now()

export function rateLimit(key: string, { limit, windowMs }: { limit: number; windowMs: number }) {
  const now = Date.now()
  sweep(now, windowMs)

  const bucket = buckets.get(key) ?? { hits: [] }
  bucket.hits = bucket.hits.filter((time) => now - time < windowMs)

  if (bucket.hits.length >= limit) {
    const retryAfter = Math.ceil((windowMs - (now - bucket.hits[0])) / 1000)
    throw new ApiError(429, `Too many attempts. Please try again in ${formatWait(retryAfter)}.`, 'RATE_LIMITED')
  }

  bucket.hits.push(now)
  buckets.set(key, bucket)
}

function formatWait(seconds: number) {
  return seconds >= 90 ? `${Math.ceil(seconds / 60)} minutes` : `${seconds} seconds`
}

// Drop stale buckets now and then so the map can't grow forever.
function sweep(now: number, windowMs: number) {
  if (now - lastSweep < 60_000) return
  lastSweep = now
  for (const [key, bucket] of buckets) {
    if (bucket.hits.every((time) => now - time > windowMs)) buckets.delete(key)
  }
}
