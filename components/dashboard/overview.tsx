'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Check, CircleHelp, MessageCircle, MessagesSquare, Plus, Sparkles } from 'lucide-react'
import { useMe } from '@/lib/queries/auth'
import { useStats, type Stats } from '@/lib/queries/stats'
import { formatRelativeTime } from '@/lib/utils'
import { EmptyState, PageHeading, Panel, Skeleton } from '@/components/ui/layout'

const RANGES = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
]

export function Overview() {
  const { data: user } = useMe()
  const [days, setDays] = useState(7)
  const { data: stats, isLoading } = useStats(days)

  // Computed after mount because the server and the browser can be in different time zones.
  const [greeting, setGreeting] = useState('Welcome back')
  useEffect(() => {
    const hour = new Date().getHours()
    setGreeting(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')
  }, [])

  const firstName = user?.name.split(' ')[0]

  return (
    <>
      <PageHeading
        eyebrow="YOUR WORKSPACE"
        title={`${greeting}${firstName ? `, ${firstName}` : ''}`}
        description="Here's what's happening with your company knowledge."
        action={
          <Link
            href="/dashboard/knowledge"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90"
          >
            <Plus className="size-4" />
            Add knowledge
          </Link>
        }
      />

      {isLoading || !stats ? <OverviewSkeleton /> : <OverviewBody stats={stats} days={days} onDaysChange={setDays} />}
    </>
  )
}

function OverviewBody({ stats, days, onDaysChange }: { stats: Stats; days: number; onDaysChange: (days: number) => void }) {
  const sourceCount = stats.knowledge.entries + stats.knowledge.documents
  const cards = [
    { label: 'Conversations', value: stats.conversations, note: `in the last ${days} days`, icon: MessageCircle },
    { label: 'Questions answered', value: stats.answered, note: 'from your knowledge', icon: MessagesSquare },
    { label: 'Knowledge sources', value: sourceCount, note: `${stats.knowledge.chunks} passages indexed`, icon: BookOpen },
    { label: 'Unanswered questions', value: stats.unanswered, note: 'missing from your knowledge', icon: CircleHelp },
  ]

  return (
    <>
      {(sourceCount === 0 || !stats.hasChatbotUrl) && <GetStarted hasKnowledge={sourceCount > 0} hasUrl={stats.hasChatbotUrl} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, note, icon: Icon }) => (
          <Panel key={label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{label}</p>
              <span className="grid size-9 place-items-center rounded-xl bg-accent/70 text-primary">
                <Icon className="size-[18px]" />
              </span>
            </div>
            <p className="mt-4 text-[28px] font-semibold tracking-tight">{value.toLocaleString()}</p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
          </Panel>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Conversation activity</h2>
              <p className="mt-1 text-xs text-muted-foreground">New conversations per day</p>
            </div>
            <select
              aria-label="Time range"
              value={days}
              onChange={(event) => onDaysChange(Number(event.target.value))}
              className="h-9 rounded-lg border border-border bg-card px-2 text-xs font-medium outline-none"
            >
              {RANGES.map((range) => (
                <option key={range.days} value={range.days}>
                  {range.label}
                </option>
              ))}
            </select>
          </div>
          <ActivityChart activity={stats.activity} />
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Knowledge sources</h2>
              <p className="mt-1 text-xs text-muted-foreground">Your assistant&apos;s foundation</p>
            </div>
            <Link href="/dashboard/knowledge" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted" aria-label="Manage knowledge">
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-6 flex flex-col gap-5">
            <SourceBar label="Text entries" value={stats.knowledge.entries} total={sourceCount} color="bg-primary" />
            <SourceBar label="Documents" value={stats.knowledge.documents} total={sourceCount} color="bg-indigo-300" />
          </div>
          <div className="mt-7 rounded-xl bg-muted/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Sparkles className="size-4 text-primary" />
              Keep your knowledge fresh
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">Updated information helps your assistant give more useful answers.</p>
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-semibold">Recent conversations</h2>
              <p className="mt-1 text-xs text-muted-foreground">Latest chats with your assistant</p>
            </div>
            <Link href="/dashboard/chat-history" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          {stats.recentConversations.length === 0 ? (
            <EmptyState icon={MessageCircle} title="No conversations yet" copy="Share your chatbot link and visitor chats will show up here." />
          ) : (
            <div className="divide-y divide-border">
              {stats.recentConversations.map((item) => (
                <Link key={item.id} href="/dashboard/chat-history" className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">V</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.firstQuestion}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {item.visitor} · {item.messageCount} messages
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{formatRelativeTime(item.lastActivityAt)}</span>
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <div className="border-b border-border px-5 py-4">
            <h2 className="font-semibold">Questions it couldn&apos;t answer</h2>
            <p className="mt-1 text-xs text-muted-foreground">Add these to your knowledge to close the gaps</p>
          </div>
          {stats.gaps.length === 0 ? (
            <EmptyState icon={Check} title="No gaps in this period" copy="Every question visitors asked was covered by your knowledge." />
          ) : (
            <div className="divide-y divide-border">
              {stats.gaps.map((gap, index) => (
                <div key={`${gap.createdAt}-${index}`} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <CircleHelp className="size-4" />
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm">{gap.question}</p>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{formatRelativeTime(gap.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}

function GetStarted({ hasKnowledge, hasUrl }: { hasKnowledge: boolean; hasUrl: boolean }) {
  const steps = [
    { done: hasKnowledge, title: 'Add your knowledge', copy: 'Write an entry or upload a PDF, Word or text file.', href: '/dashboard/knowledge', cta: 'Add knowledge' },
    { done: hasUrl, title: 'Generate your chatbot link', copy: 'Create the public page where visitors can ask questions.', href: '/dashboard/generate-url', cta: 'Generate link' },
  ]

  return (
    <Panel className="mb-5 border-primary/20 bg-accent/35 p-5 sm:p-6">
      <h2 className="font-semibold">Get your assistant live</h2>
      <p className="mt-1 text-xs text-muted-foreground">Two quick steps and visitors can start asking questions.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {steps.map((step) => (
          <div key={step.title} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
            <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${step.done ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>
              {step.done && <Check className="size-3.5" />}
            </span>
            <div>
              <p className="text-sm font-semibold">{step.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{step.copy}</p>
              {!step.done && (
                <Link href={step.href} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  {step.cta} <ArrowRight className="size-3" />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}

function SourceBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
      </div>
    </div>
  )
}

function ActivityChart({ activity }: { activity: Stats['activity'] }) {
  const max = Math.max(1, ...activity.map((item) => item.count))
  const label = (date: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date))

  return (
    <div className="mt-8">
      <div className="flex h-40 items-end gap-[3px] sm:gap-1">
        {activity.map((item) => (
          <div key={item.date} className="group relative flex h-full flex-1 items-end" title={`${label(item.date)}: ${item.count}`}>
            <div
              className={`w-full rounded-t-[3px] transition group-hover:opacity-75 ${item.count ? 'bg-primary/75' : 'bg-muted'}`}
              style={{ height: `${item.count ? Math.max(6, (item.count / max) * 100) : 3}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-[10px] text-muted-foreground">
        <span>{label(activity[0].date)}</span>
        <span>{label(activity[activity.length - 1].date)}</span>
      </div>
    </div>
  )
}

function OverviewSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-[124px] rounded-2xl" />
      ))}
    </div>
  )
}
