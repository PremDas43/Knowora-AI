import { ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'

type CompanyBrandProps = {
  name: string
  logo?: string
  website?: string
  className?: string
}

/**
 * Shows the company logo, or the company name when no logo was uploaded.
 * If the company has a website, clicking it opens that site in a new tab.
 */
export function CompanyBrand({ name, logo, website, className }: CompanyBrandProps) {
  const content = logo ? (
    <img src={logo} alt={`${name} logo`} className="h-9 max-w-[160px] object-contain" />
  ) : (
    <span className="truncate text-base font-semibold tracking-tight">{name}</span>
  )

  if (!website) return <div className={cn('flex min-w-0 items-center', className)}>{content}</div>

  return (
    <a
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      title={`Visit ${name}`}
      className={cn('group flex min-w-0 items-center gap-1.5 rounded-lg transition hover:opacity-80', className)}
    >
      {content}
      {!logo && <ExternalLink className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" aria-hidden="true" />}
    </a>
  )
}
