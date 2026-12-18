'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Bot, Check, Copy, ExternalLink, Globe2, RefreshCw, Sparkles, WandSparkles } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { COLOR_STYLES, CHATBOT_COLORS } from '@/lib/constants'
import { useMe } from '@/lib/queries/auth'
import { useChatbot, useGenerateChatbotUrl, useSaveChatbot, type Chatbot, type ChatbotConfig } from '@/lib/queries/chatbot'
import { cn } from '@/lib/utils'
import { CompanyBrand } from '@/components/chat/company-brand'
import { Button } from '@/components/ui/button'
import { Field, inputClass, textareaClass } from '@/components/ui/form'
import { PageHeading, Panel, Skeleton } from '@/components/ui/layout'
import { ConfirmDialog } from '@/components/ui/modal'

export function GenerateUrl() {
  const { data: chatbot, isLoading } = useChatbot()

  return (
    <>
      <PageHeading
        eyebrow="SHARE YOUR ASSISTANT"
        title="Generate chatbot URL"
        description="Configure a public chat page that answers only from your company knowledge."
      />
      {isLoading || !chatbot ? <Skeleton className="h-96 rounded-2xl" /> : <GenerateUrlForm chatbot={chatbot} />}
    </>
  )
}

function GenerateUrlForm({ chatbot }: { chatbot: Chatbot }) {
  const { data: user } = useMe()
  const save = useSaveChatbot()
  const generate = useGenerateChatbotUrl()

  const [config, setConfig] = useState<ChatbotConfig>({
    name: chatbot.name,
    welcome: chatbot.welcome,
    color: chatbot.color,
    instructions: chatbot.instructions,
    suggestedQuestions: [...chatbot.suggestedQuestions, '', '', '', ''].slice(0, 4),
    enabled: chatbot.enabled,
  })
  const [confirmRegenerate, setConfirmRegenerate] = useState(false)

  const update = <K extends keyof ChatbotConfig>(key: K, value: ChatbotConfig[K]) => setConfig((current) => ({ ...current, [key]: value }))

  const payload = (): ChatbotConfig => ({ ...config, suggestedQuestions: config.suggestedQuestions.map((q) => q.trim()).filter(Boolean) })

  const saveChanges = async () => {
    try {
      await save.mutateAsync(payload())
      toast.success('Chatbot settings saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const createUrl = async () => {
    try {
      // Save first so the public page always reflects what is on screen.
      await save.mutateAsync(payload())
      await generate.mutateAsync()
      toast.success('Your chatbot URL is ready')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setConfirmRegenerate(false)
    }
  }

  const toggleEnabled = async () => {
    const next = !config.enabled
    update('enabled', next)
    try {
      await save.mutateAsync({ ...payload(), enabled: next })
      toast.success(next ? 'Chatbot enabled' : 'Chatbot disabled')
    } catch (error) {
      update('enabled', !next)
      toast.error(getErrorMessage(error))
    }
  }

  const copyUrl = async () => {
    if (!chatbot.url) return
    try {
      await navigator.clipboard.writeText(chatbot.url)
      toast.success('Chatbot URL copied')
    } catch {
      toast.error('Could not copy the URL')
    }
  }

  const company = user?.company
  const busy = save.isPending || generate.isPending

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-5">
        <Panel className="p-5 sm:p-6">
          <SectionTitle icon={Bot} title="Company information" copy="Shown at the top of your public chat page." />
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4">
            <div className="min-w-0">
              {company && <CompanyBrand name={company.name} logo={company.logo} />}
              <p className="mt-1 truncate text-xs text-muted-foreground">{company?.website || 'No website added yet'}</p>
            </div>
            <Link href="/dashboard/settings/company" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Edit <ArrowRight className="size-3" />
            </Link>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <SectionTitle icon={WandSparkles} title="Chatbot configuration" copy="Make your assistant feel like part of your brand." />
          <div className="mt-5 flex flex-col gap-4">
            <Field label="Chatbot display name">
              <input value={config.name} maxLength={40} onChange={(e) => update('name', e.target.value)} className={inputClass} />
            </Field>

            <Field label="Welcome message">
              <textarea rows={2} maxLength={200} value={config.welcome} onChange={(e) => update('welcome', e.target.value)} className={textareaClass} />
            </Field>

            <Field label="Suggested questions" hint="Up to four quick prompts shown on the welcome screen. Leave empty to use sensible defaults.">
              <div className="grid gap-2">
                {config.suggestedQuestions.map((question, index) => (
                  <input
                    key={index}
                    value={question}
                    maxLength={80}
                    placeholder={`Suggestion ${index + 1}`}
                    onChange={(e) => update('suggestedQuestions', config.suggestedQuestions.map((item, i) => (i === index ? e.target.value : item)))}
                    className={inputClass}
                  />
                ))}
              </div>
            </Field>

            <Field label="Tone and style (optional)" hint="Guidance on how to sound. It can never make the assistant answer from outside your knowledge.">
              <textarea
                rows={3}
                maxLength={500}
                value={config.instructions}
                onChange={(e) => update('instructions', e.target.value)}
                placeholder="For example: Keep answers short and friendly."
                className={textareaClass}
              />
            </Field>

            <div>
              <p className="mb-2 text-sm font-medium">Theme color</p>
              <div className="flex gap-3">
                {CHATBOT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`${color} theme`}
                    aria-pressed={config.color === color}
                    onClick={() => update('color', color)}
                    className={cn(
                      'grid size-9 place-items-center rounded-full',
                      COLOR_STYLES[color].swatch,
                      config.color === color && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                    )}
                  >
                    {config.color === color && <Check className="size-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {chatbot.token ? (
            <Button variant="outline" onClick={toggleEnabled} disabled={busy}>
              {config.enabled ? 'Disable chatbot' : 'Enable chatbot'}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={saveChanges} loading={save.isPending && !generate.isPending}>
              Save changes
            </Button>
            <Button onClick={chatbot.token ? () => setConfirmRegenerate(true) : createUrl} loading={generate.isPending} disabled={busy}>
              {chatbot.token ? <RefreshCw className="size-4" /> : <Sparkles className="size-4" />}
              {chatbot.token ? 'Regenerate URL' : 'Generate URL'}
            </Button>
          </div>
        </div>

        {chatbot.url && (
          <Panel className="border-primary/20 bg-accent/35 p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Check className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">{config.enabled ? 'Your chatbot is ready to share' : 'Your chatbot is currently disabled'}</h2>
                <p className="mt-1 text-xs text-muted-foreground">Anyone with this link can chat with your assistant.</p>
                <div className="mt-4 flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-2">
                  <code className="min-w-0 flex-1 truncate px-1 text-xs">{chatbot.url}</code>
                  <Button onClick={copyUrl} className="h-8 shrink-0 px-3 text-xs">
                    <Copy className="size-3.5" />
                    Copy
                  </Button>
                </div>
                <a href={chatbot.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  Open chatbot <ExternalLink className="size-3.5" />
                </a>
              </div>
            </div>
          </Panel>
        )}
      </div>

      <Panel className="p-5 xl:sticky xl:top-24">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Preview</h2>
            <p className="mt-1 text-xs text-muted-foreground">What visitors will see</p>
          </div>
          <span className="grid size-9 place-items-center rounded-xl bg-accent/60 text-primary">
            <Globe2 className="size-4" />
          </span>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-border">
          <div className="flex h-14 items-center border-b border-border bg-card px-3">
            {company && <CompanyBrand name={company.name} logo={company.logo} />}
          </div>
          <div className="min-h-44 bg-muted/30 p-4 text-center">
            <span className={cn('mx-auto grid size-10 place-items-center rounded-xl text-white', COLOR_STYLES[config.color].solid)}>
              <Sparkles className="size-5" />
            </span>
            <p className="mt-3 text-sm font-semibold">{config.name || 'Assistant'}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{config.welcome}</p>
          </div>
          <div className="border-t border-border p-2">
            <div className="flex h-9 items-center justify-between rounded-lg border border-border px-3 text-[10px] text-muted-foreground">
              Ask a question... <ArrowRight className="size-3.5" />
            </div>
          </div>
        </div>
      </Panel>

      <ConfirmDialog
        open={confirmRegenerate}
        title="Generate a new URL?"
        description="The current link will stop working right away. Anyone who has it will need the new one."
        confirmLabel="Generate new URL"
        loading={generate.isPending}
        onConfirm={createUrl}
        onClose={() => setConfirmRegenerate(false)}
      />
    </div>
  )
}

function SectionTitle({ icon: Icon, title, copy }: { icon: typeof Bot; title: string; copy: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-accent/60 text-primary">
        <Icon className="size-5" />
      </span>
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{copy}</p>
      </div>
    </div>
  )
}
