import { randomBytes } from 'crypto'
import { requireAuth } from '@/lib/auth/session'
import { json, route } from '@/lib/http/handler'
import { getOrCreateChatbot } from '@/lib/server/get-chatbot'
import { toChatbotDto } from '@/lib/server/dto'

/** Creates the public link, or replaces it. A new token makes the old link stop working immediately. */
export const POST = route(async (request) => {
  const { user } = await requireAuth(request)
  const bot = await getOrCreateChatbot(user)

  bot.token = randomBytes(9).toString('base64url')
  await bot.save()

  return json({ chatbot: toChatbotDto(bot.toObject(), request.nextUrl.origin) })
})
