import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'

export type DocumentItem = { id: string; name: string; extension: string; size: number; chunkCount: number; createdAt: string }

const key = ['documents'] as const

export function useDocuments() {
  return useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{ documents: DocumentItem[] }>('/documents')).data.documents,
  })
}

function useRefreshDocuments() {
  const queryClient = useQueryClient()
  return () => Promise.all([queryClient.invalidateQueries({ queryKey: key }), queryClient.invalidateQueries({ queryKey: ['stats'] })])
}

export function useUploadDocument() {
  const refresh = useRefreshDocuments()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      // Reading and embedding a large file is slow, so give it plenty of time.
      return (await api.post<{ document: DocumentItem }>('/documents', form, { timeout: 180_000 })).data.document
    },
    onSuccess: refresh,
  })
}

export function useDeleteDocument() {
  const refresh = useRefreshDocuments()
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/documents/${id}`)).data,
    onSuccess: refresh,
  })
}
