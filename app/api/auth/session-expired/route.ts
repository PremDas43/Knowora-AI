import { NextResponse, type NextRequest } from 'next/server'
import { clearSessionCookie } from '@/lib/auth/session'

/**
 * Landing spot when a cookie is still signed correctly but its session no longer exists
 * (for example after a password reset). Clearing the cookie first prevents a redirect loop with proxy.ts.
 */
export async function GET(request: NextRequest) {
  await clearSessionCookie()
  return NextResponse.redirect(new URL('/login', request.url))
}
