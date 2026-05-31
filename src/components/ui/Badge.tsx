import type { SafetyLevel, SignalCategory } from '@/types'
import { SAFETY_COLORS, SIGNAL_CATEGORY_LABELS } from '@/types'

type BadgeVariant = SafetyLevel | 'verified' | 'moderator' | 'neutral'

interface BadgeProps {
  variant: BadgeVariant
  label?: string
  size?: 'sm' | 'md'
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  safe: 'bg-safety-safe-bg text-safety-safe',
  caution: 'bg-safety-caution-bg text-safety-caution',
  alert: 'bg-safety-alert-bg text-safety-alert',
  unknown: 'bg-safety-unknown-bg text-safety-unknown',
  verified: 'bg-teal-50 text-teal-800',
  moderator: 'bg-gray-100 text-gray-600',
  neutral: 'bg-gray-100 text-gray-500',
}

const BADGE_LABELS: Record<BadgeVariant, string> = {
  safe: 'Safe',
  caution: 'Caution',
  alert: 'Alert',
  unknown: 'Unknown',
  verified: 'Verified',
  moderator: 'Moderator',
  neutral: '',
}

export function Badge({ variant, label, size = 'md' }: BadgeProps) {
  const text = label ?? BADGE_LABELS[variant]

  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded font-medium tracking-wide',
        size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]',
        BADGE_CLASSES[variant],
      ].join(' ')}
    >
      {text}
    </span>
  )
}

// Safety dot — used inline in text and map tooltips
interface SafetyDotProps {
  level: SafetyLevel
  size?: number
}

export function SafetyDot({ level, size = 8 }: SafetyDotProps) {
  return (
    <span
      className="inline-block rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        background: SAFETY_COLORS[level],
      }}
      aria-label={`Safety level: ${level}`}
    />
  )
}

// Category badge — displays signal type
export function CategoryBadge({ category }: { category: SignalCategory }) {
  return (
    <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
      {SIGNAL_CATEGORY_LABELS[category]}
    </span>
  )
}
