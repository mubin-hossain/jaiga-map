export const MAPBOX_CONFIG = {
  token: process.env.NEXT_PUBLIC_MAPBOX_TOKEN!,
  
  // Default map center — Dhaka, Bangladesh
  defaultCenter: {
    lat: 23.8103,
    lng: 90.4125,
  },
  
  defaultZoom: 12,
  minZoom: 9,
  maxZoom: 18,
  
  // Map styles — Mapbox style URLs
  styles: {
    light: 'mapbox://styles/mapbox/light-v11',
    dark: 'mapbox://styles/mapbox/dark-v11',
    // We'll create a custom style later for branded experience
  },
  
  // Zoom thresholds that control cluster granularity
  clusterZoom: {
    region: 10,     // Zoom < 10: city-level clusters
    area: 13,       // Zoom 10–13: neighbourhood clusters  
    block: 15,      // Zoom > 15: block-level detail
  },
} as const