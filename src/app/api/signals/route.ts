import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { createClient } from '@/lib/supabase/server'
import {
  checkForDuplicate,
  checkAccountAge,
  checkSignalRateLimit,
  checkLocationFloodLimit,
} from '@/lib/spam'
import { validateSignalSubmission } from '@/lib/validation'
import { isEligibleToSubmit } from '@/lib/scoring'
import type { SubmitSignalRequest, SubmitSignalResponse } from '@/types'

const submitSignalSchema = z.object({
  category: z.enum([
    'poor_lighting',
    'harassment',
    'unsafe_infrastructure',
    'theft_risk',
    'traffic_danger',
    'overcrowding',
    'other',
  ]),
  intensity: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  description: z.string().max(500).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  location_label: z.string().max(200).optional(),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  // ── Step 1: Authentication ──────────────────────────────────
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  // ── Step 2: Parse and schema-validate body ──────────────────
  let body: SubmitSignalRequest
  try {
    body = submitSignalSchema.parse(await request.json())
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request — please check all fields' },
      { status: 422 }
    )
  }

  // ── Step 3: Load user profile for trust-based checks ────────
  const { data: profile } = await supabase
    .from('profiles')
    .select('trust_score, is_banned, is_verified, created_at')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return NextResponse.json(
      { success: false, error: 'Profile not found. Please sign out and sign in again.' },
      { status: 403 }
    )
  }

  // ── Step 4: Eligibility check ────────────────────────────────
  const eligibility = isEligibleToSubmit(profile.trust_score, profile.is_banned)
  if (!eligibility.eligible) {
    return NextResponse.json({ success: false, error: eligibility.reason }, { status: 403 })
  }

  // ── Step 5: Account age gate ─────────────────────────────────
  const ageCheck = checkAccountAge(profile.created_at)
  if (!ageCheck.meetsAgeRequirement) {
    return NextResponse.json({ success: false, error: ageCheck.reason }, { status: 429 })
  }

  // ── Step 6: Content + geographic validation ──────────────────
  const validation = validateSignalSubmission(body)
  if (!validation.valid) {
    return NextResponse.json({ success: false, error: validation.error }, { status: 422 })
  }

  // ── Step 7: Rate limit check (trust-aware) ───────────────────
  const rateLimit = await checkSignalRateLimit(user.id, profile.trust_score)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: rateLimit.reason },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { 'Retry-After': String(rateLimit.retryAfterSeconds) }
          : {},
      }
    )
  }

  // ── Step 8: Duplicate detection ──────────────────────────────
  const duplicateCheck = await checkForDuplicate(user.id, body.lat, body.lng, body.category)
  if (duplicateCheck.isDuplicate) {
    return NextResponse.json({ success: false, error: duplicateCheck.reason }, { status: 409 })
  }

  // ── Step 9: Insert signal ────────────────────────────────────
  // The database trigger handles: cluster assignment, trust_weight snapshot,
  // signal_count increment, cluster score recompute
  const { data: signal, error: insertError } = await supabase
    .from('signals')
    .insert({
      user_id: user.id,
      category: body.category,
      intensity: body.intensity,
      description: body.description,
      location: `POINT(${body.lng} ${body.lat})`,
      location_label: body.location_label,
      trust_weight: profile.trust_score, // Trigger overwrites this — placeholder
    })
    .select('id, cluster_id')
    .single()

  if (insertError) {
    console.error('Signal insert error:', insertError)
    return NextResponse.json(
      { success: false, error: 'Failed to submit signal. Please try again.' },
      { status: 500 }
    )
  }

  // ── Step 10: Location flood check (post-insert) ──────────────
  // We check this after insert because we need the cluster_id
  // If the user is flooding a cluster we still accept this signal
  // but flag it in the response so the UI can show a gentle warning
  const floodCheck = await checkLocationFloodLimit(user.id, signal.cluster_id)

  const response: SubmitSignalResponse = {
    success: true,
    signal_id: signal.id,
    cluster_id: signal.cluster_id ?? '',
  }

  return NextResponse.json(response, {
    status: 201,
    headers: floodCheck.allowed ? {} : { 'X-Rate-Limit-Warning': 'location-flood' },
  })
}
