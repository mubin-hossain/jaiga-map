'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  {
    href: '/map',
    label: 'Map',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path
          d="M2 5.5L7.5 3.5L14.5 6L20 4V17L14.5 19L7.5 16.5L2 18.5V5.5Z"
          stroke="currentColor"
          strokeWidth={active ? '1.6' : '1.3'}
          strokeLinejoin="round"
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.1' : '0'}
        />
      </svg>
    ),
  },
  {
    href: '/feed',
    label: 'Feed',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <polyline
          points="2,11 6,6 10,14 14,9 18,11 20,10"
          stroke="currentColor"
          strokeWidth={active ? '1.6' : '1.3'}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: '/profile',
    label: 'Profile',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <circle
          cx="11"
          cy="7.5"
          r="3.5"
          stroke="currentColor"
          strokeWidth={active ? '1.6' : '1.3'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.1' : '0'}
        />
        <path
          d="M3 19.5c0-4.418 3.582-7 8-7s8 2.582 8 7"
          stroke="currentColor"
          strokeWidth={active ? '1.6' : '1.3'}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
] as const

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="flex h-nav-mobile items-center justify-around border-t border-gray-100 bg-white"
      aria-label="Mobile navigation"
    >
      {TABS.map(({ href, label, icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            className={[
              'flex min-w-[56px] flex-col items-center gap-1 py-1.5',
              active ? 'text-teal-600' : 'text-gray-400',
            ].join(' ')}
            aria-current={active ? 'page' : undefined}
          >
            {icon(active)}
            <span
              className={`text-[10px] font-medium ${active ? 'text-teal-600' : 'text-gray-400'}`}
            >
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
