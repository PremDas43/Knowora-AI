'use client'

import { Button } from '@/components/ui/button'

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">We hit an unexpected problem. Please try again.</p>
        <Button onClick={reset} className="mt-5">
          Try again
        </Button>
      </div>
    </main>
  )
}
