'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'
import { Avatar } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

const NAV_ITEMS = [
  { href: '/map', label: 'Safety map', icon: 'map' },
  { href: '/feed', label: 'Activity feed', icon: 'activity' },
  { href: '/profile', label: 'My profile', icon: 'user' },
] as const

const ADMIN_ITEMS = [{ href: '/admin', label: 'Moderation', icon: 'shield' }] as const

function NavIcon({ name }: { name: string }) {
  const icons: Record<string, React.ReactNode> = {
    map: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M1 3.5L5.5 2L10.5 4L15 2.5V12.5L10.5 14L5.5 12L1 13.5V3.5Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
          fill="none"
        />
        <path d="M5.5 2V12M10.5 4V14" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
    activity: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <polyline
          points="1,8 4,4 7,10 10,6 13,8 15,7"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    ),
    user: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M2 14c0-3.314 2.686-5 6-5s6 1.686 6 5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    ),
    shield: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M8 2L3 4V8.5C3 11.5 5.5 14 8 14.5C10.5 14 13 11.5 13 8.5V4L8 2Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M5.5 8.5L7 10L10.5 6"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    settings: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  }
  return <span className="text-current">{icons[name]}</span>
}

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { profile } = useAuth()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="flex h-full w-sidebar flex-col border-r border-gray-100 bg-white">
      {/* Brand */}
      <div className="flex h-nav-desktop items-center border-b border-gray-100 px-4">
        <Link href="/map" className="text-[17px] font-medium text-gray-900">
          Jai<span className="text-teal-600">ga</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        <p className="mb-1 px-2 text-[10px] font-medium uppercase tracking-widest text-gray-400">
          Explore
        </p>
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={[
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                active
                  ? 'bg-teal-50 font-medium text-teal-800'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              ].join(' ')}
              aria-current={active ? 'page' : undefined}
            >
              <NavIcon name={icon} />
              {label}
            </Link>
          )
        })}

        {profile?.is_moderator && (
          <>
            <p className="mb-1 mt-4 px-2 text-[10px] font-medium uppercase tracking-widest text-gray-400">
              Admin
            </p>
            {ADMIN_ITEMS.map(({ href, label, icon }) => {
              const active = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  className={[
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                    active
                      ? 'bg-teal-50 font-medium text-teal-800'
                      : 'text-gray-600 hover:bg-gray-50',
                  ].join(' ')}
                  aria-current={active ? 'page' : undefined}
                >
                  <NavIcon name={icon} />
                  {label}
                </Link>
              )
            })}
          </>
        )}
      </nav>

      {/* User section */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar
            name={profile?.display_name ?? profile?.username}
            imageUrl={profile?.avatar_url}
            size="sm"
            verified={profile?.is_verified}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-gray-900">
              {profile?.display_name ?? profile?.username ?? 'Loading…'}
            </p>
            <div className="flex items-center gap-1.5">
              <div className="h-1 flex-1 rounded-full bg-gray-100">
                <div
                  className="h-1 rounded-full bg-teal-400 transition-all duration-500"
                  style={{ width: `${(profile?.trust_score ?? 0.1) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-gray-400">
                {((profile?.trust_score ?? 0.1) * 100).toFixed(0)}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="rounded p-1 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
            aria-label="Sign out"
          >
            <NavIcon name="settings" />
          </button>
        </div>
      </div>
    </aside>
  )
}
