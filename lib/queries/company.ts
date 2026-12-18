import { useMutation } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { useSetMe, type PublicUser } from '@/lib/queries/auth'

export function useUpdateCompany() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async (input: { name: string; website: string; description: string }) =>
      (await api.put<{ user: PublicUser }>('/company', input)).data.user,
    onSuccess: setMe,
  })
}

export function useUploadLogo() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('logo', file)
      return (await api.post<{ user: PublicUser }>('/company/logo', form)).data.user
    },
    onSuccess: setMe,
  })
}

export function useRemoveLogo() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async () => (await api.delete<{ user: PublicUser }>('/company/logo')).data.user,
    onSuccess: setMe,
  })
}
