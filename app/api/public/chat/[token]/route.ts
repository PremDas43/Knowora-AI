import type { NextRequest } from 'next/server'
import { connectDb } from '@/lib/db/connect'
import { Chatbot } from '@/lib/db/models/chatbot'
import { User } from '@/lib/db/models/user'
import { Conversation, type ConversationMessage } from '@/lib/db/models/conversation'
import { answerQuestion } from '@/lib/rag/answer'
import { isRateLimited } from '@/lib/rag/gemini'
import type { ChatEvent } from '@/lib/chat-events'
import { ApiError, notFound } from '@/lib/http/api-error'
import { clientIp, json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { chatRequestSchema } from '@/lib/validations/content'

export const runtime = 'nodejs'
export const maxDuration = 60

const HISTORY_WINDOW = 8
const MAX_MESSAGES_PER_CONVERSATION = 60

type Params = { token: string }

async function loadChatbot(token: string) {
  await connectDb()
  const bot = await Chatbot.findOne({ token }).lean()
  const owner = bot ? await User.findById(bot.userId).select('companyName website logo').lean() : null
  if (!bot || !owner) throw notFound('This chatbot link is not valid.')
  return { bot, owner }
}

/** Public settings the chat page needs to render: company branding and how the bot should look. */
export const GET = route<Params>(async (_request, { params }) => {
  const { token } = await params
  const { bot, owner } = await loadChatbot(token)

  return json(
    {
      enabled: bot.enabled,
      company: { name: owner.companyName, website: owner.website, logo: owner.logo },
      bot: bot.enabled
        ? { name: bot.name, welcome: bot.welcome, color: bot.color, suggestedQuestions: bot.suggestedQuestions }
        : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
})

export const POST = route<Params>(async (request: NextRequest, { params }) => {
  const { token } = await params

  // Per visitor and per chatbot limits protect the owner's Gemini quota from abuse.
  rateLimit(`chat:${clientIp(request)}`, { limit: 20, windowMs: 60_000 })
  rateLimit(`chat-bot:${token}`, { limit: 300, windowMs: 60_000 })

  const { message, conversationId, visitorId } = await parseBody(request, chatRequestSchema)
  const { bot, owner } = await loadChatbot(token)
  if (!bot.enabled) throw new ApiError(403, 'This assistant is currently unavailable.', 'DISABLED')

  // Continue the visitor's own conversation, or start a new one.
  const existing = conversationId
    ? await Conversation.findOne({ _id: conversationId, userId: bot.userId, visitorId })
    : null
  const conversation =
    existing ??
    new Conversation({ userId: bot.userId, visitorId, firstQuestion: message.slice(0, 200), messages: [] })

  if (conversation.messages.length >= MAX_MESSAGES_PER_CONVERSATION) {
    throw new ApiError(429, 'This conversation has gotten long. Please start a new chat to keep going.', 'CONVERSATION_LIMIT')
  }

  const history = conversation.messages.slice(-HISTORY_WINDOW).map((item) => ({ role: item.role, content: item.content }))

  let answer
  try {
    answer = await answerQuestion({
      userId: bot.userId,
      botName: bot.name,
      companyName: owner.companyName,
      website: owner.website,
      instructions: bot.instructions,
      message,
      history,
      signal: request.signal,
    })
  } catch (error) {
    if (error instanceof ApiError) throw error
    console.error('[chat] Could not start answer:', error)
    throw new ApiError(502, 'The assistant is having trouble right now. Please try again in a moment.', 'AI_UNAVAILABLE')
  }

  conversation.messages.push({ role: 'user', content: message } as ConversationMessage)

  const encoder = new TextEncoder()
  let closed = false

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
        } catch {
          closed = true // The visitor left mid answer.
        }
      }

      let reply = ''

      try {
        send({ type: 'start', conversationId: conversation._id.toString() })

        for await (const text of answer.stream) {
          reply += text
          send({ type: 'delta', text })
        }

        if (answer.grounded && answer.sources.length > 0) send({ type: 'sources', sources: answer.sources })
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('[chat] Generation failed:', error)
          send({
            type: 'error',
            message: isRateLimited(error)
              ? 'The assistant is very busy right now. Please try again in a few seconds.'
              : 'Something interrupted the answer. Please try again.',
          })
        }
      } finally {
        if (reply.trim()) {
          conversation.messages.push({
            role: 'assistant',
            content: reply,
            grounded: answer.grounded,
            question: answer.grounded ? undefined : message,
          } as ConversationMessage)
        }
        conversation.messageCount = conversation.messages.length
        conversation.lastActivityAt = new Date()
        await conversation.save().catch((error) => console.error('[chat] Could not save conversation:', error))

        send({ type: 'done' })
        if (!closed) controller.close()
      }
    },
    cancel() {
      closed = true
    },
  })

  return new Response(body, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      // Stops reverse proxies such as nginx from buffering the stream.
      'X-Accel-Buffering': 'no',
    },
  })
})
