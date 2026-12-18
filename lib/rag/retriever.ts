import { Types } from 'mongoose'
import { env } from '@/lib/env'
import { Chunk } from '@/lib/db/models/chunk'
import { dot, embedQuery } from '@/lib/rag/embeddings'

export type RetrievedChunk = { sourceTitle: string; text: string; score: number }

/**
 * Finds the chunks of this company's knowledge that are closest in meaning to the question.
 * Anything below RAG_MIN_SCORE is dropped, so unrelated questions retrieve nothing at all.
 */
export async function retrieveChunks(userId: Types.ObjectId, query: string): Promise<RetrievedChunk[]> {
  const { RAG_TOP_K, RAG_MIN_SCORE, MONGODB_VECTOR_INDEX } = env()
  const queryVector = await embedQuery(query)

  const scored = MONGODB_VECTOR_INDEX
    ? await searchWithAtlas(userId, queryVector, RAG_TOP_K, MONGODB_VECTOR_INDEX)
    : await searchInProcess(userId, queryVector, RAG_TOP_K)

  return scored.filter((chunk) => chunk.score >= RAG_MIN_SCORE)
}

/** Default path: works on any MongoDB. Vectors are normalised, so the dot product is the cosine similarity. */
async function searchInProcess(userId: Types.ObjectId, queryVector: number[], limit: number): Promise<RetrievedChunk[]> {
  const chunks = await Chunk.find({ userId }).select('sourceTitle text embedding').lean()

  return chunks
    .map((chunk) => ({ sourceTitle: chunk.sourceTitle, text: chunk.text, score: dot(queryVector, chunk.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/** Scale path: let Atlas Vector Search do the ranking inside the database. */
async function searchWithAtlas(userId: Types.ObjectId, queryVector: number[], limit: number, index: string): Promise<RetrievedChunk[]> {
  const results = await Chunk.aggregate<RetrievedChunk>([
    {
      $vectorSearch: {
        index,
        path: 'embedding',
        queryVector,
        numCandidates: Math.max(100, limit * 20),
        limit,
        filter: { userId },
      },
    },
    { $project: { _id: 0, sourceTitle: 1, text: 1, score: { $meta: 'vectorSearchScore' } } },
  ])

  return results
}
