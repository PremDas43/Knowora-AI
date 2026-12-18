import { Conversation } from '@/lib/db/models/conversation'
import { requireAuth } from '@/lib/auth/session'
import { json, route } from '@/lib/http/handler'
import { loadOwned } from '@/lib/server/load-owned'

type Params = { id: string }

export const GET = route<Params>(async (request, { params }) => {
  const { user } = await requireAuth(request)
  const { id } = await params
  const conversation = await loadOwned(Conversation, id, user._id)

  return json({
    conversation: {
      id: conversation._id.toString(),
      visitor: `Visitor ${conversation.visitorId.slice(0, 4).toUpperCase()}`,
      createdAt: conversation.createdAt.toISOString(),
      messages: conversation.messages.map((message) => ({
        id: message._id.toString(),
        role: message.role,
        content: message.content,
        grounded: message.grounded ?? true,
        createdAt: message.createdAt.toISOString(),
      })),
    },
  })
})

export const DELETE = route<Params>(async (request, { params }) => {
  const { user } = await requireAuth(request)
  const { id } = await params
  const conversation = await loadOwned(Conversation, id, user._id)

  await conversation.deleteOne()
  return json({ ok: true })
})
