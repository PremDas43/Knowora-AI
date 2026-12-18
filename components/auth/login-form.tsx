'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { getErrorCode, getErrorMessage } from '@/lib/api/client'
import { useLogin } from '@/lib/queries/auth'
import { loginSchema, type LoginInput } from '@/lib/validations/auth'
import { safeNextPath } from '@/lib/utils'
import { Field, inputClass } from '@/components/ui/form'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter()
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values)
      toast.success('Welcome back to Knowora AI')
      router.replace(safeNextPath(next))
      router.refresh()
    } catch (error) {
      // The account exists but the email was never confirmed. The server already sent a new code.
      if (getErrorCode(error) === 'EMAIL_NOT_VERIFIED') {
        toast.info('Please verify your email first. We sent you a new code.')
        router.push(`/verify-otp?email=${encodeURIComponent(values.email)}`)
        return
      }
      toast.error(getErrorMessage(error))
    }
  })

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} {...register('email')} />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" placeholder="Your password" {...register('password')} />
        </Field>

        <div className="-mt-1 flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <SubmitButton loading={login.isPending}>Sign in</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Knowora?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </>
  )
}
