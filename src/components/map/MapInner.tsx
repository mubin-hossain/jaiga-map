'use client'

import { useEffect, useRef, useState } from 'react'

import mapboxgl from 'mapbox-gl'

import { MAPBOX_CONFIG } from '@/lib/mapbox/config'
import { useClusters } from '@/hooks/useClusters'
import { ClusterPanel } from '@/components/signals/ClusterPanel'
import { ContributeSheet } from '@/components/signals/ContributeSheet'
import type { ClusterWithArea, SafetyLevel } from '@/types'
import { SAFETY_COLORS } from '@/types'

// Set the token before any map is created
mapboxgl.accessToken = MAPBOX_CONFIG.token

// Convert clusters to a GeoJSON FeatureCollection for Mapbox
function clustersToGeoJSON(clusters: ClusterWithArea[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: clusters.map((cluster) => {
      // Parse the geography point format "POINT(lng lat)"
      const match = /POINT\(([^ ]+) ([^ )]+)\)/.exec(String(cluster.center))
      const lng = match ? parseFloat(match[1] ?? '0') : 0
      const lat = match ? parseFloat(match[2] ?? '0') : 0

      return {
        type: 'Feature',
        id: cluster.id,
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: {
          id: cluster.id,
          safety_level: cluster.safety_level,
          safety_score: cluster.safety_score,
          signal_count: cluster.signal_count,
          contributor_count: cluster.contributor_count,
          dominant_category: cluster.dominant_category,
          area_name: cluster.area?.name ?? null,
          area_slug: cluster.area?.slug ?? null,
          last_signal_at: cluster.last_signal_at,
        },
      }
    }),
  }
}

interface PinLocation {
  lat: number
  lng: number
}

