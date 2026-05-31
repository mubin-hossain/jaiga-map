'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
}

interface ToastContextValue {
  toast: (type: ToastType, title: string, message?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="#EAF3DE" stroke="#3B6D11" strokeWidth="1" />
      <path
        d="M5 8l2 2 4-4"
        stroke="#3B6D11"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="#FCEBEB" stroke="#A32D2D" strokeWidth="1" />
      <path d="M6 6l4 4M10 6l-4 4" stroke="#A32D2D" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="#FAEEDA" stroke="#854F0B" strokeWidth="1" />
      <path d="M8 5v4M8 11h.01" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="#E6F1FB" stroke="#185FA5" strokeWidth="1" />
      <path d="M8 7v4M8 5h.01" stroke="#185FA5" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const toast = useCallback(
    (type: ToastType, title: string, message?: string) => {
      const id = Math.random().toString(36).slice(2)
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }])

      const timer = setTimeout(() => dismiss(id), 4000)
      timers.current.set(id, timer)
    },
    [dismiss]
  )

  // Clean up timers on unmount
  useEffect(() => {
    const currentTimers = timers.current
    return () => {
      currentTimers.forEach((timer) => clearTimeout(timer))
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-20 left-1/2 z-toast flex -translate-x-1/2 flex-col gap-2 md:bottom-6 md:left-auto md:right-4 md:translate-x-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={[
              'flex min-w-65 max-w-sm items-start gap-3',
              'rounded-xl border bg-white px-4 py-3 shadow-lg',
              'animate-in slide-in-from-bottom-2 duration-200',
              t.type === 'success'
                ? 'border-green-100'
                : t.type === 'error'
                  ? 'border-red-100'
                  : t.type === 'warning'
                    ? 'border-amber-100'
                    : 'border-blue-100',
            ].join(' ')}
          >
            <span className="mt-0.5 shrink-0">{TOAST_ICONS[t.type]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-gray-900">{t.title}</p>
              {t.message && <p className="mt-0.5 text-[12px] text-gray-500">{t.message}</p>}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 text-gray-300 hover:text-gray-500"
              aria-label="Dismiss notification"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path
                  d="M2 2l8 8M10 2L2 10"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
