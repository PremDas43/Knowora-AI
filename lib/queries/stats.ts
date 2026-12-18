import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'

export type Stats = {
  days: number
  conversations: number
  answered: number
  unanswered: number
  activity: { date: string; count: number }[]
  gaps: { question: string; createdAt: string }[]
  recentConversations: { id: string; visitor: string; firstQuestion: string; messageCount: number; lastActivityAt: string }[]
  knowledge: { entries: number; documents: number; chunks: number }
  hasChatbotUrl: boolean
}

export function useStats(days: number) {
  return useQuery({
    queryKey: ['stats', days],
    queryFn: async () => (await api.get<Stats>('/stats', { params: { days } })).data,
    placeholderData: keepPreviousData,
  })
}
