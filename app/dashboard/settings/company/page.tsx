import type { Metadata } from 'next'
import { CompanySettings } from '@/components/dashboard/company-settings'

export const metadata: Metadata = { title: 'Company settings' }

export default function Page() {
  return <CompanySettings />
}
