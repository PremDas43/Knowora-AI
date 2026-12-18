import type { Metadata } from 'next'
import { AuthFrame } from '@/components/auth/auth-frame'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = { title: 'Create your workspace' }

export default function RegisterPage() {
  return (
    <AuthFrame title="Create your workspace" description="Start making your company knowledge easy to find.">
      <RegisterForm />
    </AuthFrame>
  )
}
