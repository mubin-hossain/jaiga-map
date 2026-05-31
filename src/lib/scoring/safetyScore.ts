import type { SafetyLevel, SignalCategory } from '@/types'
import { SAFETY_COLORS } from '@/types'

// ─── Category impact weights ──────────────────────────────────
// These calibrate how much each category type affects the safety score
// Higher = more severe impact on perceived safety
export const CATEGORY_WEIGHTS: Record<SignalCategory, number> = {
  harassment: 1.4,
  theft_risk: 1.3,
  unsafe_infrastructure: 1.1,
  traffic_danger: 1.1,
  poor_lighting: 0.9,
  overcrowding: 0.7,
  other: 1.0,
}

// ─── Recency decay function ───────────────────────────────────
// Uses exponential decay: weight = e^(-k * days)
// k = 0.025 gives half-life of ~28 days
// At 90 days a signal retains ~10% of its original weight
export function computeRecencyDecay(createdAt: Date, now = new Date()): number {
  const ageInDays = (now.getTime() - createdAt.getTime()) / 86400000
  return Math.exp(-0.025 * ageInDays)
}

// ─── Confidence level from signal count ───────────────────────
export type ConfidenceLevel = 'very_low' | 'low' | 'medium' | 'high' | 'very_high'

export function getConfidenceLevel(signalCount: number): ConfidenceLevel {
  if (signalCount < 3) return 'very_low'
  if (signalCount < 6) return 'low'
  if (signalCount < 12) return 'medium'
  if (signalCount < 25) return 'high'
  return 'very_high'
}

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  very_low: 'Very few signals — treat with caution',
  low: 'Limited data',
  medium: 'Moderate confidence',
  high: 'High confidence',
  very_high: 'Very high confidence',
}

// ─── Consensus weight ─────────────────────────────────────────
// When many distinct users agree, the score carries more weight
// contributorRatio = distinct contributors / total signals
// Range: 0.8 (single contributor) → 1.2 (many distinct contributors)
export function computeConsensusWeight(signalCount: number, contributorCount: number): number {
  if (signalCount === 0) return 1.0
  const ratio = contributorCount / Math.max(signalCount, 1)
  return Math.min(1.2, Math.max(0.8, 0.8 + 0.4 * ratio))
}

// ─── Full safety score metadata for UI display ────────────────
interface SafetyScoreDisplay {
  score: number | null
  level: SafetyLevel
  color: string
  label: string
  description: string
  confidence: ConfidenceLevel
  confidenceLabel: string
  consensusWeight: number
  isReliable: boolean // true when confidence >= 'medium'
}

export function buildSafetyScoreDisplay(
  score: number | null,
  level: SafetyLevel,
  signalCount: number,
  contributorCount: number
): SafetyScoreDisplay {
  const confidence = getConfidenceLevel(signalCount)
  const consensusWeight = computeConsensusWeight(signalCount, contributorCount)

  const labels: Record<SafetyLevel, string> = {
    safe: 'Generally safe',
    caution: 'Exercise caution',
    alert: 'Safety concerns reported',
    unknown: 'Insufficient data',
  }

  const descriptions: Record<SafetyLevel, string> = {
    safe: 'Community signals indicate this area is generally considered safe.',
    caution: 'Some safety concerns have been reported. Stay aware of your surroundings.',
    alert: 'Multiple safety concerns reported in this area. Consider alternative routes.',
    unknown: 'Not enough community data yet. Be the first to contribute.',
  }

  return {
    score,
    level,
    color: SAFETY_COLORS[level],
    label: labels[level],
    description: descriptions[level],
    confidence,
    confidenceLabel: CONFIDENCE_LABELS[confidence],
    consensusWeight,
    isReliable: confidence === 'medium' || confidence === 'high' || confidence === 'very_high',
  }
}

// ─── Time-of-day safety adjustment ───────────────────────────
// Some signals are more relevant at night (poor lighting, harassment)
// This multiplier is applied when showing nighttime-filtered scores
export function getNightTimeRelevance(category: SignalCategory): number {
  const nightRelevance: Record<SignalCategory, number> = {
    poor_lighting: 2.0, // Lighting is only an issue at night
    harassment: 1.5, // More prevalent at night
    theft_risk: 1.3, // Slightly more relevant at night
    unsafe_infrastructure: 1.0, // Same day or night
    traffic_danger: 0.8, // Less traffic at night
    overcrowding: 0.6, // Usually a daytime issue
    other: 1.0,
  }
  return nightRelevance[category]
}

// ─── Score delta — how much did a new signal change the score ─
// Used to show users the impact of their contribution
export function computeScoreDelta(
  scoreBefore: number | null,
  scoreAfter: number | null
): { delta: number; direction: 'improved' | 'worsened' | 'unchanged' } {
  if (scoreBefore === null || scoreAfter === null) {
    return { delta: 0, direction: 'unchanged' }
  }
  const delta = scoreAfter - scoreBefore
  return {
    delta,
    direction: Math.abs(delta) < 0.1 ? 'unchanged' : delta > 0 ? 'improved' : 'worsened',
  }
}
