'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Menu } from 'lucide-react'
import { meQueryKey, useMe, type PublicUser } from '@/lib/queries/auth'
import { SidebarContent } from '@/components/dashboard/sidebar'
import { CompanyAvatar } from '@/components/ui/company-avatar'

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

export function DashboardShell({ initialUser, children }: { initialUser: PublicUser; children: React.ReactNode }) {
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const [mobileOpen, setMobileOpen] = useState(false)

  // The layout already loaded the user on the server. Seeding the cache lets every page below read it instantly.
  useState(() => queryClient.setQueryData(meQueryKey, initialUser))
  const { data: user = initialUser } = useMe()

  useEffect(() => setMobileOpen(false), [pathname])

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] flex-col border-r border-border bg-card lg:flex">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-foreground/30 lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-[min(85vw,300px)] flex-col border-r border-border bg-card shadow-xl"
          >
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-h-dvh lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="grid size-10 place-items-center rounded-xl border border-border lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            <Link
              href="/dashboard/settings/company"
              className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3 py-2 transition hover:bg-muted"
            >
              <CompanyAvatar name={user.company.name} logo={user.company.logo} className="size-7 rounded-lg text-xs" />
              <span className="max-w-[160px] truncate text-sm font-medium">{user.company.name}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
              {initials(user.name) || 'U'}
            </span>
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-40 truncate text-xs font-semibold">{user.name}</p>
              <p className="max-w-40 truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
