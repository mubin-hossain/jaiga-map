import type { Metadata, Viewport } from 'next'

import { ToastProvider } from '@/components/ui/Toast'
import '@/app/globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Jaiga — Community Safety Map',
    template: '%s | Jaiga',
  },
  description:
    'A community-driven urban safety awareness platform. View safe and unsafe areas, contribute safety signals, and explore community insights.',
  keywords: ['safety', 'community', 'urban', 'map', 'civic'],
  authors: [{ name: 'Jaiga' }],
  creator: 'Jaiga',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    siteName: 'Jaiga',
    title: 'Jaiga — Community Safety Map',
    description: 'Community-driven urban safety awareness.',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0F6E56',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
