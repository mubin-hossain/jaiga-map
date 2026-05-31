'use client'

import dynamic from 'next/dynamic'

import { PageSpinner } from '@/components/ui'

// 'use client' is required here — next/dynamic with ssr: false cannot
// be called from a Server Component. This wrapper is a Client Component
// that dynamically imports the actual map (which uses browser APIs).
export const MapView = dynamic(
  () => import('./MapInner').then((mod) => ({ default: mod.MapInner })),
  {
    ssr: false,
    loading: () => <PageSpinner />,
  }
)
