import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { sendOtpEmail } from '@/lib/auth/send-otp-email'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { emailOnlySchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { email } = await parseBody(request, emailOnlySchema)
  rateLimit(`resend-otp:${clientIp(request)}`, { limit: 10, windowMs: 60 * 60 * 1000 })
  await connectDb()

  const user = await User.findOne({ email })

  // Same response whether or not the account exists, so this can't be used to probe for emails.
  // A cooldown error is still thrown from the OTP service because it doesn't reveal anything.
  if (user && !user.emailVerified) await sendOtpEmail({ name: user.name, email: user.email }, 'register')

  return json({ ok: true })
})
