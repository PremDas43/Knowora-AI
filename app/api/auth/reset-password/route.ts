import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { Session } from '@/lib/db/models/session'
import { verifyOtp } from '@/lib/auth/otp'
import { hashPassword } from '@/lib/auth/password'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { resetPasswordSchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { email, code, password } = await parseBody(request, resetPasswordSchema)
  rateLimit(`reset:${clientIp(request)}:${email}`, { limit: 15, windowMs: 15 * 60 * 1000 })
  await connectDb()

  const user = await User.findOne({ email, emailVerified: true })
  if (!user) throw new ApiError(400, 'That code has expired. Request a new one.', 'OTP_EXPIRED')

  await verifyOtp(email, 'reset', code)

  await User.updateOne({ _id: user._id }, { passwordHash: await hashPassword(password) })
  // Anyone who was signed in with the old password is signed out.
  await Session.deleteMany({ userId: user._id })

  return json({ ok: true })
})
