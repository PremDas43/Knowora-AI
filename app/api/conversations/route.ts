import { Conversation } from '@/lib/db/models/conversation'
import { requireAuth } from '@/lib/auth/session'
import { json, route } from '@/lib/http/handler'

const PAGE_SIZE = 10

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const GET = route(async (request) => {
  const { user } = await requireAuth(request)

  const params = request.nextUrl.searchParams
  const page = Math.max(1, Number(params.get('page')) || 1)
  const query = (params.get('q') ?? '').trim().slice(0, 80)

  const filter = {
    userId: user._id,
    ...(query ? { firstQuestion: { $regex: escapeRegex(query), $options: 'i' } } : {}),
  }

  const [total, conversations] = await Promise.all([
    Conversation.countDocuments(filter),
    Conversation.find(filter)
      .select('visitorId firstQuestion messageCount createdAt lastActivityAt')
      .sort({ lastActivityAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
  ])

  return json({
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    pageSize: PAGE_SIZE,
    conversations: conversations.map((item) => ({
      id: item._id.toString(),
      visitor: `Visitor ${item.visitorId.slice(0, 4).toUpperCase()}`,
      firstQuestion: item.firstQuestion,
      messageCount: item.messageCount,
      createdAt: item.createdAt.toISOString(),
      lastActivityAt: item.lastActivityAt.toISOString(),
    })),
  })
})
