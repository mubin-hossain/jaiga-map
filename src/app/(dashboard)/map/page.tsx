import type { Metadata } from 'next'

import { MapView } from '@/components/map/MapView'
import { MapErrorBoundary } from '@/components/ui/ErrorBoundary'

export const metadata: Metadata = {
  title: 'Safety map',
  description: 'View community safety signals and area scores on the interactive Jaiga map.',
  openGraph: {
    title: 'Safety map — Jaiga',
    description: 'Community-driven safety signals for your city.',
    type: 'website',
  },
}

export default function MapPage() {
  return (
    <div className="relative flex-1 overflow-hidden">
      <MapErrorBoundary>
        <MapView />
      </MapErrorBoundary>
    </div>
  )
}
