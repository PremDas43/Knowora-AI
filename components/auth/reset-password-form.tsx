'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useCountdown } from '@/lib/hooks/use-countdown'
import { useForgotPassword, useResetPassword } from '@/lib/queries/auth'
import { resetFormSchema, type ResetFormInput, type ResetFormOutput } from '@/lib/validations/auth'
import { Field } from '@/components/ui/form'
import { OtpInput } from '@/components/auth/otp-input'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'

export function ResetPasswordForm({ email }: { email: string }) {
  const router = useRouter()
  const resetPassword = useResetPassword()
  const resendCode = useForgotPassword()
  const { secondsLeft, restart } = useCountdown(60)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormInput, unknown, ResetFormOutput>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { code: '', password: '', confirm: '' },
  })

  const onSubmit = handleSubmit(async ({ code, password }) => {
    try {
      await resetPassword.mutateAsync({ email, code, password })
      toast.success('Password updated. Please sign in with your new password.')
      router.replace('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  const sendAgain = async () => {
    try {
      await resendCode.mutateAsync(email)
      restart()
      toast.success('If that email has an account, a new code is on its way')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  if (!email) {
    return (
      <p className="text-sm text-muted-foreground">
        Start by telling us your email.{' '}
        <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
          Go to forgot password
        </Link>
        .
      </p>
    )
  }

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <p className="text-sm text-muted-foreground">
          Enter the code we sent to <strong className="text-foreground">{email}</strong> and choose a new password.
        </p>

        <Field label="Verification code" error={errors.code?.message}>
          <Controller control={control} name="code" render={({ field }) => <OtpInput value={field.value} onChange={field.onChange} />} />
        </Field>

        <Field label="New password" error={errors.password?.message} hint="At least 8 characters with a letter and a number.">
          <PasswordInput autoComplete="new-password" placeholder="Choose a new password" {...register('password')} />
        </Field>

        <Field label="Confirm password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" placeholder="Enter your password again" {...register('confirm')} />
        </Field>

        <SubmitButton loading={resetPassword.isPending}>Update password</SubmitButton>

        <button
          type="button"
          onClick={sendAgain}
          disabled={secondsLeft > 0 || resendCode.isPending}
          className="text-center text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
        >
          {secondsLeft > 0 ? `Send a new code in ${secondsLeft}s` : 'Send a new code'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1 font-medium text-primary">
          <ArrowLeft className="size-3.5" /> Back to sign in
        </Link>
      </p>
    </>
  )
}
