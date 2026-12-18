'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, Check, Copy, Sparkles, SquarePen, Square } from 'lucide-react'
import { COLOR_STYLES, type ChatbotColor } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { CompanyBrand } from '@/components/chat/company-brand'
import { Markdown } from '@/components/chat/markdown'
import { useChatStream, type ChatMessage } from '@/components/chat/use-chat-stream'

export type PublicChatProps = {
  token: string
  company: { name: string; website: string; logo: string }
  bot: { name: string; welcome: string; color: ChatbotColor; suggestedQuestions: string[] }
}

export function PublicChat({ token, company, bot }: PublicChatProps) {
  const { messages, isStreaming, send, stop, reset } = useChatStream(token)
  const [draft, setDraft] = useState('')
  const scroller = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const accent = COLOR_STYLES[bot.color].solid

  const suggestions =
    bot.suggestedQuestions.length > 0
      ? bot.suggestedQuestions
      : [`What does ${company.name} do?`, 'How can I get in touch?', `Tell me about ${company.name}'s products or services`]

  // Follow the answer as it grows, unless the visitor scrolled up to re-read something.
  useEffect(() => {
    const element = scroller.current
    if (element && stickToBottom.current) element.scrollTop = element.scrollHeight
  }, [messages])

  const submit = useCallback(
    (text: string) => {
      if (!text.trim() || isStreaming) return
      stickToBottom.current = true
      setDraft('')
      send(text)
    },
    [isStreaming, send],
  )

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
        <CompanyBrand name={company.name} logo={company.logo} website={company.website} />
        {messages.length > 0 && (
          <button
            onClick={reset}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted"
          >
            <SquarePen className="size-3.5" />
            New chat
          </button>
        )}
      </header>

      <div
        ref={scroller}
        onScroll={(event) => {
          const { scrollTop, scrollHeight, clientHeight } = event.currentTarget
          stickToBottom.current = scrollHeight - scrollTop - clientHeight < 80
        }}
        className="flex-1 overflow-y-auto"
      >
        {messages.length === 0 ? (
          <Welcome company={company.name} bot={bot} accent={accent} suggestions={suggestions} onPick={submit} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
            {messages.map((message) => (
              <Message key={message.id} message={message} accent={accent} botName={bot.name} />
            ))}
          </div>
        )}
      </div>

      <footer className="shrink-0 px-4 pb-4 pt-2 sm:px-6">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit(draft)
          }}
          className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-border bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-ring/25"
        >
          <textarea
            value={draft}
            rows={1}
            maxLength={1000}
            aria-label="Your question"
            placeholder={`Ask ${company.name} anything...`}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                submit(draft)
              }
            }}
            // Grows with the text up to about six lines.
            ref={(element) => {
              if (!element) return
              element.style.height = 'auto'
              element.style.height = `${Math.min(element.scrollHeight, 144)}px`
            }}
            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-5 outline-none placeholder:text-muted-foreground"
          />
          {isStreaming ? (
            <button type="button" onClick={stop} aria-label="Stop answering" className={cn('grid size-10 shrink-0 place-items-center rounded-full text-white', accent)}>
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Send"
              disabled={!draft.trim()}
              className={cn('grid size-10 shrink-0 place-items-center rounded-full text-white transition disabled:opacity-40', accent)}
            >
              <ArrowUp className="size-[18px]" />
            </button>
          )}
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
          Answers come from {company.name}&apos;s own knowledge base. Powered by Knowora AI.
        </p>
      </footer>
    </div>
  )
}

function Welcome({
  company,
  bot,
  accent,
  suggestions,
  onPick,
}: {
  company: string
  bot: PublicChatProps['bot']
  accent: string
  suggestions: string[]
  onPick: (question: string) => void
}) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-5 py-10 text-center">
      <span className={cn('grid size-14 place-items-center rounded-2xl text-white shadow-sm', accent)}>
        <Sparkles className="size-7" />
      </span>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">Hi, welcome to {company}</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        {bot.welcome || `I'm ${bot.name}.`} Ask me anything you&apos;d like to know about {company}. We&apos;d love to tell you about ourselves.
      </p>

      <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
        {suggestions.map((question) => (
          <button
            key={question}
            onClick={() => onPick(question)}
            className="rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition hover:border-primary/40 hover:bg-muted/50"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  )
}

function Message({ message, accent, botName }: { message: ChatMessage; accent: string; botName: string }) {
  const [copied, setCopied] = useState(false)

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-muted px-4 py-2.5 text-sm leading-6">{message.content}</p>
      </div>
    )
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard access can be blocked, there is nothing useful to show in that case.
    }
  }

  return (
    <div className="flex gap-3">
      <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-full text-white', accent)} title={botName}>
        <Sparkles className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        {message.content ? (
          <div className={cn('break-words text-sm leading-7', message.failed && 'text-destructive')}>
            <Markdown>{message.content}</Markdown>
            {message.streaming && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-foreground" />}
          </div>
        ) : (
          <TypingDots />
        )}

        {!message.streaming && message.sources && message.sources.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">Sources:</span>
            {message.sources.map((source) => (
              <span key={source.title} className="max-w-[220px] truncate rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                {source.title}
              </span>
            ))}
          </div>
        )}

        {!message.streaming && message.content && !message.failed && (
          <button onClick={copy} className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex h-7 items-center gap-1" aria-label="Assistant is typing">
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="size-2 animate-bounce rounded-full bg-muted-foreground/50" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </div>
  )
}
