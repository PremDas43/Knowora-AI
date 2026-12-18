import { cn } from '@/lib/utils'

export const inputClass =
  'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30 disabled:opacity-60'

export const textareaClass =
  'w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-6 outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30'

type FieldProps = {
  label: string
  error?: string
  hint?: string
  className?: string
  children: React.ReactNode
}

export function Field({ label, error, hint, className, children }: FieldProps) {
  return (
    <label className={cn('grid gap-1.5 text-sm font-medium', className)}>
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      {error && <span className="text-xs font-normal text-destructive">{error}</span>}
    </label>
  )
}
