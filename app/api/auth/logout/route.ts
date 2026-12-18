import { endSession } from '@/lib/auth/session'
import { assertSameOrigin, json, route } from '@/lib/http/handler'

export const POST = route(async (request) => {
  assertSameOrigin(request)
  await endSession()
  return json({ ok: true })
})
