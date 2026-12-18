import { CheckCircle2, LockKeyhole } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'

type AuthFrameProps = { title: string; description: string; children: React.ReactNode }

/** Split layout shared by every sign-in related page: form on the left, brand panel on the right. */
export function AuthFrame({ title, description, children }: AuthFrameProps) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1fr_.85fr]">
      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-16">
        <BrandLogo />

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">
          <div className="mb-8">
            <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-accent text-primary">
              <CheckCircle2 className="size-6" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>

        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Knowora AI</p>
      </section>

      <aside className="relative hidden overflow-hidden bg-[#202c48] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(#d5def5 0.75px, transparent 0.75px)', backgroundSize: '20px 20px' }}
        />
        <div className="relative">
          <BrandLogo light />
          <div className="mt-24 max-w-lg">
            <p className="text-sm font-medium text-white/65">KNOW WHAT YOUR COMPANY KNOWS</p>
            <h2 className="mt-4 text-5xl font-semibold leading-[1.12] tracking-tight">Good answers are already in your business.</h2>
            <p className="mt-6 text-base leading-7 text-white/65">
              Bring your company knowledge together, and make it easier for everyone to put it to work.
            </p>
          </div>
        </div>
        <div className="relative flex items-center gap-3 rounded-xl border border-white/15 bg-white/[.06] p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-white/10">
            <LockKeyhole className="size-5" />
          </span>
          <div>
            <p className="text-sm font-medium">Built around your knowledge</p>
            <p className="mt-0.5 text-xs text-white/55">A helpful assistant starts with context.</p>
          </div>
        </div>
      </aside>
    </main>
  )
}
