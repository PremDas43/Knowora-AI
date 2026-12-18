'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LockKeyhole, Save, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useChangePassword, useMe, useUpdateProfile } from '@/lib/queries/auth'
import { changePasswordFormSchema, type ChangePasswordFormInput } from '@/lib/validations/auth'
import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, inputClass } from '@/components/ui/form'
import { PageHeading, Panel, Skeleton } from '@/components/ui/layout'

export function AccountSettings() {
  const { data: user } = useMe()
  if (!user) return <Skeleton className="h-80 rounded-2xl" />

  return (
    <>
      <PageHeading eyebrow="PERSONAL PREFERENCES" title="Account settings" description="Manage your profile and sign-in details." />
      <div className="grid gap-5 xl:grid-cols-2">
        <ProfileForm name={user.name} email={user.email} />
        <PasswordForm />
      </div>
    </>
  )
}

function ProfileForm({ name: initialName, email }: { name: string; email: string }) {
  const update = useUpdateProfile()
  const [name, setName] = useState(initialName)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await update.mutateAsync({ name })
      toast.success('Profile updated')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <UserRound className="size-4 text-primary" />
            Profile
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Update the name shown in your workspace.</p>
        </div>

        <Field label="Your name">
          <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} required className={inputClass} />
        </Field>

        <Field label="Email address" hint="Your email is verified and can't be changed here.">
          <input value={email} readOnly disabled className={inputClass} />
        </Field>

        <Button type="submit" loading={update.isPending} className="w-fit">
          {!update.isPending && <Save className="size-4" />}
          Update profile
        </Button>
      </form>
    </Panel>
  )
}

function PasswordForm() {
  const change = useChangePassword()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  })

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await change.mutateAsync({ currentPassword, newPassword })
      toast.success('Password updated. Other devices were signed out.')
      reset()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  })

  return (
    <Panel className="p-5 sm:p-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <LockKeyhole className="size-4 text-primary" />
            Change password
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Use at least 8 characters with a letter and a number.</p>
        </div>

        <Field label="Current password" error={errors.currentPassword?.message}>
          <PasswordInput autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field label="New password" error={errors.newPassword?.message}>
          <PasswordInput autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <Field label="Confirm new password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...register('confirm')} />
        </Field>

        <Button type="submit" variant="outline" loading={change.isPending} className="w-fit">
          {!change.isPending && <LockKeyhole className="size-4" />}
          Change password
        </Button>
      </form>
    </Panel>
  )
}
