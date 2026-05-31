import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leading?: React.ReactNode
}

const BASE_INPUT =
  'h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 ' +
  'placeholder:text-gray-400 focus:border-teal-400 focus:outline-none focus:ring-2 ' +
  'focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400 ' +
  'transition-colors'

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leading, className = '', id, ...props }, ref) => {
    const generatedId = useId()
    const inputId = id ?? generatedId

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-gray-700">
            {label}
          </label>
        )}
        <div className="relative">
          {leading && (
            <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
              {leading}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={[
              BASE_INPUT,
              leading ? 'pl-9' : '',
              error ? 'border-safety-alert focus:ring-red-100' : '',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            aria-invalid={!!error}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            {...props}
          />
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-xs text-safety-alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-gray-400">
            {hint}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

// Textarea variant
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className = '', id, ...props }, ref) => {
    const generatedId = useId()
    const inputId = id ?? generatedId

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-gray-700">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={[
            'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900',
            'placeholder:text-gray-400 focus:border-teal-400 focus:outline-none focus:ring-2',
            'focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-gray-50',
            'resize-none transition-colors',
            error ? 'border-safety-alert' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={!!error}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-safety-alert">{error}</p>}
        {hint && !error && <p className="mt-1.5 text-xs text-gray-400">{hint}</p>}
      </div>
    )
  }
)

Textarea.displayName = 'Textarea'
