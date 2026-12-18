import { Types } from 'mongoose'
import { Chunk, type ChunkSourceType } from '@/lib/db/models/chunk'
import { ApiError } from '@/lib/http/api-error'
import { chunkText } from '@/lib/rag/chunker'
import { embedTexts } from '@/lib/rag/embeddings'

export const MAX_CHUNKS_PER_SOURCE = 800

type Source = {
  userId: Types.ObjectId
  sourceType: ChunkSourceType
  sourceId: Types.ObjectId
  title: string
}

type PreparedChunk = { position: number; text: string; embedding: number[] }
export type PreparedChunks = { docs: PreparedChunk[]; count: number }

/**
 * Chunks and embeds the text without touching the database yet.
 * Splitting this from the write means a Gemini failure never leaves a source half indexed.
 */
export async function prepareChunks(title: string, text: string): Promise<PreparedChunks> {
  const pieces = chunkText(text)

  if (pieces.length === 0) {
    throw new ApiError(422, 'There is no readable text to learn from in this content.', 'EMPTY_CONTENT')
  }
  if (pieces.length > MAX_CHUNKS_PER_SOURCE) {
    throw new ApiError(413, 'This content is too large. Please split it into smaller parts.', 'TOO_LARGE')
  }

  // The title is embedded together with the text so short chunks still carry their topic.
  let embeddings: number[][]
  try {
    embeddings = await embedTexts(pieces.map((piece) => `${title}\n\n${piece}`), 'RETRIEVAL_DOCUMENT')
  } catch (error) {
    console.error('[rag] Embedding failed:', error)
    throw new ApiError(502, 'Our AI service is busy right now. Please try again in a moment.', 'EMBEDDING_FAILED')
  }

  return { docs: pieces.map((piece, position) => ({ position, text: piece, embedding: embeddings[position] })), count: pieces.length }
}

/** Replaces all chunks of one source with freshly prepared ones. */
export async function saveChunks(source: Source, prepared: PreparedChunks) {
  await Chunk.deleteMany({ userId: source.userId, sourceId: source.sourceId })
  await Chunk.insertMany(
    prepared.docs.map((chunk) => ({
      userId: source.userId,
      sourceType: source.sourceType,
      sourceId: source.sourceId,
      sourceTitle: source.title,
      ...chunk,
    })),
  )
}

export async function removeChunks(userId: Types.ObjectId, sourceId: Types.ObjectId | string) {
  await Chunk.deleteMany({ userId, sourceId })
}
