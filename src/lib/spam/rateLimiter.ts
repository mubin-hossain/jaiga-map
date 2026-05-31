import { createClient } from '@/lib/supabase/server'
import { RATE_LIMITS_BY_TRUST } from '@/lib/scoring/trustEngine'

export interface RateLimitResult {
  allowed: boolean
  reason?: string
  retryAfterSeconds?: number
}

// ─── Per-user rate limit check ────────────────────────────────
// Uses the signals table directly — no separate tracking needed
// Trust score determines per-hour and per-day limits
export async function checkSignalRateLimit(
  userId: string,
  trustScore: number
): Promise<RateLimitResult> {
  const supabase = await createClient()

  const hourLimit = RATE_LIMITS_BY_TRUST.per_hour(trustScore)
  const dayLimit = RATE_LIMITS_BY_TRUST.per_day(trustScore)

  // Check hourly limit
  const { count: hourCount, error: hourError } = await supabase
    .from('signals')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', new Date(Date.now() - 3600000).toISOString())

  if (hourError) {
    // Fail open — if we can't check, allow the submission
    console.warn('Rate limit check failed:', hourError)
    return { allowed: true }
  }

  if ((hourCount ?? 0) >= hourLimit) {
    return {
      allowed: false,
      reason: `You have reached the hourly limit of ${hourLimit} signals. Please wait before submitting again.`,
      retryAfterSeconds: 3600,
    }
  }

  // Check daily limit
  const { count: dayCount } = await supabase
    .from('signals')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', new Date(Date.now() - 86400000).toISOString())

  if ((dayCount ?? 0) >= dayLimit) {
    return {
      allowed: false,
      reason: `You have reached today's limit of ${dayLimit} signals. Your limit resets in 24 hours.`,
      retryAfterSeconds: 86400,
    }
  }

  return { allowed: true }
}

// ─── Per-location flood check ─────────────────────────────────
// Prevents a single user from flooding one cluster with signals
// Max 2 signals per cluster per 6 hours per user
export async function checkLocationFloodLimit(
  userId: string,
  clusterId: string | null
): Promise<RateLimitResult> {
  if (!clusterId) return { allowed: true }

  const supabase = await createClient()

  const { count } = await supabase
    .from('signals')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('cluster_id', clusterId)
    .gte('created_at', new Date(Date.now() - 6 * 3600000).toISOString())

  if ((count ?? 0) >= 2) {
    return {
      allowed: false,
      reason:
        'You have already submitted multiple signals for this area recently. Please wait before adding more here.',
      retryAfterSeconds: 6 * 3600,
    }
  }

  return { allowed: true }
}

// ─── Report rate limit check ──────────────────────────────────
// Max 5 reports per user per 24 hours
// Prevents report-bombing a legitimate user's signals
export async function checkReportRateLimit(userId: string): Promise<RateLimitResult> {
  const supabase = await createClient()

  const { count } = await supabase
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('reporter_id', userId)
    .gte('created_at', new Date(Date.now() - 86400000).toISOString())

  if ((count ?? 0) >= 5) {
    return {
      allowed: false,
      reason: 'You have reached the daily report limit. Reports reset every 24 hours.',
      retryAfterSeconds: 86400,
    }
  }

  return { allowed: true }
}
