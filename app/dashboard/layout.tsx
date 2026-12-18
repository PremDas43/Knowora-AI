import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { DashboardShell } from '@/components/dashboard/shell'
import { serverFetch } from '@/lib/server/server-fetch'
import type { PublicUser } from '@/lib/http/serializers'

export const metadata: Metadata = { title: { default: 'Dashboard', template: '%s | Knowora AI' }, robots: { index: false } }

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { status, data } = await serverFetch<{ user: PublicUser }>('/auth/me', { withCookies: true })

  // proxy.ts only checks the cookie signature. This confirms the session still exists, for example after a password reset.
  if (status === 401) redirect('/api/auth/session-expired')
  if (!data) throw new Error('Could not load your account. Please refresh the page.')

  return <DashboardShell initialUser={data.user}>{children}</DashboardShell>
}
