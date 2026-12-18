'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useCountdown } from '@/lib/hooks/use-countdown'
import { useResendOtp, useVerifyOtp } from '@/lib/queries/auth'
import { OtpInput } from '@/components/auth/otp-input'
import { SubmitButton } from '@/components/auth/submit-button'

export function OtpForm({ email }: { email: string }) {
  const router = useRouter()
  const verify = useVerifyOtp()
  const resend = useResendOtp()
  const [code, setCode] = useState('')
  // A code was sent a moment ago, so the resend button starts out locked.
  const { secondsLeft, restart } = useCountdown(60)

  const submit = async (value: string) => {
    if (value.length !== 6 || verify.isPending) return
    try {
      await verify.mutateAsync({ email, code: value })
      toast.success('Email verified. Your workspace is ready.')
      router.replace('/dashboard')
      router.refresh()
    } catch (error) {
      setCode('')
      toast.error(getErrorMessage(error))
    }
  }

  const resendCode = async () => {
    try {
      await resend.mutateAsync(email)
      restart()
      toast.success('A new code is on its way')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  if (!email) {
    return (
      <p className="text-sm text-muted-foreground">
        We need your email to verify it.{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Start from the sign-up page
        </Link>
        .
      </p>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit(code)
      }}
      className="flex flex-col gap-5"
    >
      <div>
        <p className="text-sm text-muted-foreground">
          We sent a code to <strong className="text-foreground">{email}</strong>
        </p>
        <div className="mt-3">
          <OtpInput
            value={code}
            disabled={verify.isPending}
            onChange={(value) => {
              setCode(value)
              if (value.length === 6) submit(value)
            }}
          />
        </div>
      </div>

      <SubmitButton loading={verify.isPending}>Verify email</SubmitButton>

      <div className="flex items-center justify-between text-sm">
        <Link href="/register" className="text-muted-foreground hover:text-foreground">
          Use a different email
        </Link>
        <button
          type="button"
          onClick={resendCode}
          disabled={secondsLeft > 0 || resend.isPending}
          className="font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
        >
          {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
        </button>
      </div>
    </form>
  )
}
