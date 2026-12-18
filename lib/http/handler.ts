import { NextResponse, type NextRequest } from 'next/server'
import { ZodError, type ZodType } from 'zod'
import mongoose from 'mongoose'
import { ApiError } from '@/lib/http/api-error'
import { env } from '@/lib/env'

type RouteContext<P> = { params: Promise<P> }

/** Wraps a route handler so thrown errors turn into clean JSON responses. */
export function route<P = Record<string, never>>(handler: (request: NextRequest, context: RouteContext<P>) => Promise<Response>) {
  return async (request: NextRequest, context: RouteContext<P>): Promise<Response> => {
    try {
      return await handler(request, context)
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export function json<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init)
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message, code: error.code, fields: error.fields }, { status: error.status })
  }

  if (error instanceof ZodError) {
    return NextResponse.json(validationBody(error), { status: 400 })
  }

  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json({ error: 'That id is not valid', code: 'BAD_REQUEST' }, { status: 400 })
  }

  if (typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000) {
    return NextResponse.json({ error: 'That already exists', code: 'DUPLICATE' }, { status: 409 })
  }

  console.error('[api] Unhandled error:', error)
  return NextResponse.json({ error: 'Something went wrong on our side. Please try again.', code: 'INTERNAL' }, { status: 500 })
}

function validationBody(error: ZodError) {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form'
    fields[key] ??= issue.message
  }
  return { error: error.issues[0]?.message ?? 'Please check the details you entered', code: 'VALIDATION', fields }
}

/** Reads the JSON body and validates it. Throws a 400 with field level messages on failure. */
export async function parseBody<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    throw new ApiError(400, 'The request body must be valid JSON', 'BAD_REQUEST')
  }

  const result = schema.safeParse(raw)
  if (!result.success) throw result.error
  return result.data
}

/**
 * Cookie auth is exposed to CSRF, so state changing requests must come from our own origin.
 * SameSite=Lax already blocks most cases, this is the second layer.
 */
export function assertSameOrigin(request: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return

  const origin = request.headers.get('origin')
  if (!origin) return // Non-browser clients (curl, server jobs) don't send Origin.

  const allowedHosts = new Set<string>([
    request.nextUrl.host,
    request.headers.get('host') ?? '',
    request.headers.get('x-forwarded-host') ?? '',
    new URL(env().NEXT_PUBLIC_APP_URL).host,
  ])

  let originHost = ''
  try {
    originHost = new URL(origin).host
  } catch {
    // fall through to the rejection below
  }

  if (!allowedHosts.has(originHost)) throw new ApiError(403, 'Cross-site requests are not allowed', 'BAD_ORIGIN')
}

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'
}
