'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { BookOpen, Building2, FileText, Globe2, LayoutDashboard, LogOut, MessageSquareText, Moon, Sun, UserRound, type LucideIcon } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { useLogout } from '@/lib/queries/auth'
import { cn } from '@/lib/utils'

type NavItem = { label: string; href: string; icon: LucideIcon }

const workspaceNav: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Knowledge', href: '/dashboard/knowledge', icon: BookOpen },
  { label: 'Documents', href: '/dashboard/documents', icon: FileText },
  { label: 'Generate URL', href: '/dashboard/generate-url', icon: Globe2 },
  { label: 'Chat history', href: '/dashboard/chat-history', icon: MessageSquareText },
]

const manageNav: NavItem[] = [
  { label: 'Company', href: '/dashboard/settings/company', icon: Building2 },
  { label: 'My account', href: '/dashboard/settings/account', icon: UserRound },
]

function NavGroup({ title, items, onNavigate }: { title: string; items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <>
      <p className="mb-3 mt-8 px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground first:mt-0">{title}</p>
      <nav className="flex flex-col gap-1">
        {items.map(({ label, href, icon: Icon }) => {
          const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="size-[18px]" />
              {label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}

/** Navigation shared by the fixed desktop sidebar and the slide-in mobile menu. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { resolvedTheme, setTheme } = useTheme()
  const logout = useLogout()

  return (
    <>
      <div className="flex h-[72px] items-center border-b border-border px-5">
        <BrandLogo />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-6">
        <NavGroup title="Workspace" items={workspaceNav} onNavigate={onNavigate} />
        <NavGroup title="Manage" items={manageNav} onNavigate={onNavigate} />
      </div>

      <div className="border-t border-border p-3">
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
        >
          <span className="grid size-8 place-items-center rounded-lg border border-border bg-background">
            <Moon className="size-4 dark:hidden" />
            <Sun className="hidden size-4 dark:block" />
          </span>
          <span className="dark:hidden">Dark mode</span>
          <span className="hidden dark:inline">Light mode</span>
        </button>

        <button
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-60"
        >
          <span className="grid size-8 place-items-center rounded-lg border border-border bg-background">
            <LogOut className="size-4" />
          </span>
          Sign out
        </button>
      </div>
    </>
  )
}
