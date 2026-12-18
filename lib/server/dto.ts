import type { KnowledgeEntryDoc } from '@/lib/db/models/knowledge-entry'
import type { SourceDocumentDoc } from '@/lib/db/models/source-document'
import type { ChatbotDoc } from '@/lib/db/models/chatbot'
import { env } from '@/lib/env'

export function toKnowledgeDto(entry: KnowledgeEntryDoc) {
  return {
    id: entry._id.toString(),
    title: entry.title,
    body: entry.body,
    category: entry.category,
    updatedAt: entry.updatedAt.toISOString(),
  }
}

export function toDocumentDto(doc: SourceDocumentDoc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    extension: doc.extension,
    size: doc.size,
    chunkCount: doc.chunkCount,
    createdAt: doc.createdAt.toISOString(),
  }
}

export function toChatbotDto(bot: ChatbotDoc) {
  return {
    name: bot.name,
    welcome: bot.welcome,
    color: bot.color,
    instructions: bot.instructions,
    suggestedQuestions: bot.suggestedQuestions,
    enabled: bot.enabled,
    token: bot.token ?? null,
    url: bot.token ? `${env().NEXT_PUBLIC_APP_URL}/chat/${bot.token}` : null,
  }
}
