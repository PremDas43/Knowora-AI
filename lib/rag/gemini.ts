import { GoogleGenAI } from '@google/genai'
import { env } from '@/lib/env'

let client: GoogleGenAI | undefined

export function gemini() {
  client ??= new GoogleGenAI({ apiKey: env().GEMINI_API_KEY })
  return client
}

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown })?.status
  return typeof status === 'number' ? status : undefined
}

/** Retries temporary Gemini failures (rate limit / overload) with a short exponential backoff. */
export async function withRetry<T>(task: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await task()
    } catch (error) {
      lastError = error
      const status = statusOf(error)
      const temporary = status === 429 || status === 500 || status === 503 || status === 504
      if (!temporary || attempt === attempts - 1) break
      await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt))
    }
  }

  throw lastError
}

export function isRateLimited(error: unknown) {
  return statusOf(error) === 429
}
