import { createHmac, randomInt, timingSafeEqual } from 'crypto'
import { connectDb } from '@/lib/db/connect'
import { Otp, type OtpPurpose } from '@/lib/db/models/otp'
import { ApiError } from '@/lib/http/api-error'

const OTP_TTL_MS = 10 * 60 * 1000
const RESEND_COOLDOWN_MS = 60 * 1000
const MAX_ATTEMPTS = 5

export const OTP_TTL_MINUTES = OTP_TTL_MS / 60_000

// Codes are stored as an HMAC so a leaked database doesn't expose usable codes.
function hashCode(email: string, purpose: OtpPurpose, code: string) {
  const secret = process.env.AUTH_SECRET ?? ''
  return createHmac('sha256', secret).update(`${purpose}:${email}:${code}`).digest('hex')
}

/** Creates (or replaces) the code for this email and returns it so it can be mailed. */
export async function issueOtp(email: string, purpose: OtpPurpose): Promise<string> {
  await connectDb()

  const existing = await Otp.findOne({ email, purpose }).lean()
  if (existing) {
    const waitMs = existing.lastSentAt.getTime() + RESEND_COOLDOWN_MS - Date.now()
    if (waitMs > 0) {
      throw new ApiError(429, `Please wait ${Math.ceil(waitMs / 1000)} seconds before asking for another code.`, 'OTP_COOLDOWN')
    }
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const now = new Date()

  await Otp.findOneAndUpdate(
    { email, purpose },
    { codeHash: hashCode(email, purpose, code), attempts: 0, lastSentAt: now, expiresAt: new Date(now.getTime() + OTP_TTL_MS) },
    { upsert: true },
  )

  return code
}

/** Throws unless the code is correct. A correct code is consumed so it can't be reused. */
export async function verifyOtp(email: string, purpose: OtpPurpose, code: string): Promise<void> {
  await connectDb()

  const record = await Otp.findOne({ email, purpose })
  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'That code has expired. Request a new one.', 'OTP_EXPIRED')
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await record.deleteOne()
    throw new ApiError(429, 'Too many wrong attempts. Request a new code.', 'OTP_LOCKED')
  }

  const expected = Buffer.from(record.codeHash, 'hex')
  const actual = Buffer.from(hashCode(email, purpose, code), 'hex')
  const matches = expected.length === actual.length && timingSafeEqual(expected, actual)

  if (!matches) {
    record.attempts += 1
    await record.save()
    const left = MAX_ATTEMPTS - record.attempts
    throw new ApiError(400, left > 0 ? `Incorrect code. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.` : 'Too many wrong attempts. Request a new code.', 'OTP_INVALID')
  }

  await record.deleteOne()
}
