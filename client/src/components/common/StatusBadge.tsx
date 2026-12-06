import { cn } from '@/lib/utils'

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
  info: 'border-[#635BFF]/20 bg-[#635BFF]/10 text-[#635BFF]',
  neutral: 'border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]',
}

const DOT_CLASSES: Record<StatusTone, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-[#635BFF]',
  neutral: 'bg-[#64748B]',
}

type StatusBadgeProps = {
  label: string
  tone?: StatusTone
  showDot?: boolean
  className?: string
}

export function StatusBadge({
  label,
  tone = 'neutral',
  showDot = true,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {showDot && (
        <span className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[tone])} aria-hidden="true" />
      )}
      {label}
    </span>
  )
}
