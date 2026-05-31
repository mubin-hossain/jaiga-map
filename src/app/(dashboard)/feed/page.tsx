import type { Metadata } from 'next'

import { createClient } from '@/lib/supabase/server'
import { Avatar, Badge, Card, CategoryBadge, EmptyState } from '@/components/ui'

export const metadata: Metadata = { title: 'Activity feed' }

function formatTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString()
}

export default async function FeedPage() {
  const supabase = await createClient()

  // Fetch recent public signals — no user_id in the select
  const { data: signals } = await supabase
    .from('signals')
    .select(
      `
      id, category, intensity, description,
      location_label, trust_weight, created_at,
      clusters(safety_level, areas(name)),
      profiles(display_name, is_verified, trust_score)
    `
    )
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(30)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex h-nav-desktop shrink-0 items-center border-b border-gray-100 bg-white px-5">
        <h1 className="text-[17px] font-medium text-gray-900">Activity feed</h1>
        <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
          Live
        </span>
      </div>

      {/* Feed list */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {!signals?.length ? (
          <EmptyState
            title="No signals yet"
            description="Be the first to contribute a safety signal in your area."
          />
        ) : (
          <div className="mx-auto max-w-2xl space-y-0.5 px-4 py-3 pb-nav-mobile md:pb-4">
            {signals.map((signal) => {
              const profile = signal.profiles as unknown as {
                display_name: string | null
                is_verified: boolean
                trust_score: number
              } | null
              const cluster = signal.clusters as unknown as {
                safety_level: string
                areas: { name: string } | null
              } | null

              return (
                <Card
                  key={signal.id}
                  padding="md"
                  className="border-0 shadow-none hover:bg-gray-50"
                >
                  <div className="flex items-start gap-3">
                    <Avatar
                      name={profile?.display_name ?? undefined}
                      size="sm"
                      verified={profile?.is_verified}
                    />
                    <div className="min-w-0 flex-1">
                      {/* Top line */}
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={signal.category} />
                        {cluster?.areas?.name && (
                          <span className="text-[12px] text-gray-400">in {cluster.areas.name}</span>
                        )}
                        {cluster?.safety_level && (
                          <Badge
                            variant={
                              cluster.safety_level as 'safe' | 'caution' | 'alert' | 'unknown'
                            }
                            size="sm"
                          />
                        )}
                      </div>

                      {/* Description */}
                      {signal.description && (
                        <p className="mt-1.5 text-[13px] leading-relaxed text-gray-700">
                          {signal.description}
                        </p>
                      )}

                      {/* Bottom meta */}
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-gray-400">
                        <span>{formatTime(signal.created_at)}</span>
                        {signal.location_label && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-45">{signal.location_label}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>Intensity {signal.intensity}/5</span>
                      </div>
                    </div>

                    {/* Trust weight indicator */}
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-[11px] font-medium text-gray-400">
                        {(signal.trust_weight * 100).toFixed(0)}%
                      </span>
                      <div className="h-1 w-10 rounded-full bg-gray-100">
                        <div
                          className="h-1 rounded-full bg-teal-400"
                          style={{ width: `${signal.trust_weight * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
