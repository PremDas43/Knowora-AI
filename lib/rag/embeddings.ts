import { env } from '@/lib/env'
import { gemini, withRetry } from '@/lib/rag/gemini'

/** 768 keeps vectors small while staying close to full quality for retrieval. */
export const EMBEDDING_DIMENSIONS = 768
const BATCH_SIZE = 50

type TaskType = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'

/** Scales a vector to length 1, which lets cosine similarity be a plain dot product. */
function normalise(vector: number[]) {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
  return length === 0 ? vector : vector.map((value) => value / length)
}

export async function embedTexts(texts: string[], taskType: TaskType): Promise<number[][]> {
  const vectors: number[][] = []

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE)

    const response = await withRetry(() =>
      gemini().models.embedContent({
        model: env().GEMINI_EMBEDDING_MODEL,
        contents: batch,
        config: { taskType, outputDimensionality: EMBEDDING_DIMENSIONS },
      }),
    )

    const embeddings = response.embeddings ?? []
    if (embeddings.length !== batch.length) throw new Error('Gemini returned an unexpected number of embeddings')
    vectors.push(...embeddings.map((item) => normalise(item.values ?? [])))
  }

  return vectors
}

export async function embedQuery(text: string) {
  const [vector] = await embedTexts([text], 'RETRIEVAL_QUERY')
  return vector
}

export function dot(a: number[], b: number[]) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  return sum
}
