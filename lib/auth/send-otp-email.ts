import { issueOtp, OTP_TTL_MINUTES } from '@/lib/auth/otp'
import { sendMail } from '@/lib/mail/mailer'
import { otpEmail } from '@/lib/mail/templates'
import type { OtpPurpose } from '@/lib/db/models/otp'

/** Generates a fresh code and emails it. */
export async function sendOtpEmail(user: { name: string; email: string }, purpose: OtpPurpose) {
  const code = await issueOtp(user.email, purpose)
  const mail = otpEmail({ name: user.name, code, purpose, minutes: OTP_TTL_MINUTES })
  await sendMail({ to: user.email, ...mail })
}
