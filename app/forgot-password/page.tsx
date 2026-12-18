import type { Metadata } from 'next'
import { AuthFrame } from '@/components/auth/auth-frame'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'

export const metadata: Metadata = { title: 'Forgot password' }

export default function ForgotPasswordPage() {
  return (
    <AuthFrame title="Forgot your password?" description="Enter your email and we'll send you a code to reset it.">
      <ForgotPasswordForm />
    </AuthFrame>
  )
}
