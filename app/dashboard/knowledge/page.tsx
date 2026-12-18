import type { Metadata } from 'next'
import { Knowledge } from '@/components/dashboard/knowledge'

export const metadata: Metadata = { title: 'Knowledge' }

export default function KnowledgePage() {
  return <Knowledge />
}
