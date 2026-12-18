import { KnowledgeEntry } from '@/lib/db/models/knowledge-entry'
import { requireAuth } from '@/lib/auth/session'
import { prepareChunks, removeChunks, saveChunks } from '@/lib/rag/ingest'
import { json, parseBody, route } from '@/lib/http/handler'
import { loadOwned } from '@/lib/server/load-owned'
import { toKnowledgeDto } from '@/lib/server/dto'
import { knowledgeSchema } from '@/lib/validations/content'

export const maxDuration = 60

type Params = { id: string }

export const PUT = route<Params>(async (request, { params }) => {
  const { user } = await requireAuth(request)
  const { id } = await params
  const input = await parseBody(request, knowledgeSchema)
  const entry = await loadOwned(KnowledgeEntry, id, user._id)

  // Same order as creating: embed first so a failure leaves the old version untouched.
  const prepared = await prepareChunks(input.title, input.body)

  entry.set(input)
  await entry.save()
  await saveChunks({ userId: user._id, sourceType: 'knowledge', sourceId: entry._id, title: entry.title }, prepared)

  return json({ entry: toKnowledgeDto(entry.toObject()) })
})

export const DELETE = route<Params>(async (request, { params }) => {
  const { user } = await requireAuth(request)
  const { id } = await params
  const entry = await loadOwned(KnowledgeEntry, id, user._id)

  await entry.deleteOne()
  await removeChunks(user._id, entry._id)
  return json({ ok: true })
})
