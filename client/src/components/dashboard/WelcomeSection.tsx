import { Calendar } from 'lucide-react'

export function WelcomeSection() {
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-[28px]">
          Good morning, Welcome to MORPHIQ
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B] sm:text-base">
          Your intelligent workspace is ready. What would you like to accomplish today?
        </p>
      </div>
      <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] shadow-2xs">
        <Calendar className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
        <span>{formattedDate}</span>
      </div>
    </section>
  )
}
