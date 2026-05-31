import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { createClient } from '@/lib/supabase/server'

const reportSchema = z.object({
  signal_id: z.string().uuid(),
  reason: z.enum([
    'false_information',
    'targets_individual',
    'hate_speech',
    'spam',
    'off_topic',
    'other',
  ]),
  description: z.string().max(300).optional(),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: z.infer<typeof reportSchema>
  try {
    body = reportSchema.parse(await request.json())
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 422 })
  }

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    signal_id: body.signal_id,
    reason: body.reason,
    description: body.description,
  })

  if (error) {
    // Unique violation = already reported this signal
    if (error.code === '23505') {
      return NextResponse.json({ error: 'You have already reported this signal' }, { status: 409 })
    }
    console.error('Report insert error:', error)
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
