'use client'

import { useMemo, useState } from 'react'
import { Check, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { KNOWLEDGE_CATEGORIES } from '@/lib/constants'
import { useDeleteKnowledge, useKnowledge, useSaveKnowledge, type KnowledgeEntry } from '@/lib/queries/knowledge'
import { formatRelativeTime } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Field, inputClass, textareaClass } from '@/components/ui/form'
import { EmptyState, ListSkeleton, PageHeading, Panel } from '@/components/ui/layout'
import { ConfirmDialog, Modal } from '@/components/ui/modal'

export function Knowledge() {
  const { data: entries = [], isLoading } = useKnowledge()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  // `null` closed, `'new'` creating, otherwise the entry being edited.
  const [editing, setEditing] = useState<KnowledgeEntry | 'new' | null>(null)
  const [deleting, setDeleting] = useState<KnowledgeEntry | null>(null)
  const deleteEntry = useDeleteKnowledge()

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter(
      (entry) => (category === 'All' || entry.category === category) && `${entry.title} ${entry.body}`.toLowerCase().includes(needle),
    )
  }, [entries, query, category])

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await deleteEntry.mutateAsync(deleting.id)
      toast.success('Entry deleted')
      setDeleting(null)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="COMPANY KNOWLEDGE"
        title="Knowledge base"
        description="Add the information your assistant needs to give great answers."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" />
            Add entry
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search knowledge entries"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your knowledge..."
            className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring/30"
          />
        </label>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-10 rounded-lg border border-input bg-card px-3 text-sm outline-none"
        >
          <option value="All">All categories</option>
          {KNOWLEDGE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <Panel>
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">
            Entries <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{visible.length}</span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">Text your assistant can use when answering</p>
        </div>

        {isLoading ? (
          <ListSkeleton />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={entries.length === 0 ? FileText : Search}
            title={entries.length === 0 ? 'No knowledge yet' : 'No matching entries'}
            copy={entries.length === 0 ? 'Add your first entry, like your support hours or refund policy.' : 'Try a different search or category.'}
            action={entries.length === 0 && <Button onClick={() => setEditing('new')}>Add your first entry</Button>}
          />
        ) : (
          <div className="divide-y divide-border">
            {visible.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/60 text-primary">
                  <FileText className="size-[18px]" />
                </span>
                <button onClick={() => setEditing(entry)} className="min-w-0 flex-1 text-left">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold">{entry.title}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{entry.category}</span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">{entry.body}</span>
                </button>
                <span className="hidden shrink-0 text-xs text-muted-foreground md:block">{formatRelativeTime(entry.updatedAt)}</span>
                <button
                  aria-label={`Edit ${entry.title}`}
                  onClick={() => setEditing(entry)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  aria-label={`Delete ${entry.title}`}
                  onClick={() => setDeleting(entry)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <EntryDialog entry={editing} onClose={() => setEditing(null)} />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this entry?"
        description="Your assistant will stop using it right away. This can't be undone."
        confirmLabel="Delete"
        loading={deleteEntry.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}

function EntryDialog({ entry, onClose }: { entry: KnowledgeEntry | 'new' | null; onClose: () => void }) {
  const existing = entry && entry !== 'new' ? entry : null

  return (
    <Modal
      open={entry !== null}
      title={existing ? 'Edit knowledge entry' : 'Add knowledge entry'}
      description="Give your assistant another piece of the puzzle."
      onClose={onClose}
    >
      {/* Keyed so the form starts fresh every time the dialog opens for a different entry. */}
      {entry && <EntryForm key={existing?.id ?? 'new'} entry={existing} onDone={onClose} />}
    </Modal>
  )
}

function EntryForm({ entry, onDone }: { entry: KnowledgeEntry | null; onDone: () => void }) {
  const save = useSaveKnowledge()
  const [title, setTitle] = useState(entry?.title ?? '')
  const [category, setCategory] = useState(entry?.category ?? 'General')
  const [body, setBody] = useState(entry?.body ?? '')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await save.mutateAsync({ id: entry?.id, title, category, body })
      toast.success(entry ? 'Entry updated' : 'Knowledge saved')
      onDone()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Title">
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Shipping and returns" className={inputClass} />
      </Field>

      <Field label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
          {KNOWLEDGE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </Field>

      <Field label="Content" hint="Write it the way you'd explain it to a customer.">
        <textarea required rows={7} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a clear, helpful answer..." className={textareaClass} />
      </Field>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {!save.isPending && <Check className="size-4" />}
          {save.isPending ? 'Learning...' : 'Save entry'}
        </Button>
      </div>
    </form>
  )
}
