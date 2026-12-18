import nodemailer, { type Transporter } from 'nodemailer'
import { env, isProduction } from '@/lib/env'
import { ApiError } from '@/lib/http/api-error'

type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string }

let transporter: Transporter | null | undefined

function getTransporter() {
  if (transporter !== undefined) return transporter

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = env()
  transporter = SMTP_HOST
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      })
    : null

  return transporter
}

export async function sendMail({ to, subject, html, text, replyTo }: Mail) {
  const smtp = getTransporter()

  if (!smtp) {
    if (isProduction()) throw new ApiError(500, 'Email delivery is not configured on this server.', 'MAIL_NOT_CONFIGURED')
    // Local development without SMTP: print the email so the OTP can still be copied from the terminal.
    console.info(`\n[mail:dev] To: ${to}\n[mail:dev] Subject: ${subject}\n${text}\n`)
    return
  }

  try {
    await smtp.sendMail({ from: env().SMTP_FROM, to, subject, html, text, replyTo })
  } catch (error) {
    console.error('[mail] Failed to send email:', error)
    throw new ApiError(502, "We couldn't send the email right now. Please try again in a moment.", 'MAIL_FAILED')
  }
}
