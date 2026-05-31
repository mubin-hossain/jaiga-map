import type { NextConfig } from 'next'

const securityHeaders = [
  {
    // Prevent the page from being embedded in iframes (clickjacking protection)
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    // Prevent MIME-type sniffing
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    // Control referrer information sent with requests
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    // Disable browser features Jaiga does not use
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), payment=(), usb=()',
    // Note: geolocation intentionally omitted — we use it for locate-me
  },
  {
    // Force HTTPS for 1 year
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  {
    // Content Security Policy
    // Mapbox requires specific domains for tiles and workers
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // Scripts: self + Mapbox worker blob
      "script-src 'self' 'unsafe-eval' blob: https://api.mapbox.com",
      // Styles: self + Mapbox
      "style-src 'self' 'unsafe-inline' https://api.mapbox.com https://fonts.googleapis.com",
      // Images: self + Mapbox tiles + data URIs
      "img-src 'self' data: blob: https://*.mapbox.com https://*.supabase.co",
      // Fonts
      "font-src 'self' https://fonts.gstatic.com",
      // WebWorkers (Mapbox GL requires this)
      'worker-src blob:',
      // Connections: self + Supabase + Mapbox
      [
        "connect-src 'self'",
        'https://*.supabase.co',
        'wss://*.supabase.co',
        'https://api.mapbox.com',
        'https://events.mapbox.com',
        'https://*.tiles.mapbox.com',
      ].join(' '),
      // Frames: none
      "frame-ancestors 'none'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  transpilePackages: ['mapbox-gl'],

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },

  // Apply security headers to all routes
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },

  // Reduce bundle size
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
}

export default nextConfig
