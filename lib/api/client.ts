import axios, { isAxiosError } from 'axios'

/**
 * Browser API client. `withCredentials` makes sure the httpOnly session cookie is sent with every call.
 * (Server components use fetch instead, see lib/server/server-fetch.ts.)
 */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 30_000,
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // A 401 inside the dashboard means the session ended. Going through session-expired clears the stale cookie.
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/dashboard')
    ) {
      window.location.assign('/api/auth/session-expired')
    }
    return Promise.reject(error)
  },
)

type ErrorBody = { error?: string; code?: string; fields?: Record<string, string> }

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (isAxiosError<ErrorBody>(error)) {
    if (error.response?.data?.error) return error.response.data.error
    if (error.code === 'ECONNABORTED') return 'The request took too long. Please try again.'
    if (!error.response) return 'Cannot reach the server. Check your connection and try again.'
  }
  return fallback
}

export function getErrorCode(error: unknown) {
  return isAxiosError<ErrorBody>(error) ? error.response?.data?.code : undefined
}
