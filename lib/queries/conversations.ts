import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'

export type ConversationSummary = {
  id: string
  visitor: string
  firstQuestion: string
  messageCount: number
  createdAt: string
  lastActivityAt: string
}

export type ConversationList = {
  total: number
  page: number
  pages: number
  pageSize: number
  conversations: ConversationSummary[]
}

export type ConversationDetail = {
  id: string
  visitor: string
  createdAt: string
  messages: { id: string; role: 'user' | 'assistant'; content: string; grounded: boolean; createdAt: string }[]
}

export function useConversations(page: number, query: string) {
  return useQuery({
    queryKey: ['conversations', page, query],
    queryFn: async () => (await api.get<ConversationList>('/conversations', { params: { page, q: query || undefined } })).data,
    placeholderData: keepPreviousData,
  })
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: ['conversation', id],
    queryFn: async () => (await api.get<{ conversation: ConversationDetail }>(`/conversations/${id}`)).data.conversation,
    enabled: Boolean(id),
  })
}

export function useDeleteConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/conversations/${id}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}
