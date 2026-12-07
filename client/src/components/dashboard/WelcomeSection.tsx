import { Calendar } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'

export function WelcomeSection() {
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <PageHeader
      title="Overview"
      description="Intent-adaptive workspace for live business metrics, insights, and guided workflows."
      actions={
        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] shadow-2xs">
          <Calendar className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
          <span>{formattedDate}</span>
        </div>
      }
    />
  )
}
