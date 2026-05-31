import { createClient } from '@/lib/supabase/server'
import type { TrustEventType } from '@/types'

// ─── Trust delta values for each event type ───────────────────
// These are carefully calibrated:
// - Positive events are small (trust is earned slowly)
// - Negative events are larger (trust is lost faster than it is gained)
// - This asymmetry is intentional — it's harder to game the system upward
//   but bad actors lose credibility quickly

export const TRUST_DELTAS: Record<TrustEventType, number> = {
  account_created: 0.1, // Starting score
  email_verified: 0.1, // One-time verification bonus
  signal_validated: 0.03, // Community agreed with your signal
  signal_removed: -0.15, // Your signal was moderation-removed
  report_filed_valid: 0.04, // Your report led to action
  report_filed_dismissed: -0.02, // Your report was dismissed (minor penalty)
  manual_adjustment: 0.0, // Moderator override — delta set explicitly
}

// ─── Trust score thresholds ───────────────────────────────────
export const TRUST_THRESHOLDS = {
  new_account: 0.1,
  low: 0.2,
  moderate: 0.4,
  trusted: 0.6,
  highly_trusted: 0.8,
  maximum: 1.0,
} as const

// ─── Maximum signals per time window based on trust level ─────
export const RATE_LIMITS_BY_TRUST = {
  per_hour: (trust: number): number => {
    if (trust >= 0.8) return 8
    if (trust >= 0.6) return 5
    if (trust >= 0.4) return 4
    if (trust >= 0.2) return 3
    return 2 // New/low-trust accounts
  },
  per_day: (trust: number): number => {
    if (trust >= 0.8) return 30
    if (trust >= 0.6) return 20
    if (trust >= 0.4) return 15
    if (trust >= 0.2) return 10
    return 5
  },
}

// ─── Apply a trust delta to a user ────────────────────────────
// This is the server-side function that updates trust scores
// It calls the database function which handles atomicity + audit trail
export async function applyTrustDelta(
  userId: string,
  eventType: TrustEventType,
  referenceId?: string,
  customDelta?: number
): Promise<{ success: boolean; newScore?: number; error?: string }> {
  const delta = customDelta ?? TRUST_DELTAS[eventType]

  const supabase = await createClient()

  const { error } = await supabase.rpc('apply_trust_delta', {
    p_user_id: userId,
    p_event_type: eventType,
    p_delta: delta,
    p_reference: referenceId ?? null,
  })

  if (error) {
    console.error('Trust delta failed:', error)
    return { success: false, error: error.message }
  }

  // Fetch updated score
  const { data: profile } = await supabase
    .from('profiles')
    .select('trust_score')
    .eq('id', userId)
    .single()

  return { success: true, newScore: profile?.trust_score }
}

// ─── Get the effective weight for a signal ────────────────────
// Takes the raw trust score and applies diminishing returns
// A trust score of 0.5 does NOT give 50% weight — it gives more
// This prevents the system from being dominated by high-trust users
export function computeSignalWeight(trustScore: number): number {
  // Sigmoid-like curve: 0.1 → ~0.25, 0.5 → ~0.60, 1.0 → ~0.90
  // No single user can have outsized influence even at max trust
  const clamped = Math.max(0.0, Math.min(1.0, trustScore))
  return 0.15 + 0.75 * (1 - Math.exp(-3.5 * clamped))
}

// ─── Check if a user is eligible to submit ────────────────────
export function isEligibleToSubmit(
  trustScore: number,
  isBanned: boolean
): {
  eligible: boolean
  reason?: string
} {
  if (isBanned) {
    return { eligible: false, reason: 'Account is suspended' }
  }
  if (trustScore < 0.05) {
    return {
      eligible: false,
      reason: 'Account trust score is too low. Please verify your email.',
    }
  }
  return { eligible: true }
}

// ─── Compute what trust label to show in the UI ───────────────
export function getTrustTier(score: number): {
  label: string
  description: string
  color: string
} {
  if (score >= 0.8)
    return {
      label: 'Community leader',
      description: 'Your signals carry significant weight',
      color: '#0F6E56',
    }
  if (score >= 0.6)
    return {
      label: 'Verified contributor',
      description: 'Trusted member of the community',
      color: '#1D9E75',
    }
  if (score >= 0.4)
    return { label: 'Trusted', description: 'Established contributor', color: '#5DCAA5' }
  if (score >= 0.2)
    return { label: 'Contributor', description: 'Building community trust', color: '#854F0B' }
  return {
    label: 'New member',
    description: 'Verify your email to increase your weight',
    color: '#888780',
  }
}
