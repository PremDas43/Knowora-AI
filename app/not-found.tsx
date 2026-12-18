import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="max-w-sm text-center">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">The link may be broken or the page may have moved.</p>
        <Link href="/" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </main>
  )
}
