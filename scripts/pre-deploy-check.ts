#!/usr/bin/env node
/* eslint-disable no-console */
// Run before every production deployment
// Usage: npx tsx scripts/pre-deploy-check.ts

const checks: Array<{ name: string; check: () => boolean; fix: string }> = [
  {
    name: 'NEXT_PUBLIC_SUPABASE_URL is set',
    check: () => !!process.env['NEXT_PUBLIC_SUPABASE_URL'],
    fix: 'Set NEXT_PUBLIC_SUPABASE_URL in your environment variables',
  },
  {
    name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY is set',
    check: () => !!process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'],
    fix: 'Set NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment variables',
  },
  {
    name: 'NEXT_PUBLIC_MAPBOX_TOKEN is set',
    check: () => !!process.env['NEXT_PUBLIC_MAPBOX_TOKEN'],
    fix: 'Set NEXT_PUBLIC_MAPBOX_TOKEN in your environment variables',
  },
  {
    name: 'NEXT_PUBLIC_MAPBOX_TOKEN starts with pk.',
    check: () => (process.env['NEXT_PUBLIC_MAPBOX_TOKEN'] ?? '').startsWith('pk.'),
    fix: 'Use a public token (starts with pk.) not a secret token (sk.)',
  },
  {
    name: 'SUPABASE_SERVICE_ROLE_KEY is set',
    check: () => !!process.env['SUPABASE_SERVICE_ROLE_KEY'],
    fix: 'Set SUPABASE_SERVICE_ROLE_KEY in your environment variables',
  },
  {
    name: 'SUPABASE_SERVICE_ROLE_KEY is NOT exposed to browser',
    check: () => !process.env['NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY'],
    fix: 'CRITICAL: Remove NEXT_PUBLIC_ prefix from service role key immediately',
  },
]

let passed = 0
let failed = 0

console.log('\nJaiga pre-deployment checks\n')

for (const { name, check, fix } of checks) {
  const ok = check()
  if (ok) {
    console.log(`  ✓  ${name}`)
    passed++
  } else {
    console.log(`  ✗  ${name}`)
    console.log(`     Fix: ${fix}\n`)
    failed++
  }
}

console.log(`\n${passed} passed, ${failed} failed\n`)

if (failed > 0) {
  process.exit(1)
}
