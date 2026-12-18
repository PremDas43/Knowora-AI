import type { Metadata } from 'next'
import { ChatHistory } from '@/components/dashboard/chat-history'

export const metadata: Metadata = { title: 'Chat history' }

export default function Page() {
  return <ChatHistory />
}
