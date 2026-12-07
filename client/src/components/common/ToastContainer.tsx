import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type ToastTone, useToastStore } from '@/store/toastStore'

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'border-emerald-200 bg-white text-[#111827]',
  error: 'border-rose-200 bg-white text-[#111827]',
  info: 'border-[#635BFF]/30 bg-white text-[#111827]',
}

const TONE_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const ICON_COLOR: Record<ToastTone, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  info: 'text-[#635BFF]',
}

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore()

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 right-4 z-[60] flex w-full max-w-[calc(100vw-2rem)] flex-col gap-2 sm:max-w-sm"
    >
      {toasts.map((toast) => {
        const Icon = TONE_ICON[toast.tone]
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg',
              TONE_STYLES[toast.tone],
            )}
          >
            <Icon
              className={cn('mt-0.5 h-4 w-4 shrink-0', ICON_COLOR[toast.tone])}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#111827]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {toast.description}
                </p>
              )}
            </div>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  void toast.action?.onClick()
                  removeToast(toast.id)
                }}
                className="shrink-0 cursor-pointer rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#635BFF] transition-colors hover:border-[#635BFF]/40 hover:bg-[#635BFF]/10"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="cursor-pointer text-[#64748B] hover:text-[#111827]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
