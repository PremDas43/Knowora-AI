import type { Metadata } from 'next'
import { AuthFrame } from '@/components/auth/auth-frame'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata: Metadata = { title: 'Reset password' }

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email = '' } = await searchParams

  return (
    <AuthFrame title="Set a new password" description="Choose a strong password for your account.">
      <ResetPasswordForm email={email} />
    </AuthFrame>
  )
}
