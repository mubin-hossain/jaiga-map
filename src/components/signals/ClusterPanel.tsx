'use client'

import { useEffect, useState } from 'react'
import { SignalCardSkeleton } from '@/components/ui'
import { createClient } from '@/lib/supabase/client'
import { Avatar, Badge, Button, CardDivider, CategoryBadge, SafetyDot } from '@/components/ui'
import type { ClusterWithArea, SignalPublic } from '@/types'

interface ClusterPanelProps {
  cluster: ClusterWithArea
  onClose: () => void
  onContribute: () => void
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

export function ClusterPanel({ cluster, onClose, onContribute }: ClusterPanelProps) {
  const [signals, setSignals] = useState<SignalPublic[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSignals() {
      const supabase = createClient()

      const { data } = await supabase
        .from('signals')
        .select(
          `
          id, category, intensity, description,
          location_label, trust_weight, created_at, status,
          profiles(display_name, is_verified)
        `
        )
        .eq('cluster_id', cluster.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(10)

      if (data) {
        // Map to public shape — do not expose user_id
        setSignals(
          data.map((s) => {
            const profiles = s.profiles as unknown as {
              display_name: string | null
              is_verified: boolean
            } | null
            return {
              ...s,
              contributor_display_name: profiles?.display_name ?? null,
              contributor_is_verified: profiles?.is_verified ?? false,
            }
          }) as unknown as SignalPublic[]
        )
      }
      setLoading(false)
    }

    void fetchSignals()
  }, [cluster.id])

  const safetyLevel = cluster.safety_level

  return (
    <>
      {/* Backdrop — mobile only */}
      <div
        className="absolute inset-0 z-panel bg-black/10 md:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel — slides up on mobile, slides in from right on desktop */}
      <div
        className={[
          'absolute z-panel bg-white shadow-xl',
          // Mobile: full-width bottom sheet
          'inset-x-0 bottom-0 max-h-[70vh] rounded-t-2xl pb-safe',
          // Desktop: right-side panel
          'md:inset-x-auto md:inset-y-0 md:right-0 md:w-panel md:rounded-none md:rounded-l-2xl',
          'overflow-hidden flex flex-col',
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={`Safety report for ${cluster.area?.name ?? 'this area'}`}
      >
        {/* Drag handle — mobile only */}
        <div className="flex justify-center pt-3 md:hidden">
          <div className="h-1 w-8 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-start gap-3 p-4 pb-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              background:
                safetyLevel === 'safe'
                  ? '#EAF3DE'
                  : safetyLevel === 'caution'
                    ? '#FAEEDA'
                    : safetyLevel === 'alert'
                      ? '#FCEBEB'
                      : '#E6F1FB',
            }}
          >
            <SafetyDot level={safetyLevel} size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-medium text-gray-900">
              {cluster.area?.name ?? 'Unknown area'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant={safetyLevel} />
              <span className="text-[12px] text-gray-400">
                {cluster.signal_count} signal{cluster.signal_count !== 1 ? 's' : ''} ·{' '}
                {cluster.contributor_count} contributor{cluster.contributor_count !== 1 ? 's' : ''}
              </span>
              {(cluster as typeof cluster & { confidence_level?: string }).confidence_level && (
                <span
                  className={[
                    'text-[10px] font-medium px-1.5 py-0.5 rounded',
                    (cluster as typeof cluster & { confidence_level?: string }).confidence_level ===
                      'high' ||
                    (cluster as typeof cluster & { confidence_level?: string }).confidence_level ===
                      'very_high'
                      ? 'bg-teal-50 text-teal-700'
                      : 'bg-gray-100 text-gray-500',
                  ].join(' ')}
                >
                  {(
                    cluster as typeof cluster & { confidence_level?: string }
                  ).confidence_level?.replace('_', ' ')}{' '}
                  confidence
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            {cluster.safety_score !== null ? (
              <>
                <p
                  className="text-2xl font-medium leading-none"
                  style={{
                    color:
                      safetyLevel === 'safe'
                        ? '#3B6D11'
                        : safetyLevel === 'caution'
                          ? '#854F0B'
                          : safetyLevel === 'alert'
                            ? '#A32D2D'
                            : '#185FA5',
                  }}
                >
                  {cluster.safety_score.toFixed(1)}
                </p>
                <p className="text-[11px] text-gray-400">/ 10</p>
              </>
            ) : (
              <p className="text-sm text-gray-400">No score</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="ml-2 shrink-0 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close panel"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M2 2l10 10M12 2L2 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Stats row */}
        {cluster.dominant_category && (
          <div className="px-4 pb-3">
            <div className="flex items-center gap-2 text-[12px] text-gray-500">
              <span>Most reported:</span>
              <CategoryBadge category={cluster.dominant_category} />
            </div>
          </div>
        )}

        <CardDivider />

        {/* Signals list */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          <p className="px-4 pt-3 text-[11px] font-medium uppercase tracking-wider text-gray-400">
            Recent signals
          </p>

          {loading && (
            <div className="space-y-0.5">
              <SignalCardSkeleton />
              <SignalCardSkeleton />
              <SignalCardSkeleton />
            </div>
          )}

          {!loading && signals.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray-400">No recent signals in this cluster.</p>
          )}

          <div className="space-y-0.5 px-2 pb-2 pt-1">
            {signals.map((signal) => (
              <div key={signal.id} className="rounded-xl px-3 py-3 hover:bg-gray-50">
                <div className="flex items-start gap-2.5">
                  <Avatar
                    name={signal.contributor_display_name ?? undefined}
                    size="xs"
                    verified={signal.contributor_is_verified}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge category={signal.category} />
                      <span className="text-[11px] text-gray-400">
                        · intensity {signal.intensity}/5
                      </span>
                    </div>
                    {signal.description && (
                      <p className="mt-1 text-[13px] leading-relaxed text-gray-600">
                        {signal.description}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-gray-400">
                      {signal.location_label && (
                        <span className="truncate">{signal.location_label}</span>
                      )}
                      <span>·</span>
                      <span>{formatRelativeTime(signal.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="border-t border-gray-100 p-3">
          <Button variant="primary" size="md" fullWidth onClick={onContribute}>
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
              <path
                d="M7.5 1v13M1 7.5h13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            Add signal here
          </Button>
        </div>
      </div>
    </>
  )
}
