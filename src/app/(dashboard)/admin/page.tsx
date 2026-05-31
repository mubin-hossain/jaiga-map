import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { Badge, Button, Card, CategoryBadge } from '@/components/ui'

export const metadata: Metadata = { title: 'Moderation' }

export default async function AdminPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Verify moderator status at the page level
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_moderator')
    .eq('id', user.id)
    .single()

  if (!profile?.is_moderator) redirect('/map')

  // Fetch pending reports
  const { data: reports } = await supabase
    .from('reports')
    .select(
      `
      id, reason, description, created_at, status,
      signals(
        id, category, intensity, description, location_label, status,
        profiles(username, trust_score)
      ),
      reporter:profiles!reports_reporter_id_fkey(username)
    `
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(20)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex h-nav-desktop shrink-0 items-center justify-between border-b border-gray-100 bg-white px-5">
        <div className="flex items-center gap-3">
          <h1 className="text-[17px] font-medium text-gray-900">Moderation queue</h1>
          {!!reports?.length && (
            <span className="rounded-full bg-safety-caution-bg px-2 py-0.5 text-[11px] font-medium text-safety-caution">
              {reports.length} pending
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
          {!reports?.length ? (
            <div className="rounded-xl bg-safety-safe-bg px-4 py-8 text-center">
              <p className="text-sm font-medium text-safety-safe">Queue is clear</p>
              <p className="mt-1 text-[12px] text-green-600">No pending reports to review.</p>
            </div>
          ) : (
            reports.map((report) => {
              const signal = report.signals as unknown as {
                id: string
                category: string
                intensity: number
                description: string | null
                location_label: string | null
                status: string
                profiles: { username: string; trust_score: number } | null
              } | null
              const reporter = report.reporter as unknown as { username: string } | null

              return (
                <Card key={report.id} padding="md">
                  {/* Report reason */}
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="caution" label="Pending review" />
                      <span className="text-[12px] text-gray-500 capitalize">
                        {report.reason.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {new Date(report.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* The flagged signal */}
                  {signal && (
                    <div className="mb-3 rounded-lg bg-gray-50 p-3">
                      <div className="flex items-center gap-2 mb-1.5">
                        <CategoryBadge category={signal.category as never} />
                        <span className="text-[11px] text-gray-400">
                          by @{signal.profiles?.username ?? 'deleted'} · trust{' '}
                          {((signal.profiles?.trust_score ?? 0) * 100).toFixed(0)}%
                        </span>
                      </div>
                      {signal.description && (
                        <p className="text-[13px] text-gray-700">{signal.description}</p>
                      )}
                      {signal.location_label && (
                        <p className="mt-1 text-[11px] text-gray-400">{signal.location_label}</p>
                      )}
                    </div>
                  )}

                  {/* Reporter note */}
                  {report.description && (
                    <p className="mb-3 text-[12px] italic text-gray-500">
                      &quot;{report.description}&quot; — @{reporter?.username ?? 'unknown'}
                    </p>
                  )}

                  {/* Moderation actions */}
                  <div className="flex gap-2">
                    <form
                      action={async () => {
                        'use server'
                        const supa = await createClient()
                        await supa
                          .from('reports')
                          .update({ status: 'reviewed_dismissed' })
                          .eq('id', report.id)
                      }}
                    >
                      <Button type="submit" variant="secondary" size="sm">
                        Dismiss
                      </Button>
                    </form>
                    {signal && (
                      <form
                        action={async () => {
                          'use server'
                          const supa = await createClient()
                          // Remove the signal
                          await supa
                            .from('signals')
                            .update({ status: 'removed' })
                            .eq('id', signal.id)
                          // Close the report
                          await supa
                            .from('reports')
                            .update({
                              status: 'reviewed_actioned',
                              reviewed_by: user.id,
                              reviewed_at: new Date().toISOString(),
                            })
                            .eq('id', report.id)
                        }}
                      >
                        <Button type="submit" variant="danger" size="sm">
                          Remove signal
                        </Button>
                      </form>
                    )}
                  </div>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
