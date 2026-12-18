'use client'

import { useRef, useState } from 'react'
import { Building2, ImagePlus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useMe } from '@/lib/queries/auth'
import { useRemoveLogo, useUpdateCompany, useUploadLogo } from '@/lib/queries/company'
import { Button } from '@/components/ui/button'
import { CompanyAvatar } from '@/components/ui/company-avatar'
import { Field, inputClass, textareaClass } from '@/components/ui/form'
import { PageHeading, Panel, Skeleton } from '@/components/ui/layout'

export function CompanySettings() {
  const { data: user } = useMe()
  if (!user) return <Skeleton className="h-96 rounded-2xl" />

  return (
    <>
      <PageHeading eyebrow="WORKSPACE PROFILE" title="Company settings" description="Manage your public company details and brand identity." />
      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <CompanyForm company={user.company} />
        <LogoCard name={user.company.name} logo={user.company.logo} />
      </div>
    </>
  )
}

function CompanyForm({ company }: { company: { name: string; website: string; description: string } }) {
  const update = useUpdateCompany()
  const [name, setName] = useState(company.name)
  const [website, setWebsite] = useState(company.website)
  const [description, setDescription] = useState(company.description)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await update.mutateAsync({ name, website, description })
      toast.success('Company settings saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="size-4 text-primary" />
            Company information
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Your assistant also uses this to introduce your company.</p>
        </div>

        <Field label="Company name">
          <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} required className={inputClass} />
        </Field>

        <Field label="Website" hint="Visitors can click your logo or name on the chat page to reach this site.">
          <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="yourcompany.com" className={inputClass} />
        </Field>

        <Field label="Company description" hint="A short description helps the assistant tell visitors who you are.">
          <textarea rows={4} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} className={textareaClass} />
        </Field>

        <Button type="submit" loading={update.isPending} className="w-fit">
          {!update.isPending && <Save className="size-4" />}
          Save changes
        </Button>
      </form>
    </Panel>
  )
}

function LogoCard({ name, logo }: { name: string; logo: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useUploadLogo()
  const remove = useRemoveLogo()

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      await upload.mutateAsync(file)
      toast.success('Logo updated')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const removeLogo = async () => {
    try {
      await remove.mutateAsync()
      toast.success('Logo removed')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <h2 className="text-sm font-semibold">Company logo</h2>
      <p className="mt-1 text-xs text-muted-foreground">PNG, JPG, WebP or SVG up to 5 MB. We shrink it automatically.</p>

      <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
        <CompanyAvatar name={name} logo={logo} className="size-20 rounded-2xl text-2xl" />

        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
        <Button variant="outline" loading={upload.isPending} onClick={() => inputRef.current?.click()} className="mt-4 h-9 text-xs">
          {!upload.isPending && <ImagePlus className="size-4" />}
          {logo ? 'Replace logo' : 'Upload logo'}
        </Button>

        {logo && (
          <button type="button" onClick={removeLogo} disabled={remove.isPending} className="mt-3 inline-flex items-center gap-1 text-xs text-destructive disabled:opacity-60">
            <Trash2 className="size-3.5" />
            Remove logo
          </button>
        )}
      </div>

      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Your logo appears at the top of your public chat page. Without one, your company name is shown instead.
      </p>
    </Panel>
  )
}
