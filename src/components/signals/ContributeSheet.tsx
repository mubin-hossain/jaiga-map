'use client'

import { useEffect, useState } from 'react'

import { Button, Textarea } from '@/components/ui'
import { useSignalSubmit } from '@/hooks/useSignalSubmit'
import { SIGNAL_CATEGORIES, SIGNAL_CATEGORY_LABELS, type SignalCategory } from '@/types'
import { useToast } from '@/components/ui/Toast'

interface ContributeSheetProps {
  lat: number
  lng: number
  onClose: () => void
  onSuccess: () => void
}

useEffect(() => {
  // Focus the first interactive element when sheet opens
  const firstFocusable = document.querySelector<HTMLElement>(
    '[data-contribute-sheet] button, [data-contribute-sheet] input, [data-contribute-sheet] textarea, [data-contribute-sheet] select'
  )
  firstFocusable?.focus()
}, [])

const INTENSITY_LABELS: Record<number, string> = {
  1: 'Mild concern',
  2: 'Moderate concern',
  3: 'Notable concern',
  4: 'Serious concern',
  5: 'Severe concern',
}

export function ContributeSheet({ lat, lng, onClose, onSuccess }: ContributeSheetProps) {
  const [category, setCategory] = useState<SignalCategory | ''>('')
  const [intensity, setIntensity] = useState<number>(3)
  const [description, setDescription] = useState('')
  const { loading, error, submit } = useSignalSubmit()
  const { toast } = useToast()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!category) return

    const result = await submit({
      category: category as SignalCategory,
      intensity: intensity as 1 | 2 | 3 | 4 | 5,
      description: description.trim() || undefined,
      lat,
      lng,
    })

    if (result.success) {
      toast('success', 'Signal submitted', 'Your contribution helps the community.')
      onSuccess()
    } else {
      toast('error', 'Submission failed', result.error)
    }
  }

  return (
    <>
      <div className="absolute inset-0 z-panel bg-black/20" onClick={onClose} aria-hidden="true" />

      <div
        data-contribute-sheet
        className="absolute inset-x-0 bottom-0 z-modal rounded-t-2xl bg-white shadow-2xl md:inset-x-auto md:inset-y-0 md:right-0 md:w-panel md:rounded-none md:rounded-l-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Submit safety signal"
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 md:hidden">
          <div className="h-1 w-8 rounded-full bg-gray-200" />
        </div>

        <div className="p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-medium text-gray-900">Add safety signal</h2>
              <p className="mt-0.5 text-[12px] text-gray-400">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100"
              aria-label="Close"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M2 2l10 10M12 2L2 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Category selection */}
            <div>
              <p className="mb-2 text-[13px] font-medium text-gray-700">
                What type of issue? <span className="text-safety-alert">*</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                {SIGNAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={[
                      'rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition-colors',
                      category === cat
                        ? 'border-teal-400 bg-teal-50 text-teal-800'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    {SIGNAL_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            {/* Intensity slider */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] font-medium text-gray-700">Intensity</p>
                <span className="text-[12px] text-gray-500">{INTENSITY_LABELS[intensity]}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full accent-teal-600"
                aria-label="Signal intensity"
              />
              <div className="mt-1 flex justify-between">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className="text-[10px] text-gray-300">
                    {n}
                  </span>
                ))}
              </div>
            </div>

            {/* Description */}
            <Textarea
              label="Description (optional)"
              placeholder="Briefly describe what you observed. Do not include names or personal details."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              hint={`${description.length}/500`}
            />

            {/* Privacy notice */}
            <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-[12px] leading-relaxed text-gray-500">
              Your signal is anonymous on the map. It contributes to area safety scores and is
              weighted by your community trust score. Signals expire after 90 days.
            </p>

            {error && (
              <p className="rounded-lg bg-safety-alert-bg px-3 py-2 text-sm text-safety-alert">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={loading}
                disabled={!category}
                className="flex-1"
              >
                Submit signal
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
