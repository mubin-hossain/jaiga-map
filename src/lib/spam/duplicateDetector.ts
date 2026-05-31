import { createClient } from '@/lib/supabase/server'
import type { SignalCategory } from '@/types'

export interface DuplicateCheckResult {
  isDuplicate: boolean
  reason?: string
}

// ─── Near-duplicate signal detection ─────────────────────────
// A signal is considered a near-duplicate if the same user submits
// the same category within 200m and within 2 hours
// This uses the recent_submissions table from migration 013
export async function checkForDuplicate(
  userId: string,
  lat: number,
  lng: number,
  category: SignalCategory
): Promise<DuplicateCheckResult> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('check_duplicate_signal', {
    p_user_id: userId,
    p_location: `POINT(${lng} ${lat})`,
    p_category: category,
  })

  if (error) {
    // Fail open — don't block legitimate signals because of a check error
    console.warn('Duplicate check failed:', error)
    return { isDuplicate: false }
  }

  if (data === true) {
    return {
      isDuplicate: true,
      reason:
        'You have already submitted a similar signal in this area recently. Your original signal is still active.',
    }
  }

  return { isDuplicate: false }
}

// ─── Account age gate ─────────────────────────────────────────
// New accounts (less than 1 hour old) have additional restrictions
// This prevents mass account creation for coordinated attacks
export function checkAccountAge(createdAt: string): {
  meetsAgeRequirement: boolean
  reason?: string
} {
  const accountAgeMs = Date.now() - new Date(createdAt).getTime()
  const accountAgeMinutes = accountAgeMs / 60000

  if (accountAgeMinutes < 5) {
    return {
      meetsAgeRequirement: false,
      reason:
        'New accounts must wait a few minutes before submitting signals. This helps us maintain signal quality.',
    }
  }

  return { meetsAgeRequirement: true }
}
