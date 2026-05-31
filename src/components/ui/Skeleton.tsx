interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  rounded?: 'sm' | 'md' | 'lg' | 'full'
}

const ROUNDED_CLASSES = {
  sm: 'rounded',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  full: 'rounded-full',
}

export function Skeleton({ className = '', width, height, rounded = 'md' }: SkeletonProps) {
  return (
    <div
      className={['animate-pulse bg-gray-100', ROUNDED_CLASSES[rounded], className].join(' ')}
      style={{ width, height }}
      aria-hidden="true"
    />
  )
}

// Pre-composed skeletons for common patterns
export function SignalCardSkeleton() {
  return (
    <div className="p-4" aria-label="Loading signal">
      <div className="flex items-start gap-3">
        <Skeleton width={32} height={32} rounded="full" />
        <div className="flex-1 space-y-2">
          <Skeleton width="40%" height={14} />
          <Skeleton width="80%" height={13} />
          <Skeleton width="60%" height={12} />
        </div>
      </div>
    </div>
  )
}

export function ClusterCardSkeleton() {
  return (
    <div className="p-4" aria-label="Loading area data">
      <div className="flex items-center gap-3 mb-4">
        <Skeleton width={44} height={44} rounded="lg" />
        <div className="flex-1 space-y-2">
          <Skeleton width="50%" height={16} />
          <Skeleton width="70%" height={12} />
        </div>
        <Skeleton width={40} height={40} rounded="full" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Skeleton height={52} rounded="lg" />
        <Skeleton height={52} rounded="lg" />
        <Skeleton height={52} rounded="lg" />
      </div>
    </div>
  )
}

export function FeedSkeleton() {
  return (
    <div className="space-y-0.5 px-4 py-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <SignalCardSkeleton key={i} />
      ))}
    </div>
  )
}
