import { requireAuth } from '@/lib/auth/session'
import { json, parseBody, route } from '@/lib/http/handler'
import { getOrCreateChatbot } from '@/lib/server/get-chatbot'
import { toChatbotDto } from '@/lib/server/dto'
import { chatbotConfigSchema } from '@/lib/validations/content'

export const GET = route(async (request) => {
  const { user } = await requireAuth(request)
  const bot = await getOrCreateChatbot(user)
  return json({ chatbot: toChatbotDto(bot.toObject(), request.nextUrl.origin) })
})

export const PUT = route(async (request) => {
  const { user } = await requireAuth(request)
  const input = await parseBody(request, chatbotConfigSchema)
  const bot = await getOrCreateChatbot(user)

  bot.set({ ...input, suggestedQuestions: input.suggestedQuestions.filter(Boolean) })
  await bot.save()

  return json({ chatbot: toChatbotDto(bot.toObject(), request.nextUrl.origin) })
})
