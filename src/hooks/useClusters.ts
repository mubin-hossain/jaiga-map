'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { ClusterWithArea } from '@/types'

interface Bounds {
  north: number
  south: number
  east: number
  west: number
}

interface ClustersState {
  clusters: ClusterWithArea[]
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useClusters(bounds: Bounds | null): ClustersState {
  const [clusters, setClusters] = useState<ClusterWithArea[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lastBoundsRef = useRef<string>('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const fetchClusters = useCallback(async (b: Bounds) => {
    const key = [b.north.toFixed(3), b.south.toFixed(3), b.east.toFixed(3), b.west.toFixed(3)].join(
      ','
    )

    if (key === lastBoundsRef.current) return
    lastBoundsRef.current = key

    // Cancel any in-flight request
    abortRef.current?.abort()
    abortRef.current = new AbortController()

    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        north: b.north.toString(),
        south: b.south.toString(),
        east: b.east.toString(),
        west: b.west.toString(),
      })

      const res = await fetch(`/api/clusters?${params}`, {
        signal: abortRef.current.signal,
      })

      if (!res.ok) throw new Error('Failed to load clusters')

      const data = (await res.json()) as { clusters: ClusterWithArea[] }
      setClusters(data.clusters)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!bounds) return

    // Debounce by 300ms — prevents hammering the API during rapid map pan
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => void fetchClusters(bounds), 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [bounds, fetchClusters])

  return {
    clusters,
    loading,
    error,
    refetch: () => {
      lastBoundsRef.current = ''
      if (bounds) void fetchClusters(bounds)
    },
  }
}
