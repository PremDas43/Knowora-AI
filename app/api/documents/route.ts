import { SourceDocument } from '@/lib/db/models/source-document'
import { Chunk } from '@/lib/db/models/chunk'
import { Types } from 'mongoose'
import { requireAuth } from '@/lib/auth/session'
import { extractDocumentText, getExtension, isSupportedExtension, SUPPORTED_EXTENSIONS } from '@/lib/rag/extract-text'
import { prepareChunks, saveChunks } from '@/lib/rag/ingest'
import { ApiError } from '@/lib/http/api-error'
import { json, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { toDocumentDto } from '@/lib/server/dto'

export const runtime = 'nodejs'
export const maxDuration = 120

const MAX_FILE_BYTES = 10 * 1024 * 1024

export const GET = route(async (request) => {
  const { user } = await requireAuth(request)
  const documents = await SourceDocument.find({ userId: user._id }).sort({ createdAt: -1 }).lean()
  return json({ documents: documents.map(toDocumentDto) })
})

export const POST = route(async (request) => {
  const { user } = await requireAuth(request)
  rateLimit(`documents:${user._id}`, { limit: 40, windowMs: 60 * 60 * 1000 })

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) throw new ApiError(400, 'Choose a file to upload.', 'NO_FILE')

  const extension = getExtension(file.name)
  if (!isSupportedExtension(extension)) {
    throw new ApiError(415, `Unsupported file type. Upload one of: ${SUPPORTED_EXTENSIONS.join(', ').toUpperCase()}.`, 'UNSUPPORTED_TYPE')
  }
  if (file.size === 0) throw new ApiError(400, 'That file is empty.', 'EMPTY_FILE')
  if (file.size > MAX_FILE_BYTES) throw new ApiError(413, 'Files can be up to 10 MB each.', 'FILE_TOO_LARGE')

  // The file is read straight from memory, turned into text, chunked and embedded. Only the vectors are kept.
  const text = await extractDocumentText(extension, Buffer.from(await file.arrayBuffer()))
  const prepared = await prepareChunks(file.name, text)

  const document = await SourceDocument.create({
    userId: user._id,
    name: file.name.slice(0, 255),
    extension,
    size: file.size,
    chunkCount: prepared.count,
  })

  try {
    await saveChunks({ userId: user._id, sourceType: 'document', sourceId: document._id as Types.ObjectId, title: document.name }, prepared)
  } catch (error) {
    await document.deleteOne()
    await Chunk.deleteMany({ userId: user._id, sourceId: document._id })
    throw error
  }

  return json({ document: toDocumentDto(document.toObject()) }, { status: 201 })
})
