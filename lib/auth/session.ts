import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { Types } from 'mongoose'
import { connectDb } from '@/lib/db/connect'
import { Session } from '@/lib/db/models/session'
import { User, type UserDoc } from '@/lib/db/models/user'
import { assertSameOrigin, clientIp } from '@/lib/http/handler'
import { unauthorized } from '@/lib/http/api-error'
import { isProduction } from '@/lib/env'
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSessionToken, verifySessionToken } from '@/lib/auth/token'

/** Starts a server side session and sets the httpOnly cookie that carries it. */
export async function startSession(userId: Types.ObjectId, request: NextRequest) {
  await connectDb()

  const session = await Session.create({
    userId,
    userAgent: request.headers.get('user-agent')?.slice(0, 250) ?? '',
    ip: clientIp(request),
    expiresAt: new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000),
  })

  const token = await signSessionToken({ userId: userId.toString(), sessionId: session._id.toString() })

  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

/** Ends the current session in the database and removes the cookie. */
export async function endSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  const claims = token ? await verifySessionToken(token) : null

  if (claims && Types.ObjectId.isValid(claims.sessionId)) {
    await connectDb()
    await Session.deleteOne({ _id: claims.sessionId })
  }

  store.delete(SESSION_COOKIE)
}

export type AuthContext = { user: UserDoc; sessionId: string }

/** Resolves the signed in user from the cookie, or null when there is no valid session. */
export async function getAuthContext(): Promise<AuthContext | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null

  const claims = await verifySessionToken(token)
  if (!claims || !Types.ObjectId.isValid(claims.sessionId) || !Types.ObjectId.isValid(claims.userId)) return null

  await connectDb()

  // The database check is what makes logout and "sign out everywhere" real, a JWT alone can't be revoked.
  const session = await Session.findOne({ _id: claims.sessionId, userId: claims.userId, expiresAt: { $gt: new Date() } }).lean()
  if (!session) return null

  const user = await User.findById(claims.userId).lean()
  if (!user || !user.emailVerified) return null

  return { user, sessionId: claims.sessionId }
}

/** Use at the top of every private API route. Also rejects cross-site writes. */
export async function requireAuth(request: NextRequest): Promise<AuthContext> {
  assertSameOrigin(request)
  const context = await getAuthContext()
  if (!context) throw unauthorized()
  return context
}
