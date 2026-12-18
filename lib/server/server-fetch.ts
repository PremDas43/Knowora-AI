import { cookies } from 'next/headers'
import { env } from '@/lib/env'

type ServerFetchResult<T> = { status: number; data: T | null }

/**
 * Calls our own API from a server component with plain fetch.
 * The visitor's cookies are forwarded so private endpoints see the same session.
 */
export async function serverFetch<T>(path: string, { withCookies = false }: { withCookies?: boolean } = {}): Promise<ServerFetchResult<T>> {
  const { INTERNAL_APP_URL, NEXT_PUBLIC_APP_URL } = env()
  const headers: HeadersInit = {}

  if (withCookies) {
    const cookieHeader = (await cookies()).toString()
    if (cookieHeader) headers.cookie = cookieHeader
  }

  try {
    const response = await fetch(`${INTERNAL_APP_URL ?? NEXT_PUBLIC_APP_URL}/api${path}`, { headers, cache: 'no-store' })
    const data = response.ok ? ((await response.json()) as T) : null
    return { status: response.status, data }
  } catch (error) {
    console.error(`[server-fetch] ${path} failed:`, error)
    return { status: 503, data: null }
  }
}
