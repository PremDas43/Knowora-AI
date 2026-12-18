'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, LoaderCircle, MessageCircle, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useConversation, useConversations, useDeleteConversation } from '@/lib/queries/conversations'
import { cn, formatRelativeTime } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState, ListSkeleton, PageHeading, Panel } from '@/components/ui/layout'
import { Modal } from '@/components/ui/modal'

export function ChatHistory() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, isLoading } = useConversations(page, query)

  // Wait for a short pause in typing before hitting the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const conversations = data?.conversations ?? []

  return (
    <>
      <PageHeading eyebrow="VISITOR INSIGHTS" title="Chat history" description="See how visitors are using your assistant." />

      <Panel className="overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
          <h2 className="text-sm font-semibold">
            Conversations <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{data?.total ?? 0}</span>
          </h2>
          <label className="relative block sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search conversations"
              placeholder="Search first question..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            />
          </label>
        </div>

        {isLoading ? (
          <ListSkeleton rows={5} />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title={query ? 'No conversations found' : 'No conversations yet'}
            copy={query ? 'Try another search term.' : 'Once visitors chat with your assistant, their conversations will appear here.'}
          />
        ) : (
          <div className="divide-y divide-border">
            {conversations.map((item) => (
              <button key={item.id} onClick={() => setOpenId(item.id)} className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-muted/30 sm:px-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground">V</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.firstQuestion}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {item.visitor} · {item.messageCount} messages
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{formatRelativeTime(item.lastActivityAt)}</span>
              </button>
            ))}
          </div>
        )}

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Page {data.page} of {data.pages}
            </span>
            <div className="flex gap-1">
              <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="grid size-8 place-items-center rounded-lg border border-border disabled:opacity-40">
                <ChevronLeft className="size-4" />
              </button>
              <button aria-label="Next page" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="grid size-8 place-items-center rounded-lg border border-border disabled:opacity-40">
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </Panel>

      <ConversationDialog id={openId} onClose={() => setOpenId(null)} />
    </>
  )
}

function ConversationDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: conversation, isLoading } = useConversation(id)
  const remove = useDeleteConversation()

  const deleteConversation = async () => {
    if (!id) return
    try {
      await remove.mutateAsync(id)
      toast.success('Conversation deleted')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const copyTranscript = async () => {
    if (!conversation) return
    const text = conversation.messages.map((m) => `${m.role === 'user' ? conversation.visitor : 'Assistant'}: ${m.content}`).join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Conversation copied')
    } catch {
      toast.error('Could not copy the conversation')
    }
  }

  return (
    <Modal open={id !== null} title="Conversation details" description={conversation?.visitor} onClose={onClose} className="max-w-xl">
      {isLoading || !conversation ? (
        <div className="grid place-items-center py-10">
          <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {conversation.messages.map((message) => (
              <div key={message.id} className={cn('flex flex-col', message.role === 'user' ? 'items-end' : 'items-start')}>
                <span className="mb-1 text-[10px] text-muted-foreground">
                  {message.role === 'user' ? conversation.visitor : 'Assistant'} · {formatRelativeTime(message.createdAt)}
                </span>
                <p
                  className={cn(
                    'max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6',
                    message.role === 'user' ? 'bg-primary text-primary-foreground' : 'border border-border bg-muted/50',
                    !message.grounded && 'border-amber-400/60',
                  )}
                >
                  {message.content}
                </p>
                {!message.grounded && <span className="mt-1 text-[10px] text-amber-600">Not covered by your knowledge</span>}
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-between gap-2 border-t border-border pt-4">
            <Button variant="ghost" onClick={deleteConversation} loading={remove.isPending} className="text-destructive hover:text-destructive">
              <Trash2 className="size-4" />
              Delete
            </Button>
            <Button variant="outline" onClick={copyTranscript}>
              Copy transcript
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}
