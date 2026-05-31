'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, info: ErrorInfo) => void
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info)
    this.props.onError?.(error, info)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div role="alert" className="flex flex-col items-center justify-center p-8 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 3v6M9 13h.01" stroke="#A32D2D" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="9" cy="9" r="7.5" stroke="#A32D2D" strokeWidth="1.2" />
            </svg>
          </div>
          <p className="text-[14px] font-medium text-gray-900">Something went wrong</p>
          <p className="mt-1 text-[12px] text-gray-500">
            {this.state.error?.message ?? 'An unexpected error occurred'}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
          >
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

// Convenience wrapper for map-specific errors
export function MapErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={
        <div className="map-fullscreen flex items-center justify-center bg-gray-100">
          <div className="rounded-xl bg-white p-6 text-center shadow-sm">
            <p className="text-[14px] font-medium text-gray-900">Map failed to load</p>
            <p className="mt-1 text-[12px] text-gray-500">
              Check your Mapbox token and internet connection
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-[13px] font-medium text-white hover:bg-teal-800"
            >
              Reload
            </button>
          </div>
        </div>
      }
    >
      {children}
    </ErrorBoundary>
  )
}
