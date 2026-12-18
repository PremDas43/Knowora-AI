import { cn } from '@/lib/utils'

/** The company logo when there is one, otherwise the first letter of the company name. */
export function CompanyAvatar({ name, logo, className }: { name: string; logo?: string; className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-lg bg-primary font-bold text-primary-foreground',
        className ?? 'size-9 text-sm',
      )}
    >
      {logo ? (
        <img src={logo} alt={`${name} logo`} className="size-full bg-white object-contain" />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  )
}
