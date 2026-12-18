import type { Metadata } from 'next'
import { AuthFrame } from '@/components/auth/auth-frame'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams

  return (
    <AuthFrame title="Welcome back" description="Sign in to your Knowora workspace.">
      <LoginForm next={next} />
    </AuthFrame>
  )
}