export function MapInner() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [mapBounds, setMapBounds] = useState<{
    north: number
    south: number
    east: number
    west: number
  } | null>(null)

  const [selectedCluster, setSelectedCluster] = useState<ClusterWithArea | null>(null)
  const [contributeMode, setContributeMode] = useState(false)
  const [pinLocation, setPinLocation] = useState<PinLocation | null>(null)
  const [_userLocation, setUserLocation] = useState<PinLocation | null>(null)

  const { clusters } = useClusters(mapBounds)

  // ─── Initialize the map ──────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAPBOX_CONFIG.styles.light,
      center: [MAPBOX_CONFIG.defaultCenter.lng, MAPBOX_CONFIG.defaultCenter.lat],
      zoom: MAPBOX_CONFIG.defaultZoom,
      minZoom: MAPBOX_CONFIG.minZoom,
      maxZoom: MAPBOX_CONFIG.maxZoom,
      // Prevent Mapbox from reading/writing the URL hash
      hash: false,
    })

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right')

    map.on('load', () => {
      // ── Add the clusters data source ──
      map.addSource('clusters', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })

      // ── Outer glow ring (large, very transparent) ──
      map.addLayer({
        id: 'cluster-glow',
        type: 'circle',
        source: 'clusters',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['get', 'signal_count'],
            0,
            30, // min signal count → 30px radius
            50,
            80, // 50 signals → 80px radius
          ],
          'circle-color': [
            'match',
            ['get', 'safety_level'],
            'safe',
            SAFETY_COLORS.safe,
            'caution',
            SAFETY_COLORS.caution,
            'alert',
            SAFETY_COLORS.alert,
            /* default = unknown */ SAFETY_COLORS.unknown,
          ],
          'circle-opacity': 0.08,
          'circle-blur': 1.2,
        },
      })

      // ── Main fill circle ──
      map.addLayer({
        id: 'cluster-fill',
        type: 'circle',
        source: 'clusters',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'signal_count'], 0, 18, 50, 55],
          'circle-color': [
            'match',
            ['get', 'safety_level'],
            'safe',
            SAFETY_COLORS.safe,
            'caution',
            SAFETY_COLORS.caution,
            'alert',
            SAFETY_COLORS.alert,
            SAFETY_COLORS.unknown,
          ],
          'circle-opacity': ['case', ['==', ['get', 'safety_level'], 'unknown'], 0.18, 0.28],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': [
            'match',
            ['get', 'safety_level'],
            'safe',
            SAFETY_COLORS.safe,
            'caution',
            SAFETY_COLORS.caution,
            'alert',
            SAFETY_COLORS.alert,
            SAFETY_COLORS.unknown,
          ],
          'circle-stroke-opacity': 0.6,
        },
      })

      // ── Signal count label ──
      map.addLayer({
        id: 'cluster-label',
        type: 'symbol',
        source: 'clusters',
        filter: ['>=', ['get', 'signal_count'], 3], // Only show label if meaningful
        layout: {
          'text-field': ['get', 'signal_count'],
          'text-font': ['DIN Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12,
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'safety_level'],
            'safe',
            SAFETY_COLORS.safe,
            'caution',
            SAFETY_COLORS.caution,
            'alert',
            SAFETY_COLORS.alert,
            SAFETY_COLORS.unknown,
          ],
          'text-halo-color': 'white',
          'text-halo-width': 2,
        },
      })

      // ── Hover state ──
      map.addLayer({
        id: 'cluster-hover',
        type: 'circle',
        source: 'clusters',
        filter: ['==', ['id'], ''],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'signal_count'], 0, 22, 50, 60],
          'circle-color': 'transparent',
          'circle-stroke-width': 2,
          'circle-stroke-color': [
            'match',
            ['get', 'safety_level'],
            'safe',
            SAFETY_COLORS.safe,
            'caution',
            SAFETY_COLORS.caution,
            'alert',
            SAFETY_COLORS.alert,
            SAFETY_COLORS.unknown,
          ],
          'circle-stroke-opacity': 1,
        },
      })

      setMapReady(true)
    })

    // ── Update bounds on move end ──
    const updateBounds = () => {
      const bounds = map.getBounds()
      if (!bounds) return
      setMapBounds({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      })
    }

    map.on('moveend', updateBounds)
    // Get initial bounds after load
    map.on('load', updateBounds)

    // ── Hover interaction ──
    let hoveredId: string | number | null = null

    map.on('mousemove', 'cluster-fill', (e) => {
      if (!e.features?.length) return
      map.getCanvas().style.cursor = 'pointer'

      const id = e.features[0]?.id
      if (id !== hoveredId) {
        hoveredId = id ?? null
        map.setFilter('cluster-hover', ['==', ['id'], id ?? ''])
      }
    })

    map.on('mouseleave', 'cluster-fill', () => {
      map.getCanvas().style.cursor = ''
      hoveredId = null
      map.setFilter('cluster-hover', ['==', ['id'], ''])
    })

    // ── Click to select cluster ──
    map.on('click', 'cluster-fill', (e) => {
      if (!e.features?.length) return
      const props = e.features[0]?.properties
      if (!props) return

      // Find the full cluster object to pass to the panel
      const clicked = clusters.find((c) => c.id === props['id'])
      if (clicked) setSelectedCluster(clicked)
    })

    // ── Click in contribute mode — drop a pin ──
    map.on('click', (e) => {
      if (!contributeMode) return
      setPinLocation({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // ─── Update cluster data when it changes ─────────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current) return
    const source = mapRef.current.getSource('clusters') as mapboxgl.GeoJSONSource | undefined
    if (!source) return
    source.setData(clustersToGeoJSON(clusters))
  }, [clusters, mapReady])

  // ─── Contribute mode cursor ───────────────────────────────────
  useEffect(() => {
    if (!mapRef.current) return
    mapRef.current.getCanvas().style.cursor = contributeMode ? 'crosshair' : ''
  }, [contributeMode])

  // ─── Geolocate the user ───────────────────────────────────────
  function handleLocateMe() {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        setUserLocation({ lat, lng })
        mapRef.current?.flyTo({ center: [lng, lat], zoom: 14, duration: 1200 })
      },
      () => {
        // Permission denied or unavailable — silently ignore
      }
    )
  }

  return (
    <div className="relative h-full w-full">
      {/* Mapbox container */}
      <div ref={mapContainerRef} className="map-fullscreen" aria-label="Safety map" />

      {/* Map loading overlay */}
      {!mapReady && (
        <div className="map-fullscreen flex items-center justify-center bg-gray-100">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-teal-600" />
            <p className="text-sm text-gray-500">Loading map…</p>
          </div>
        </div>
      )}

      {/* Floating search bar */}
      <div className="absolute left-3 right-3 top-3 z-map-controls flex gap-2 md:left-4 md:right-auto md:w-72">
        <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-gray-100 bg-white px-3 shadow-sm">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="4.5" stroke="#9CA3AF" strokeWidth="1.2" />
            <path d="M10 10L13.5 13.5" stroke="#9CA3AF" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            placeholder="Search area or address…"
            className="flex-1 bg-transparent text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none"
          />
        </div>
        <button
          onClick={handleLocateMe}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-100 bg-white shadow-sm transition-colors hover:bg-gray-50"
          aria-label="Find my location"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="3" stroke="#374151" strokeWidth="1.3" />
            <path
              d="M8 1v2M8 13v2M1 8h2M13 8h2"
              stroke="#374151"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Map legend */}
      <div className="absolute bottom-4 left-3 z-map-controls flex items-center gap-3 rounded-lg border border-gray-100 bg-white px-3 py-2 shadow-sm md:bottom-8">
        {(['safe', 'caution', 'alert', 'unknown'] as SafetyLevel[]).map((level) => (
          <div key={level} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: SAFETY_COLORS[level] }}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium capitalize text-gray-600">{level}</span>
          </div>
        ))}
      </div>

      {/* Contribute FAB */}
      {!contributeMode && (
        <button
          onClick={() => setContributeMode(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setContributeMode(true)
            }
          }}
          className={[
            'absolute bottom-16 right-3 z-map-controls',
            'flex h-12 w-12 items-center justify-center rounded-full',
            'bg-teal-600 text-white shadow-lg transition-transform',
            'hover:bg-teal-800 active:scale-95',
            'md:bottom-8 md:right-4',
          ].join(' ')}
          aria-label="Add safety signal — press Enter to activate pin mode"
          aria-pressed={contributeMode}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path d="M11 4v14M4 11h14" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {/* Contribute mode banner */}
      {contributeMode && !pinLocation && (
        <div className="absolute left-1/2 top-16 z-map-controls -translate-x-1/2">
          <div className="flex items-center gap-2.5 rounded-full bg-gray-900 px-4 py-2.5 shadow-lg">
            <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
            <span className="text-sm font-medium text-white">Tap the map to place your signal</span>
            <button
              onClick={() => setContributeMode(false)}
              className="ml-1 text-gray-400 hover:text-white"
              aria-label="Cancel"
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
        </div>
      )}

      {/* Cluster detail panel */}
      {selectedCluster && (
        <ClusterPanel
          cluster={selectedCluster}
          onClose={() => setSelectedCluster(null)}
          onContribute={() => {
            setSelectedCluster(null)
            setContributeMode(true)
          }}
        />
      )}

      {/* Contribution form sheet */}
      {pinLocation && (
        <ContributeSheet
          lat={pinLocation.lat}
          lng={pinLocation.lng}
          onClose={() => {
            setPinLocation(null)
            setContributeMode(false)
          }}
          onSuccess={() => {
            setPinLocation(null)
            setContributeMode(false)
          }}
        />
      )}
    </div>
  )
}
