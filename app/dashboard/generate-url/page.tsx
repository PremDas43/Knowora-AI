import type { Metadata } from 'next'
import { GenerateUrl } from '@/components/dashboard/generate-url'

export const metadata: Metadata = { title: 'Generate URL' }

export default function Page() {
  return <GenerateUrl />
}
