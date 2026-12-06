import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type LoadingSpinnerProps = {
  variant?: 'fullscreen' | 'page' | 'section'
  label?: string
  className?: string
}

export function LoadingSpinner({
  variant = 'page',
  label = 'Loading...',
  className,
}: LoadingSpinnerProps) {
  const containerClass =
    variant === 'fullscreen'
      ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8FAFC]/90 backdrop-blur-xs'
      : variant === 'section'
        ? 'flex min-h-56 w-full flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xs'
        : 'flex min-h-[calc(100vh-10rem)] w-full flex-col items-center justify-center'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(containerClass, className)}
    >
      <div className="flex flex-col items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#635BFF]/10 text-[#635BFF] shadow-2xs ring-1 ring-[#635BFF]/20">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </span>
        {label && (
          <p className="text-xs font-medium tracking-wide text-[#64748B]">
            {label}
          </p>
        )}
      </div>
    </div>
  )
}
