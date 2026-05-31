// ─── PII detection patterns ───────────────────────────────────
// These patterns detect personal identifiable information
// that should never appear in public safety signals
// Signals containing PII are rejected before database insertion

const PII_PATTERNS = [
  // Phone numbers (BD and international)
  /(\+?880|01)[0-9\s\-]{9,11}/g,
  // Email addresses
  /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g,
  // National ID patterns (10-17 digit numbers)
  /\b\d{10,17}\b/g,
  // Vehicle registration plates (BD format)
  /[A-Z]{1,3}[\s\-]?\d{1,4}[\s\-]?[A-Z]{0,3}/g,
] as const

// ─── Prohibited content patterns ─────────────────────────────
// Content that violates the platform's community guidelines
// Jaiga is about locations, not individuals

const PROHIBITED_PATTERNS = [
  // Patterns that attempt to name individuals
  /(?:name(?:d)?|called|known as|alias)\s+[A-Z][a-z]+/gi,
  // Physical descriptions targeting individuals
  /(?:he|she|they|person|man|woman|guy|girl)\s+(?:with|wearing|has|had)/gi,
] as const

// ─── Maximum description length ───────────────────────────────
const MAX_DESCRIPTION_LENGTH = 500
const MIN_MEANINGFUL_LENGTH = 10

export interface ContentScreenResult {
  passed: boolean
  reason?: string
  severity: 'block' | 'warn' | 'ok'
}

export function screenContent(description: string | undefined | null): ContentScreenResult {
  if (!description) return { passed: true, severity: 'ok' }

  const trimmed = description.trim()

  // Length check
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return {
      passed: false,
      severity: 'block',
      reason: `Description too long (max ${MAX_DESCRIPTION_LENGTH} characters)`,
    }
  }

  // Too short to be meaningful but not empty — let it through with a warn
  if (trimmed.length > 0 && trimmed.length < MIN_MEANINGFUL_LENGTH) {
    return { passed: true, severity: 'warn' }
  }

  // PII detection
  for (const pattern of PII_PATTERNS) {
    pattern.lastIndex = 0 // Reset regex state for global patterns
    if (pattern.test(trimmed)) {
      return {
        passed: false,
        severity: 'block',
        reason:
          'Description appears to contain personal information. Please describe the location or situation only, without identifying details.',
      }
    }
  }

  // Individual targeting detection
  for (const pattern of PROHIBITED_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        passed: false,
        severity: 'block',
        reason:
          'Jaiga focuses on locations, not individuals. Please describe the area or situation without referencing specific people.',
      }
    }
  }

  return { passed: true, severity: 'ok' }
}

// ─── Location label screening ─────────────────────────────────
// Location labels are human-readable addresses — they should not
// contain anything that could be used to identify individuals
export function screenLocationLabel(label: string | undefined | null): ContentScreenResult {
  if (!label) return { passed: true, severity: 'ok' }
  if (label.length > 200) {
    return {
      passed: false,
      severity: 'block',
      reason: 'Location label too long',
    }
  }
  return { passed: true, severity: 'ok' }
}
