import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://jaiga.app'

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/map', '/feed'],
        disallow: ['/admin', '/api/', '/profile'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
