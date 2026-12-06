import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PaginationMeta } from '@/types'

type PaginationControlsProps = {
  pagination: PaginationMeta
  onPageChange: (page: number) => void
  disabled?: boolean
}

export function PaginationControls({
  pagination,
  onPageChange,
  disabled = false,
}: PaginationControlsProps) {
  const { page, limit, total, totalPages } = pagination
  const start = total === 0 ? 0 : (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  return (
    <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-[#64748B]">
        Showing <span className="font-medium text-[#111827]">{start}</span> to{' '}
        <span className="font-medium text-[#111827]">{end}</span> of{' '}
        <span className="font-medium text-[#111827]">{total}</span> results
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          className="gap-1"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </Button>
        <span className="px-2 text-xs font-medium text-[#64748B]">
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          className="gap-1"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
