'use client'

import { useState } from 'react'

import type { SubmitSignalRequest, SubmitSignalResponse } from '@/types'

interface SubmitState {
  loading: boolean
  error: string | null
  success: boolean
}

export function useSignalSubmit() {
  const [state, setState] = useState<SubmitState>({
    loading: false,
    error: null,
    success: false,
  })

  async function submit(data: SubmitSignalRequest): Promise<SubmitSignalResponse> {
    setState({ loading: true, error: null, success: false })

    try {
      const res = await fetch('/api/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = (await res.json()) as SubmitSignalResponse

      if (!result.success) {
        setState({ loading: false, error: result.error, success: false })
      } else {
        setState({ loading: false, error: null, success: true })
      }

      return result
    } catch {
      const error = 'Network error — please check your connection'
      setState({ loading: false, error, success: false })
      return { success: false, error }
    }
  }

  function reset() {
    setState({ loading: false, error: null, success: false })
  }

  return { ...state, submit, reset }
}
