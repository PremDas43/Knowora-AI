import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { PublicUser } from '@/lib/http/serializers'

export type { PublicUser }

export const meQueryKey = ['me'] as const

export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async () => (await api.get<{ user: PublicUser }>('/auth/me')).data.user,
    staleTime: 5 * 60_000,
  })
}

/** Writes a fresh user object into the cache after something about the account changed. */
export function useSetMe() {
  const queryClient = useQueryClient()
  return (user: PublicUser) => queryClient.setQueryData(meQueryKey, user)
}

export function useLogin() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) =>
      (await api.post<{ user: PublicUser }>('/auth/login', input)).data.user,
    onSuccess: setMe,
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: { name: string; company: string; email: string; website?: string; password: string }) =>
      (await api.post<{ email: string }>('/auth/register', input)).data,
  })
}

export function useVerifyOtp() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async (input: { email: string; code: string }) =>
      (await api.post<{ user: PublicUser }>('/auth/verify-otp', input)).data.user,
    onSuccess: setMe,
  })
}

export function useResendOtp() {
  return useMutation({ mutationFn: async (email: string) => (await api.post('/auth/resend-otp', { email })).data })
}

export function useForgotPassword() {
  return useMutation({ mutationFn: async (email: string) => (await api.post('/auth/forgot-password', { email })).data })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: { email: string; code: string; password: string }) =>
      (await api.post('/auth/reset-password', input)).data,
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: { currentPassword: string; newPassword: string }) =>
      (await api.post('/auth/change-password', input)).data,
  })
}

export function useUpdateProfile() {
  const setMe = useSetMe()
  return useMutation({
    mutationFn: async (input: { name: string }) => (await api.patch<{ user: PublicUser }>('/account', input)).data.user,
    onSuccess: setMe,
  })
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => (await api.post('/auth/logout')).data,
    // A full page load drops every cached query, so nothing from this account lingers in memory.
    onSettled: () => window.location.assign('/login'),
  })
}
