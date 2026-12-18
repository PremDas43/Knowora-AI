import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/token'

// Pages that only make sense for visitors who are signed out.
const GUEST_ONLY_PATHS = new Set(['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password'])

/**
 * Runs before a page renders:
 * - signed out visitors can't open anything under /dashboard
 * - signed in users are sent away from login, register and the other auth pages
 *
 * This only checks the signed cookie. The dashboard layout also confirms the session
 * still exists in the database, so a revoked session is caught there.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const isSignedIn = token ? (await verifySessionToken(token)) !== null : false

  if (pathname.startsWith('/dashboard')) {
    if (!isSignedIn) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', `${pathname}${search}`)

      const response = NextResponse.redirect(loginUrl)
      if (token) response.cookies.delete(SESSION_COOKIE) // expired or tampered cookie
      return response
    }

    // Keeps the browser from showing a cached dashboard after logging out.
    const response = NextResponse.next()
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }

  if (GUEST_ONLY_PATHS.has(pathname) && isSignedIn) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register', '/verify-otp', '/forgot-password', '/reset-password'],
}
