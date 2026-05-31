import Link from 'next/link'

import { Button } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mb-4 text-3xl font-medium text-gray-900">
          Jai<span className="text-teal-600">ga</span>
        </div>
        <p className="text-[11px] font-medium uppercase tracking-widest text-gray-400">404</p>
        <h1 className="mt-2 text-[17px] font-medium text-gray-900">Page not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-6">
          <Link href="/map">
            <Button variant="primary" size="md">
              Back to map
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
