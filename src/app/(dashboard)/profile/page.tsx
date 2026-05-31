import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { Avatar, Badge, Card, CardDivider, CategoryBadge } from '@/components/ui'

export const metadata: Metadata = { title: 'My profile' }

const TRUST_MILESTONES = [
  { threshold: 0.1, label: 'New member' },
  { threshold: 0.3, label: 'Contributor' },
  { threshold: 0.5, label: 'Trusted' },
  { threshold: 0.7, label: 'Verified contributor' },
  { threshold: 0.9, label: 'Community leader' },
]

function getTrustLabel(score: number): string {
  for (let i = TRUST_MILESTONES.length - 1; i >= 0; i--) {
    if (score >= (TRUST_MILESTONES[i]?.threshold ?? 0)) {
      return TRUST_MILESTONES[i]?.label ?? 'New member'
    }
  }
  return 'New member'
}

export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch profile
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()

  if (!profile) redirect('/login')

  // Fetch user's recent signals
  const { data: signals } = await supabase
    .from('signals')
    .select(
      'id, category, intensity, description, location_label, created_at, status, clusters(areas(name))'
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  // Fetch trust history
  const { data: trustEvents } = await supabase
    .from('trust_events')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(8)

  const trustPercent = (profile.trust_score * 100).toFixed(0)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex h-nav-desktop shrink-0 items-center border-b border-gray-100 bg-white px-5">
        <h1 className="text-[17px] font-medium text-gray-900">My profile</h1>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 pb-nav-mobile md:pb-6">
          {/* Profile card */}
          <Card padding="md">
            <div className="flex items-start gap-4">
              <Avatar
                name={profile.display_name ?? profile.username}
                imageUrl={profile.avatar_url}
                size="lg"
                verified={profile.is_verified}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[17px] font-medium text-gray-900">
                    {profile.display_name ?? profile.username}
                  </h2>
                  {profile.is_verified && <Badge variant="verified" />}
                  {profile.is_moderator && <Badge variant="moderator" label="Moderator" />}
                </div>
                <p className="mt-0.5 text-[13px] text-gray-400">@{profile.username}</p>
                {profile.bio && (
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{profile.bio}</p>
                )}
              </div>
            </div>

            <CardDivider />

            {/* Trust score */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] font-medium text-gray-700">Trust score</p>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-teal-700">{trustPercent}%</span>
                  <span className="text-[11px] text-gray-400">
                    {getTrustLabel(profile.trust_score)}
                  </span>
                </div>
              </div>
              <div className="relative h-2 rounded-full bg-gray-100">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-teal-400 transition-all duration-500"
                  style={{ width: `${trustPercent}%` }}
                />
                {/* Milestone markers */}
                {TRUST_MILESTONES.slice(1).map(({ threshold }) => (
                  <div
                    key={threshold}
                    className="absolute top-0 h-2 w-px bg-white/70"
                    style={{ left: `${threshold * 100}%` }}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-gray-400">
                Trust affects how much weight your safety signals carry in area scores. Contribute
                consistently to earn more trust.
              </p>
            </div>

            <CardDivider />

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-[22px] font-medium text-gray-900">{profile.signal_count}</p>
                <p className="text-[11px] text-gray-400">Signals</p>
              </div>
              <div>
                <p className="text-[22px] font-medium text-gray-900">
                  {new Date(profile.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
                <p className="text-[11px] text-gray-400">Joined</p>
              </div>
              <div>
                <p className="text-[22px] font-medium text-gray-900">{trustEvents?.length ?? 0}</p>
                <p className="text-[11px] text-gray-400">Trust events</p>
              </div>
            </div>
          </Card>

          {/* Signal history */}
          <Card padding="none">
            <div className="border-b border-gray-100 px-4 py-3">
              <h3 className="text-[14px] font-medium text-gray-900">My signals</h3>
            </div>
            {!signals?.length ? (
              <div className="px-4 py-8 text-center text-sm text-gray-400">
                You haven&apos;t submitted any signals yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {signals.map((signal) => {
                  const cluster = signal.clusters as unknown as {
                    areas: { name: string } | null
                  } | null
                  return (
                    <div key={signal.id} className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CategoryBadge category={signal.category} />
                          {cluster?.areas?.name && (
                            <span className="text-[11px] text-gray-400">{cluster.areas.name}</span>
                          )}
                        </div>
                        {signal.description && (
                          <p className="mt-1 text-[12px] text-gray-500 line-clamp-2">
                            {signal.description}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-gray-400">
                          {new Date(signal.created_at).toLocaleDateString()}
                        </p>
                        <p className="text-[11px] text-gray-400 capitalize">{signal.status}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Trust history */}
          {trustEvents && trustEvents.length > 0 && (
            <Card padding="none">
              <div className="border-b border-gray-100 px-4 py-3">
                <h3 className="text-[14px] font-medium text-gray-900">Trust history</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {trustEvents.map((event) => (
                  <div key={event.id} className="flex items-center gap-3 px-4 py-3">
                    <div
                      className={[
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium',
                        event.delta >= 0
                          ? 'bg-safety-safe-bg text-safety-safe'
                          : 'bg-safety-alert-bg text-safety-alert',
                      ].join(' ')}
                    >
                      {event.delta >= 0 ? '+' : ''}
                      {(event.delta * 100).toFixed(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-gray-700 capitalize">
                        {event.event_type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {(event.score_before * 100).toFixed(0)}% →{' '}
                        {(event.score_after * 100).toFixed(0)}%
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-gray-400">
                      {new Date(event.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
