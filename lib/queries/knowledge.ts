import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'

export type KnowledgeEntry = { id: string; title: string; body: string; category: string; updatedAt: string }
export type KnowledgeInput = { title: string; category: string; body: string }

const key = ['knowledge'] as const

export function useKnowledge() {
  return useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{ entries: KnowledgeEntry[] }>('/knowledge')).data.entries,
  })
}

/** Knowledge changes also change the numbers on the overview page, so both caches are refreshed. */
function useRefreshKnowledge() {
  const queryClient = useQueryClient()
  return () => Promise.all([queryClient.invalidateQueries({ queryKey: key }), queryClient.invalidateQueries({ queryKey: ['stats'] })])
}

export function useSaveKnowledge() {
  const refresh = useRefreshKnowledge()
  return useMutation({
    mutationFn: async ({ id, ...input }: KnowledgeInput & { id?: string }) => {
      // Embedding a long entry can take a few seconds, so this call gets a longer timeout.
      const config = { timeout: 90_000 }
      return id ? (await api.put(`/knowledge/${id}`, input, config)).data : (await api.post('/knowledge', input, config)).data
    },
    onSuccess: refresh,
  })
}

export function useDeleteKnowledge() {
  const refresh = useRefreshKnowledge()
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/knowledge/${id}`)).data,
    onSuccess: refresh,
  })
}
