'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useRegister } from '@/lib/queries/auth'
import { registerFormSchema, type RegisterFormInput, type RegisterFormOutput } from '@/lib/validations/auth'
import { Field, inputClass } from '@/components/ui/form'
import { PasswordInput } from '@/components/auth/password-input'
import { SubmitButton } from '@/components/auth/submit-button'

export function RegisterForm() {
  const router = useRouter()
  const registerAccount = useRegister()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', company: '', email: '', website: '', password: '', confirm: '' },
  })

  const onSubmit = handleSubmit(async ({ name, company, email, website, password }) => {
    try {
      await registerAccount.mutateAsync({ name, company, email, website, password })
      toast.success('We sent a 6-digit code to your email')
      router.push(`/verify-otp?email=${encodeURIComponent(email)}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field label="Your name" error={errors.name?.message}>
          <input autoComplete="name" placeholder="Alex Morgan" className={inputClass} {...register('name')} />
        </Field>

        <Field label="Company name" error={errors.company?.message}>
          <input autoComplete="organization" placeholder="Acme Technologies" className={inputClass} {...register('company')} />
        </Field>

        <Field label="Work email" error={errors.email?.message}>
          <input type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} {...register('email')} />
        </Field>

        <Field label="Website (optional)" error={errors.website?.message} hint="Visitors can click your logo or name to reach this site.">
          <input autoComplete="url" placeholder="yourcompany.com" className={inputClass} {...register('website')} />
        </Field>

        <Field label="Password" error={errors.password?.message} hint="At least 8 characters with a letter and a number.">
          <PasswordInput autoComplete="new-password" placeholder="Create a password" {...register('password')} />
        </Field>

        <Field label="Confirm password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" placeholder="Enter your password again" {...register('confirm')} />
        </Field>

        <SubmitButton loading={registerAccount.isPending}>Create account</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have a workspace?{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </>
  )
}
