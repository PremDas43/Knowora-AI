import { Chatbot } from '@/lib/db/models/chatbot'
import { Chunk } from '@/lib/db/models/chunk'
import { Conversation } from '@/lib/db/models/conversation'
import { KnowledgeEntry } from '@/lib/db/models/knowledge-entry'
import { SourceDocument } from '@/lib/db/models/source-document'
import { requireAuth } from '@/lib/auth/session'
import { json, route } from '@/lib/http/handler'

const ALLOWED_RANGES = [7, 30, 90]
const DAY_MS = 24 * 60 * 60 * 1000

export const GET = route(async (request) => {
  const { user } = await requireAuth(request)

  const requested = Number(request.nextUrl.searchParams.get('days'))
  const days = ALLOWED_RANGES.includes(requested) ? requested : 7

  // Start of today (UTC) minus the range, so the chart always ends on today.
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const since = new Date(today.getTime() - (days - 1) * DAY_MS)
  const userId = user._id

  const [conversationCount, perDay, replies, gaps, recent, entryCount, documentCount, chunkCount, bot] = await Promise.all([
    Conversation.countDocuments({ userId, createdAt: { $gte: since } }),
    Conversation.aggregate<{ _id: string; count: number }>([
      { $match: { userId, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    Conversation.aggregate<{ answered: number; unanswered: number }>([
      { $match: { userId, lastActivityAt: { $gte: since } } },
      { $unwind: '$messages' },
      { $match: { 'messages.role': 'assistant', 'messages.createdAt': { $gte: since } } },
      {
        $group: {
          _id: null,
          answered: { $sum: { $cond: [{ $eq: ['$messages.grounded', false] }, 0, 1] } },
          unanswered: { $sum: { $cond: [{ $eq: ['$messages.grounded', false] }, 1, 0] } },
        },
      },
    ]),
    Conversation.aggregate<{ question: string; createdAt: Date }>([
      { $match: { userId, lastActivityAt: { $gte: since } } },
      { $unwind: '$messages' },
      { $match: { 'messages.role': 'assistant', 'messages.grounded': false, 'messages.createdAt': { $gte: since } } },
      { $sort: { 'messages.createdAt': -1 } },
      { $limit: 5 },
      { $project: { _id: 0, question: '$messages.question', createdAt: '$messages.createdAt' } },
    ]),
    Conversation.find({ userId }).select('visitorId firstQuestion messageCount lastActivityAt').sort({ lastActivityAt: -1 }).limit(4).lean(),
    KnowledgeEntry.countDocuments({ userId }),
    SourceDocument.countDocuments({ userId }),
    // The auto generated company profile isn't something the owner added, so it isn't counted.
    Chunk.countDocuments({ userId, sourceType: { $ne: 'company' } }),
    Chatbot.findOne({ userId }).select('token').lean(),
  ])

  const countsByDay = new Map(perDay.map((item) => [item._id, item.count]))
  const activity = Array.from({ length: days }, (_, index) => {
    const date = new Date(since.getTime() + index * DAY_MS).toISOString().slice(0, 10)
    return { date, count: countsByDay.get(date) ?? 0 }
  })

  return json({
    days,
    conversations: conversationCount,
    answered: replies[0]?.answered ?? 0,
    unanswered: replies[0]?.unanswered ?? 0,
    activity,
    gaps: gaps.map((item) => ({ question: item.question, createdAt: item.createdAt.toISOString() })),
    recentConversations: recent.map((item) => ({
      id: item._id.toString(),
      visitor: `Visitor ${item.visitorId.slice(0, 4).toUpperCase()}`,
      firstQuestion: item.firstQuestion,
      messageCount: item.messageCount,
      lastActivityAt: item.lastActivityAt.toISOString(),
    })),
    knowledge: { entries: entryCount, documents: documentCount, chunks: chunkCount },
    hasChatbotUrl: Boolean(bot?.token),
  })
})
