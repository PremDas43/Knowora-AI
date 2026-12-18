import type { Metadata } from 'next'
import { AuthFrame } from '@/components/auth/auth-frame'
import { OtpForm } from '@/components/auth/otp-form'

export const metadata: Metadata = { title: 'Verify your email' }

export default async function VerifyOtpPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email = '' } = await searchParams

  return (
    <AuthFrame title="Verify your email" description="Enter the 6-digit code we sent to your inbox.">
      <OtpForm email={email} />
    </AuthFrame>
  )
}
