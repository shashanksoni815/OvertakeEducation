import { cn } from '@/lib/cn'

interface SkeletonBoxProps {
  className?: string
}

export function SkeletonBox({ className }: SkeletonBoxProps) {
  return <div className={cn('skeleton-shimmer rounded-xl', className)} aria-hidden="true" />
}

export function CardSkeleton() {
  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="flex items-center gap-3">
        <SkeletonBox className="h-11 w-11 rounded-xl" />
        <div className="flex-1 space-y-2">
          <SkeletonBox className="h-4 w-2/3" />
          <SkeletonBox className="h-3 w-1/2" />
        </div>
      </div>
      <SkeletonBox className="mt-4 h-3 w-full" />
      <SkeletonBox className="mt-2 h-3 w-4/5" />
    </div>
  )
}

export function HomeFoldSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8" aria-busy="true">
      <div className="space-y-3">
        <SkeletonBox className="h-4 w-40" />
        <SkeletonBox className="h-8 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  )
}
