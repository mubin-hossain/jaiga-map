'use client'

import { useState } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'
import { Button, Card, Input } from '@/components/ui'

export default function SignupPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      setLoading(false)
      return
    }

    const supabase = createClient()

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
      },
    })

    // ✅ Capture user BEFORE the error check
    // After `if (authError)`, TypeScript narrows data.user to null/never
    // Saving it here preserves the User | null type for use inside the error block
    const signedUpUser = data.user

    if (authError) {
      if (authError.message.includes('already registered')) {
        setError('An account with this email already exists. Try signing in.')
      } else if (authError.message.includes('Database error')) {
        // Auth succeeded but the profile trigger failed
        // signedUpUser is still correctly typed as User | null here
        if (signedUpUser) {
          await ensureProfileExists(signedUpUser.id, email, name)
          router.push('/map')
          router.refresh()
          return
        }
        setError('Account created but profile setup failed. Please contact support.')
      } else {
        setError(authError.message)
      }
      setLoading(false)
      return
    }

    if (!signedUpUser) {
      setError('Please check your email and confirm your account before signing in.')
      setLoading(false)
      return
    }

    await ensureProfileExists(signedUpUser.id, email, name)

    router.push('/map')
    router.refresh()
  }

  async function ensureProfileExists(userId: string, userEmail: string, displayName: string) {
    const supabase = createClient()

    // Check if profile already exists (trigger may have created it)
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (existing) return // Trigger already handled it — nothing to do

    // Trigger failed — create the profile manually
    const username =
      userEmail
        .split('@')[0]
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, '') +
      '_' +
      Math.random().toString(36).slice(2, 10)

    await supabase.from('profiles').insert({
      id: userId,
      username,
      display_name: displayName || userEmail.split('@')[0],
    })
  }

  return (
    <Card padding="lg">
      <h2 className="mb-6 text-[17px] font-medium text-gray-900">Create account</h2>

      <form onSubmit={handleSignup} noValidate className="space-y-4">
        <Input
          label="Full name"
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          hint="Minimum 8 characters"
          required
        />

        {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

        <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>
          Create account
        </Button>
      </form>

      <p className="mt-4 text-center text-[12px] leading-relaxed text-gray-400">
        By creating an account you agree to our{' '}
        <Link href="/terms" className="text-gray-500 underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="text-gray-500 underline">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="mt-4 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-teal-600 hover:text-teal-800">
          Sign in
        </Link>
      </p>
    </Card>
  )
}
