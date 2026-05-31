import type { SubmitSignalRequest } from '@/types'
import { screenContent, screenLocationLabel } from './contentScreen'

// ─── Service area bounds ──────────────────────────────────────
// Jaiga Phase 1 operates within greater Dhaka metropolitan area
// Signals outside this bounding box are rejected
const SERVICE_AREA = {
  north: 24.1, // North of Uttara
  south: 23.6, // South of Narayanganj
  east: 90.58, // East beyond Demra
  west: 90.25, // West beyond Savar
} as const

// ─── Coordinate precision check ───────────────────────────────
// GPS coordinates with too few decimal places are suspicious
// Real GPS gives 5-7 decimal places (metre-level accuracy)
// Exactly round numbers (0.0000) suggest manual/fake input
function isCoordinatePrecisionSuspicious(lat: number, lng: number): boolean {
  const latStr = lat.toString()
  const lngStr = lng.toString()

  const latDecimals = latStr.includes('.') ? (latStr.split('.')[1]?.length ?? 0) : 0
  const lngDecimals = lngStr.includes('.') ? (lngStr.split('.')[1]?.length ?? 0) : 0

  // Fewer than 3 decimal places is suspicious (only accurate to ~110m)
  return latDecimals < 3 || lngDecimals < 3
}

// ─── Intensity validation ─────────────────────────────────────
function isValidIntensity(intensity: number): boolean {
  return Number.isInteger(intensity) && intensity >= 1 && intensity <= 5
}

// ─── Geographic bounds validation ────────────────────────────
function isWithinServiceArea(lat: number, lng: number): boolean {
  return (
    lat >= SERVICE_AREA.south &&
    lat <= SERVICE_AREA.north &&
    lng >= SERVICE_AREA.west &&
    lng <= SERVICE_AREA.east
  )
}

// ─── Full validation result ───────────────────────────────────
export interface ValidationResult {
  valid: boolean
  error?: string
  warnings: string[]
}

// ─── Main validation pipeline ────────────────────────────────
// Called on every signal submission before database insertion
// Returns a structured result with any blocking errors and non-blocking warnings
export function validateSignalSubmission(data: SubmitSignalRequest): ValidationResult {
  const warnings: string[] = []

  // ── Coordinate validity ──
  if (!isFinite(data.lat) || !isFinite(data.lng)) {
    return { valid: false, error: 'Invalid coordinates', warnings }
  }

  // ── Geographic bounds ──
  if (!isWithinServiceArea(data.lat, data.lng)) {
    return {
      valid: false,
      error:
        'Jaiga currently covers the greater Dhaka metropolitan area only. Your location appears to be outside the service area.',
      warnings,
    }
  }

  // ── Coordinate precision ──
  if (isCoordinatePrecisionSuspicious(data.lat, data.lng)) {
    // Non-blocking — warn but allow through
    // Low-precision GPS is common on older devices
    warnings.push('Low coordinate precision detected. Your signal may be placed imprecisely.')
  }

  // ── Intensity ──
  if (!isValidIntensity(data.intensity)) {
    return { valid: false, error: 'Intensity must be a whole number between 1 and 5', warnings }
  }

  // ── Content screening ──
  const contentResult = screenContent(data.description)
  if (!contentResult.passed) {
    return { valid: false, error: contentResult.reason, warnings }
  }
  if (contentResult.severity === 'warn') {
    warnings.push('Your description is very short. More detail helps the community.')
  }

  const labelResult = screenLocationLabel(data.location_label)
  if (!labelResult.passed) {
    return { valid: false, error: labelResult.reason, warnings }
  }

  return { valid: true, warnings }
}
