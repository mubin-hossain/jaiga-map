// Signal categories — the types of safety issues users can report
export const SIGNAL_CATEGORIES = [
  'poor_lighting',
  'harassment',
  'unsafe_infrastructure',
  'theft_risk',
  'traffic_danger',
  'other',
] as const

export type SignalCategory = (typeof SIGNAL_CATEGORIES)[number]

// Safety score levels derived from cluster score (0–10)
export type SafetyLevel = 'safe' | 'caution' | 'alert' | 'unknown'

export function getSafetyLevel(score: number | null): SafetyLevel {
  if (score === null) return 'unknown'
  if (score >= 7) return 'safe'
  if (score >= 4) return 'caution'
  return 'alert'
}

// Geographic coordinate pair used throughout the app
export type Coordinates = {
  lat: number
  lng: number
}

// User trust score — always between 0 and 1
export type TrustScore = number // 0.0 → 1.0