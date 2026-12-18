'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useForgotPassword } from '@/lib/queries/auth'
import { emailOnlySchema, type EmailOnlyInput } from '@/lib/validations/auth'
import { Field, inputClass } from '@/components/ui/form'
import { SubmitButton } from '@/components/auth/submit-button'

export function ForgotPasswordForm() {
  const router = useRouter()
  const forgotPassword = useForgotPassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailOnlyInput>({ resolver: zodResolver(emailOnlySchema), defaultValues: { email: '' } })

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await forgotPassword.mutateAsync(email)
      // The server answers the same way for unknown emails, so the wording stays neutral too.
      toast.success('If that email has an account, a reset code is on its way')
      router.push(`/reset-password?email=${encodeURIComponent(email)}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} {...register('email')} />
        </Field>
        <SubmitButton loading={forgotPassword.isPending}>Send reset code</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1 font-medium text-primary">
          <ArrowLeft className="size-3.5" /> Back to sign in
        </Link>
      </p>
    </>
  )
}
