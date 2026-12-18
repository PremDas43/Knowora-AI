import { Types } from 'mongoose'
import { KnowledgeEntry } from '@/lib/db/models/knowledge-entry'
import { requireAuth } from '@/lib/auth/session'
import { prepareChunks, saveChunks } from '@/lib/rag/ingest'
import { json, parseBody, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { toKnowledgeDto } from '@/lib/server/dto'
import { knowledgeSchema } from '@/lib/validations/content'

export const maxDuration = 60

export const GET = route(async (request) => {
  const { user } = await requireAuth(request)
  const entries = await KnowledgeEntry.find({ userId: user._id }).sort({ updatedAt: -1 }).lean()
  return json({ entries: entries.map(toKnowledgeDto) })
})

export const POST = route(async (request) => {
  const { user } = await requireAuth(request)
  rateLimit(`knowledge:${user._id}`, { limit: 60, windowMs: 60 * 60 * 1000 })
  const input = await parseBody(request, knowledgeSchema)

  // Embed first: if Gemini fails nothing is saved, so the knowledge base never holds entries the bot can't see.
  const prepared = await prepareChunks(input.title, input.body)
  const entry = await KnowledgeEntry.create({ ...input, userId: user._id })

  try {
    await saveChunks({ userId: user._id, sourceType: 'knowledge', sourceId: entry._id as Types.ObjectId, title: entry.title }, prepared)
  } catch (error) {
    await entry.deleteOne()
    throw error
  }

  return json({ entry: toKnowledgeDto(entry.toObject()) }, { status: 201 })
})
