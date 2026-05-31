import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const north = parseFloat(searchParams.get('north') ?? '')
  const south = parseFloat(searchParams.get('south') ?? '')
  const east = parseFloat(searchParams.get('east') ?? '')
  const west = parseFloat(searchParams.get('west') ?? '')

  if ([north, south, east, west].some(isNaN)) {
    return NextResponse.json({ error: 'Invalid bounding box parameters' }, { status: 400 })
  }

  // Sanity check — bounding box cannot be larger than a city
  const latSpan = north - south
  const lngSpan = east - west
  if (latSpan > 2.0 || lngSpan > 2.0) {
    return NextResponse.json(
      { error: 'Bounding box too large. Zoom in to load clusters.' },
      { status: 400 }
    )
  }

  const supabase = await createClient()

  const { data: clusters, error } = await supabase
    .from('clusters')
    .select(
      `
      id,
      safety_score,
      safety_level,
      signal_count,
      contributor_count,
      dominant_category,
      last_signal_at,
      computed_at,
      consensus_weight,
      confidence_level,
      center,
      boundary,
      area:areas(name, slug)
    `
    )
    .gte('signal_count', 1) // Never return empty clusters
    .limit(200)

  if (error) {
    console.error('Cluster fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch clusters' }, { status: 500 })
  }

  // Post-process: filter to bounding box in application layer
  // This is necessary because Supabase's PostGIS filter via RPC
  // requires a different approach than a simple column filter
  const filtered = (clusters ?? []).filter((cluster) => {
    const match = /POINT\(([^ ]+) ([^ )]+)\)/.exec(String(cluster.center))
    if (!match) return false
    const lng = parseFloat(match[1] ?? '0')
    const lat = parseFloat(match[2] ?? '0')
    return lat >= south && lat <= north && lng >= west && lng <= east
  })

  // Cache for 30 seconds — clusters update frequently but not every millisecond
  return NextResponse.json(
    { clusters: filtered },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    }
  )
}
