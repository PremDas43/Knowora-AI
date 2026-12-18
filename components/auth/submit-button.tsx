import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" loading={loading} className="mt-1 h-12 rounded-xl">
      {children}
      {!loading && <ArrowRight className="size-4" />}
    </Button>
  )
}
