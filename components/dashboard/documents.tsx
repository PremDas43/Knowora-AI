'use client'

import { useMemo, useRef, useState } from 'react'
import { CheckCircle2, Database, File, FileText, LoaderCircle, Search, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api/client'
import { useDeleteDocument, useDocuments, useUploadDocument, type DocumentItem } from '@/lib/queries/documents'
import { cn, formatBytes, formatRelativeTime } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState, ListSkeleton, PageHeading, Panel } from '@/components/ui/layout'
import { ConfirmDialog } from '@/components/ui/modal'

const ACCEPTED = '.pdf,.docx,.txt,.md'

export function Documents() {
  const { data: documents = [], isLoading } = useDocuments()
  const upload = useUploadDocument()
  const remove = useDeleteDocument()
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState<string[]>([])
  const [deleting, setDeleting] = useState<DocumentItem | null>(null)

  const visible = useMemo(
    () => documents.filter((doc) => doc.name.toLowerCase().includes(query.trim().toLowerCase())),
    [documents, query],
  )

  // Files go up one after another so a big batch never overloads the server or the AI quota.
  const uploadFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      setProcessing((current) => [...current, file.name])
      try {
        await upload.mutateAsync(file)
        toast.success(`${file.name} is ready`)
      } catch (error) {
        toast.error(`${file.name}: ${getErrorMessage(error)}`)
      } finally {
        setProcessing((current) => current.filter((name) => name !== file.name))
      }
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      toast.success('Document removed')
      setDeleting(null)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const totalChunks = documents.reduce((sum, doc) => sum + doc.chunkCount, 0)
  const stats = [
    { label: 'Documents', value: documents.length, icon: FileText },
    { label: 'Passages indexed', value: totalChunks, icon: Database },
    { label: 'Ready to use', value: documents.length, icon: CheckCircle2 },
  ]

  return (
    <>
      <PageHeading
        eyebrow="SOURCE LIBRARY"
        title="Documents"
        description="Upload the files your assistant should learn from. We read them, keep the knowledge, and discard the file."
        action={
          <Button onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" />
            Upload documents
          </Button>
        }
      />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) uploadFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Panel key={label} className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-accent/60 text-primary">
              <Icon className="size-[18px]" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-0.5 text-lg font-semibold">{value.toLocaleString()}</p>
            </div>
          </Panel>
        ))}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (event.dataTransfer.files.length) uploadFiles(event.dataTransfer.files)
        }}
        className={cn('mb-5 rounded-2xl border border-dashed bg-card transition', dragging ? 'border-primary bg-accent/30' : 'border-border')}
      >
        <button onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center px-4 py-8 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground">
            <Upload className="size-5" />
          </span>
          <span className="mt-3 text-sm font-semibold">Drop files here or browse</span>
          <span className="mt-1 text-xs text-muted-foreground">PDF, DOCX, TXT or MD · up to 10 MB each</span>
        </button>

        {processing.length > 0 && (
          <ul className="border-t border-border px-5 py-3">
            {processing.map((name) => (
              <li key={name} className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
                <LoaderCircle className="size-3.5 animate-spin text-primary" />
                <span className="truncate">Reading and learning from {name}...</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Panel>
        <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
          <h2 className="text-sm font-semibold">Your documents</h2>
          <label className="relative block sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search documents"
              placeholder="Search documents..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            />
          </label>
        </div>

        {isLoading ? (
          <ListSkeleton rows={3} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={documents.length === 0 ? 'No documents yet' : 'No documents found'}
            copy="Upload a PDF, Word or text file to give your assistant more context."
          />
        ) : (
          <div className="divide-y divide-border">
            {visible.map((doc) => (
              <div key={doc.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/50 text-primary">
                  <File className="size-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{doc.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {doc.extension.toUpperCase()} · {formatBytes(doc.size)} · {doc.chunkCount} passages
                  </p>
                </div>
                <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{formatRelativeTime(doc.createdAt)}</span>
                <span className="hidden items-center gap-1.5 text-xs font-medium text-primary md:flex">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Ready
                </span>
                <button
                  aria-label={`Remove ${doc.name}`}
                  onClick={() => setDeleting(doc)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={deleting !== null}
        title="Remove this document?"
        description="Your assistant will forget everything it learned from it. This can't be undone."
        confirmLabel="Remove"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
