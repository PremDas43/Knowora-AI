import { cookies, headers } from 'next/headers'
import { env } from '@/lib/env'

type ServerFetchResult<T> = { status: number; data: T | null }

async function getBaseUrl() {
  const { INTERNAL_APP_URL, NEXT_PUBLIC_APP_URL } = env()
  if (INTERNAL_APP_URL) return INTERNAL_APP_URL

  const incoming = await headers()
  const host = incoming.get('x-forwarded-host') ?? incoming.get('host')
  if (!host) return NEXT_PUBLIC_APP_URL

  const protocol = incoming.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${protocol}://${host}`
}


export async function serverFetch<T>(path: string, { withCookies = false }: { withCookies?: boolean } = {}): Promise<ServerFetchResult<T>> {
  const headersInit: HeadersInit = {}

  if (withCookies) {
    const cookieHeader = (await cookies()).toString()
    if (cookieHeader) headersInit.cookie = cookieHeader
  }

  const url = `${await getBaseUrl()}/api${path}`

  try {
    const response = await fetch(url, { headers: headersInit, cache: 'no-store' })

    if (!response.ok && response.status !== 401 && response.status !== 404) {
      console.error(`[server-fetch] ${url} responded with ${response.status}`)
    }

    const data = response.ok ? ((await response.json()) as T) : null
    return { status: response.status, data }
  } catch (error) {
    console.error(`[server-fetch] ${url} failed:`, error)
    return { status: 503, data: null }
  }
}