import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from '@/components/providers'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: { default: 'Knowora AI — Your company knowledge, one intelligent assistant', template: '%s | Knowora AI' },
  description: 'Turn your company documents and internal knowledge into an intelligent AI assistant that gives instant, accurate answers.',
  applicationName: 'Knowora AI',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f8f9fc' }, { media: '(prefers-color-scheme: dark)', color: '#202532' }],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background" suppressHydrationWarning><body className={`${geist.variable} ${geistMono.variable} font-sans`}><Providers>{children}</Providers></body></html>
}
