import { User } from '@/lib/db/models/user'
import { requireAuth } from '@/lib/auth/session'
import { json, parseBody, route } from '@/lib/http/handler'
import { toPublicUser } from '@/lib/http/serializers'
import { profileSchema } from '@/lib/validations/auth'

export const PATCH = route(async (request) => {
  const { user } = await requireAuth(request)
  const { name } = await parseBody(request, profileSchema)

  const updated = await User.findByIdAndUpdate(user._id, { name }, { new: true }).lean()
  return json({ user: toPublicUser(updated ?? user) })
})
