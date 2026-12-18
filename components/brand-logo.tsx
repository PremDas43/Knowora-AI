'use client'

import Link from 'next/link'
import { BrainCircuit } from 'lucide-react'

export function BrandLogo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return <Link href="/" className={`inline-flex items-center gap-2.5 font-semibold tracking-tight ${light ? 'text-white' : 'text-foreground'}`} aria-label="Knowora AI home">
    <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><BrainCircuit className="size-5" aria-hidden="true" /></span>
    {!compact && <span className="text-[17px]">Knowora<span className={light ? 'text-white/65' : 'text-muted-foreground'}> AI</span></span>}
  </Link>
}
