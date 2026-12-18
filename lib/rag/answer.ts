import { Types } from 'mongoose'
import { env } from '@/lib/env'
import { ApiError } from '@/lib/http/api-error'
import type { ChatSource } from '@/lib/chat-events'
import { gemini, withRetry } from '@/lib/rag/gemini'
import { NOT_FOUND_TOKEN, buildSystemInstruction, buildUserTurn, notFoundMessage, smallTalkReply } from '@/lib/rag/prompt'
import { retrieveChunks, type RetrievedChunk } from '@/lib/rag/retriever'

type HistoryMessage = { role: 'user' | 'assistant'; content: string }

type AnswerInput = {
  userId: Types.ObjectId
  botName: string
  companyName: string
  website: string
  instructions: string
  message: string
  history: HistoryMessage[]
  signal: AbortSignal
}

export type Answer = {
  /** Text pieces in the order they should be shown. */
  stream: AsyncGenerator<string, void, void>
  /** Filled in while streaming: false when the knowledge base could not answer the question. */
  grounded: boolean
  sources: ChatSource[]
}

/**
 * Retrieval happens up front so failures surface as a normal error response.
 * Only the Gemini generation itself is streamed.
 */
export async function answerQuestion(input: AnswerInput): Promise<Answer> {
  const smallTalk = smallTalkReply(input.message, input.botName, input.companyName)
  if (smallTalk) return { grounded: true, sources: [], stream: single(smallTalk) }

  let chunks: RetrievedChunk[]
  try {
    chunks = await retrieveChunks(input.userId, buildSearchQuery(input.message, input.history))
  } catch (error) {
    console.error('[chat] Retrieval failed:', error)
    throw new ApiError(502, 'The assistant is having trouble right now. Please try again in a moment.', 'AI_UNAVAILABLE')
  }

  // Nothing relevant in the knowledge base: answer without calling the model, so it has no chance to make something up.
  if (chunks.length === 0) {
    return { grounded: false, sources: [], stream: single(notFoundMessage(input.companyName, input.website)) }
  }

  const answer: Answer = { grounded: true, sources: uniqueSources(chunks), stream: single('') }
  answer.stream = generate(answer, chunks, input)
  return answer
}

async function* single(text: string): AsyncGenerator<string, void, void> {
  if (text) yield text
}

/** Short follow-ups like "and the price?" are meaningless alone, so the previous question is added for searching. */
function buildSearchQuery(message: string, history: HistoryMessage[]) {
  const previousQuestion = [...history].reverse().find((item) => item.role === 'user')?.content
  return previousQuestion && message.length < 60 ? `${previousQuestion}\n${message}` : message
}

function uniqueSources(chunks: RetrievedChunk[]): ChatSource[] {
  const titles = [...new Set(chunks.map((chunk) => chunk.sourceTitle))]
  return titles.slice(0, 4).map((title) => ({ title }))
}

async function* generate(answer: Answer, chunks: RetrievedChunk[], input: AnswerInput): AsyncGenerator<string, void, void> {
  const { GEMINI_CHAT_MODEL } = env()

  const contents = [
    ...input.history.map((item) => ({
      role: item.role === 'user' ? 'user' : 'model',
      parts: [{ text: item.content }],
    })),
    { role: 'user', parts: [{ text: buildUserTurn(input.message, chunks) }] },
  ]

  const response = await withRetry(() =>
    gemini().models.generateContentStream({
      model: GEMINI_CHAT_MODEL,
      contents,
      config: {
        systemInstruction: buildSystemInstruction({
          botName: input.botName,
          companyName: input.companyName,
          extraInstructions: input.instructions,
        }),
        temperature: 0.2,
        topP: 0.9,
        maxOutputTokens: 1024,
        abortSignal: input.signal,
        // Flash models think by default, which delays the first word. Answers from context don't need it.
        ...(/2\.5-flash/.test(GEMINI_CHAT_MODEL) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    }),
  )

  const fallback = notFoundMessage(input.companyName, input.website)
  const markNotFound = () => {
    answer.grounded = false
    answer.sources = []
    return fallback
  }

  // The first few characters are held back to see whether the model is answering NOT_FOUND.
  let held = ''
  let decided = false

  for await (const part of response) {
    const text = part.text ?? ''
    if (!text) continue

    if (decided) {
      yield text
      continue
    }

    held += text
    const trimmed = held.trimStart()
    if (trimmed.length < NOT_FOUND_TOKEN.length && NOT_FOUND_TOKEN.startsWith(trimmed)) continue

    decided = true
    if (trimmed.startsWith(NOT_FOUND_TOKEN)) {
      yield markNotFound()
      return
    }
    yield held
  }

  if (!decided) {
    const trimmed = held.trim()
    yield trimmed && trimmed !== NOT_FOUND_TOKEN ? held : markNotFound()
  }
}
