import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { getDummyHash, verifyPassword } from '@/lib/auth/password'
import { startSession } from '@/lib/auth/session'
import { sendOtpEmail } from '@/lib/auth/send-otp-email'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { toPublicUser } from '@/lib/http/serializers'
import { loginSchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { email, password } = await parseBody(request, loginSchema)
  rateLimit(`login:${clientIp(request)}:${email}`, { limit: 10, windowMs: 15 * 60 * 1000 })
  await connectDb()

  const user = await User.findOne({ email }).select('+passwordHash')

  // Always run a bcrypt comparison so unknown emails take as long as wrong passwords.
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()))
  if (!user || !passwordOk) {
    throw new ApiError(401, 'Incorrect email or password.', 'INVALID_CREDENTIALS')
  }

  if (!user.emailVerified) {
    // Send a fresh code right away; a cooldown error just means one was sent a moment ago.
    await sendOtpEmail({ name: user.name, email: user.email }, 'register').catch((error) => {
      if (!(error instanceof ApiError && error.code === 'OTP_COOLDOWN')) throw error
    })
    throw new ApiError(403, 'Please verify your email to continue. We sent you a new code.', 'EMAIL_NOT_VERIFIED')
  }

  await startSession(user._id, request)
  return json({ user: toPublicUser(user.toObject()) })
})
