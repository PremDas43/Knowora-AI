import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { sendOtpEmail } from '@/lib/auth/send-otp-email'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { emailOnlySchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { email } = await parseBody(request, emailOnlySchema)
  rateLimit(`forgot:${clientIp(request)}`, { limit: 8, windowMs: 60 * 60 * 1000 })
  await connectDb()

  const user = await User.findOne({ email, emailVerified: true })

  if (user) {
    await sendOtpEmail({ name: user.name, email: user.email }, 'reset').catch((error) => {
      // A recent code is still valid, so the cooldown is not worth surfacing here.
      if (!(error instanceof ApiError && error.code === 'OTP_COOLDOWN')) throw error
    })
  }

  // The answer is identical for unknown emails on purpose.
  return json({ ok: true })
})
