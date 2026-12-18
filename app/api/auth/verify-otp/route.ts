import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { verifyOtp } from '@/lib/auth/otp'
import { startSession } from '@/lib/auth/session'
import { syncCompanyProfile } from '@/lib/rag/company-profile'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { toPublicUser } from '@/lib/http/serializers'
import { verifyOtpSchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  const { email, code } = await parseBody(request, verifyOtpSchema)
  rateLimit(`verify-otp:${clientIp(request)}:${email}`, { limit: 15, windowMs: 15 * 60 * 1000 })
  await connectDb()

  const user = await User.findOne({ email })
  if (!user || user.emailVerified) {
    throw new ApiError(400, 'That code has expired. Request a new one.', 'OTP_EXPIRED')
  }

  await verifyOtp(email, 'register', code)

  user.emailVerified = true
  await user.save()

  // Index the company profile so the chatbot can talk about the company from day one.
  // If Gemini is unavailable this is retried the next time the company settings are saved.
  await syncCompanyProfile(user).catch((error) => console.error('[register] Company profile indexing failed:', error))

  await startSession(user._id, request)
  return json({ user: toPublicUser(user.toObject()) })
})
