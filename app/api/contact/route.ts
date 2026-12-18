import { env } from '@/lib/env'
import { sendMail } from '@/lib/mail/mailer'
import { contactEmail } from '@/lib/mail/templates'
import { ApiError } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { contactSchema } from '@/lib/validations/content'

export const POST = route(async (request) => {
  rateLimit(`contact:${clientIp(request)}`, { limit: 5, windowMs: 60 * 60 * 1000 })
  const input = await parseBody(request, contactSchema)

  const to = env().CONTACT_TO_EMAIL
  if (!to) throw new ApiError(503, 'Messages are not being accepted right now. Please email us directly.', 'CONTACT_DISABLED')

  await sendMail({ to, replyTo: input.email, ...contactEmail(input) })
  return json({ ok: true })
})
