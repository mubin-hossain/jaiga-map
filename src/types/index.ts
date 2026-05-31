import type { Database } from './supabase'

// ─── Database row types (auto-generated from schema) ──────────
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Signal = Database['public']['Tables']['signals']['Row']
export type Cluster = Database['public']['Tables']['clusters']['Row']
export type Area = Database['public']['Tables']['areas']['Row']
export type Report = Database['public']['Tables']['reports']['Row']
export type TrustEvent = Database['public']['Tables']['trust_events']['Row']

// ─── Insert types ──────────────────────────────────────────────
export type SignalInsert = Database['public']['Tables']['signals']['Insert']
export type ReportInsert = Database['public']['Tables']['reports']['Insert']

// ─── Enums (match database enums exactly) ─────────────────────
export type SignalCategory = Database['public']['Enums']['signal_category']
export type SignalStatus = Database['public']['Enums']['signal_status']
export type SafetyLevel = Database['public']['Enums']['safety_level']
export type ReportReason = Database['public']['Enums']['report_reason']
export type ReportStatus = Database['public']['Enums']['report_status']
export type TrustEventType = Database['public']['Enums']['trust_event_type']

// ─── Computed/enriched types used by the frontend ─────────────

// A cluster with its area name joined — used by the map layer
export type ClusterWithArea = Cluster & {
  area: Pick<Area, 'name' | 'slug'> | null
}

// A signal with contributor info — used in the activity feed
// Note: user_id is intentionally omitted for privacy
export type SignalPublic = Omit<Signal, 'user_id'> & {
  contributor_display_name: string | null
  contributor_is_verified: boolean
}

// ─── API request/response shapes ──────────────────────────────

export type SubmitSignalRequest = {
  category: SignalCategory
  intensity: 1 | 2 | 3 | 4 | 5
  description?: string
  lat: number
  lng: number
  location_label?: string
}

export type SubmitSignalResponse =
  | { success: true; signal_id: string; cluster_id: string }
  | { success: false; error: string }

export type GetClustersRequest = {
  north: number
  south: number
  east: number
  west: number
}

export type GetClustersResponse = {
  clusters: ClusterWithArea[]
}

// ─── Safety score utilities ────────────────────────────────────

export function getSafetyLevel(score: number | null): SafetyLevel {
  if (score === null) return 'unknown'
  if (score >= 7) return 'safe'
  if (score >= 4) return 'caution'
  return 'alert'
}

export const SAFETY_COLORS: Record<SafetyLevel, string> = {
  safe: '#3B6D11',
  caution: '#854F0B',
  alert: '#A32D2D',
  unknown: '#185FA5',
}

export const SAFETY_BG_COLORS: Record<SafetyLevel, string> = {
  safe: '#EAF3DE',
  caution: '#FAEEDA',
  alert: '#FCEBEB',
  unknown: '#E6F1FB',
}

export const SIGNAL_CATEGORY_LABELS: Record<SignalCategory, string> = {
  poor_lighting: 'Poor lighting',
  harassment: 'Harassment',
  unsafe_infrastructure: 'Unsafe infrastructure',
  theft_risk: 'Theft risk',
  traffic_danger: 'Traffic danger',
  overcrowding: 'Overcrowding',
  other: 'Other',
}

export const SIGNAL_CATEGORIES = Object.keys(SIGNAL_CATEGORY_LABELS) as SignalCategory[]
