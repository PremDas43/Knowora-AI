import { connectDb } from '@/lib/db/connect'
import { User } from '@/lib/db/models/user'
import { hashPassword } from '@/lib/auth/password'
import { sendOtpEmail } from '@/lib/auth/send-otp-email'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { registerSchema } from '@/lib/validations/auth'

export const POST = route(async (request) => {
  rateLimit(`register:${clientIp(request)}`, { limit: 10, windowMs: 60 * 60 * 1000 })
  const input = await parseBody(request, registerSchema)
  await connectDb()

  const existing = await User.findOne({ email: input.email })
  if (existing?.emailVerified) {
    throw new ApiError(409, 'An account with this email already exists. Try signing in instead.', 'EMAIL_TAKEN', {
      email: 'This email is already registered',
    })
  }

  const passwordHash = await hashPassword(input.password)
  const details = { name: input.name, companyName: input.company, website: input.website, passwordHash }

  // Someone who registered but never verified can simply start over with fresh details.
  const user = existing
    ? await User.findByIdAndUpdate(existing._id, details, { new: true })
    : await User.create({ ...details, email: input.email })

  if (!user) throw new ApiError(500, 'Could not create your account. Please try again.')

  await sendOtpEmail({ name: user.name, email: user.email }, 'register')
  return json({ email: user.email }, { status: 201 })
})
