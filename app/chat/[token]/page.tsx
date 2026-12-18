import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PublicChat, type PublicChatProps } from '@/components/chat/public-chat'
import { serverFetch } from '@/lib/server/server-fetch'

type ChatConfig = {
  enabled: boolean
  company: PublicChatProps['company']
  bot: PublicChatProps['bot'] | null
}

type PageProps = { params: Promise<{ token: string }> }

async function loadConfig(token: string) {
  const { status, data } = await serverFetch<ChatConfig>(`/public/chat/${encodeURIComponent(token)}`)
  if (status === 404) notFound()
  if (!data) throw new Error('The chatbot is temporarily unavailable.')
  return data
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params
  const { status, data } = await serverFetch<ChatConfig>(`/public/chat/${encodeURIComponent(token)}`)
  if (status !== 200 || !data) return { title: 'Chat', robots: { index: false } }

  return { title: `${data.bot?.name ?? 'Chat'} · ${data.company.name}`, robots: { index: false } }
}

export default async function PublicChatPage({ params }: PageProps) {
  const { token } = await params
  const config = await loadConfig(token)

  if (!config.enabled || !config.bot) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-xl font-semibold">{config.company.name}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">This assistant is not available right now. Please check back later.</p>
        </div>
      </main>
    )
  }

  return <PublicChat token={token} company={config.company} bot={config.bot} />
}
