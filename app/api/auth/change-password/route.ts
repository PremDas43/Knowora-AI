import { User } from '@/lib/db/models/user'
import { Session } from '@/lib/db/models/session'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { requireAuth } from '@/lib/auth/session'
import { ApiError } from '@/lib/http/api-error'
import { json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { changePasswordSchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { user, sessionId } = await requireAuth(request)
  rateLimit(`change-password:${user._id}`, { limit: 8, windowMs: 15 * 60 * 1000 })
  const { currentPassword, newPassword } = await parseBody(request, changePasswordSchema)

  const record = await User.findById(user._id).select('+passwordHash')
  if (!record || !(await verifyPassword(currentPassword, record.passwordHash))) {
    throw new ApiError(400, 'Your current password is incorrect.', 'INVALID_PASSWORD', { currentPassword: 'Incorrect password' })
  }

  record.passwordHash = await hashPassword(newPassword)
  await record.save()

  // Keep this device signed in, sign out every other one.
  await Session.deleteMany({ userId: user._id, _id: { $ne: sessionId } })
  return json({ ok: true })
})
