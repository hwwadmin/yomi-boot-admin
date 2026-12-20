import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface DialogBodySkeletonProps {
  rows?: number
  className?: string
}

export function DialogBodySkeleton({ rows = 4, className }: DialogBodySkeletonProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-8 w-full" />
      ))}
    </div>
  )
}
