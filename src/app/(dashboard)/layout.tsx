import type { ReactNode } from 'react'

import { Sidebar } from '@/components/layout/Sidebar'
import { BottomNav } from '@/components/layout/BottomNav'

interface DashboardLayoutProps {
  children: ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50">
      {/* Skip to main content — keyboard and screen reader navigation */}
      <a
        href="#main-content"
        className={[
          'absolute left-4 top-4 z-100 -translate-y-20 rounded-lg',
          'bg-teal-600 px-4 py-2 text-sm font-medium text-white',
          'focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-teal-400',
          'transition-transform duration-150',
        ].join(' ')}
      >
        Skip to main content
      </a>

      <div className="hidden md:flex md:shrink-0">
        <Sidebar />
      </div>

      <main
        id="main-content"
        className="relative flex flex-1 flex-col overflow-hidden"
        tabIndex={-1}
      >
        {children}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
        <BottomNav />
      </div>
    </div>
  )
}
