'use client'

import { useEffect } from 'react'

import { Button } from '@/components/ui'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('Unhandled error:', error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mb-4 text-3xl font-medium text-gray-900">
          Jai<span className="text-teal-600">ga</span>
        </div>
        <h1 className="text-[17px] font-medium text-gray-900">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          An unexpected error occurred. This has been logged.
          {error.digest && (
            <span className="mt-1 block text-[11px] font-mono text-gray-400">
              Ref: {error.digest}
            </span>
          )}
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Button variant="secondary" size="md" onClick={() => (window.location.href = '/')}>
            Go home
          </Button>
          <Button variant="primary" size="md" onClick={reset}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  )
}
