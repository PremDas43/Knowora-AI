import { getAuthContext } from '@/lib/auth/session'
import { unauthorized } from '@/lib/http/api-error'
import { json, route } from '@/lib/http/handler'
import { toPublicUser } from '@/lib/http/serializers'

export const GET = route(async () => {
  const context = await getAuthContext()
  if (!context) throw unauthorized()
  return json({ user: toPublicUser(context.user) }, { headers: { 'Cache-Control': 'private, no-store' } })
})
