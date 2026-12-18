import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { ChatbotColor } from '@/lib/constants'

export type { ChatbotColor }

export type ChatbotConfig = {
  name: string
  welcome: string
  color: ChatbotColor
  instructions: string
  suggestedQuestions: string[]
  enabled: boolean
}

export type Chatbot = ChatbotConfig & { token: string | null; url: string | null }

const key = ['chatbot'] as const

export function useChatbot() {
  return useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{ chatbot: Chatbot }>('/chatbot')).data.chatbot,
  })
}

export function useSaveChatbot() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ChatbotConfig) => (await api.put<{ chatbot: Chatbot }>('/chatbot', input)).data.chatbot,
    onSuccess: (chatbot) => queryClient.setQueryData(key, chatbot),
  })
}

export function useGenerateChatbotUrl() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => (await api.post<{ chatbot: Chatbot }>('/chatbot/token')).data.chatbot,
    onSuccess: (chatbot) => {
      queryClient.setQueryData(key, chatbot)
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}
