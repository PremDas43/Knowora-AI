import { SourceDocument } from '@/lib/db/models/source-document'
import { requireAuth } from '@/lib/auth/session'
import { removeChunks } from '@/lib/rag/ingest'
import { json, route } from '@/lib/http/handler'
import { loadOwned } from '@/lib/server/load-owned'

export const DELETE = route<{ id: string }>(async (request, { params }) => {
  const { user } = await requireAuth(request)
  const { id } = await params
  const document = await loadOwned(SourceDocument, id, user._id)

  await document.deleteOne()
  await removeChunks(user._id, document._id)
  return json({ ok: true })
})
