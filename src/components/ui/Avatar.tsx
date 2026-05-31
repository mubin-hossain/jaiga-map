import Image from 'next/image'

interface AvatarProps {
  name?: string
  imageUrl?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
  verified?: boolean
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
}

function getInitials(name?: string): string {
  if (!name) return '?'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function Avatar({ name, imageUrl, size = 'sm', verified = false }: AvatarProps) {
  return (
    <div className="relative inline-flex shrink-0">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name ?? 'User avatar'}
          className={[SIZE_CLASSES[size], 'rounded-full object-cover'].join(' ')}
          width={48}
          height={48}
        />
      ) : (
        <div
          className={[
            SIZE_CLASSES[size],
            'flex items-center justify-center rounded-full',
            'bg-teal-50 font-medium text-teal-800',
          ].join(' ')}
          aria-label={name ? `${name}'s avatar` : 'User avatar'}
        >
          {getInitials(name)}
        </div>
      )}
      {verified && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-teal-600 text-white"
          aria-label="Verified user"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
            <path
              d="M1.5 4L3 5.5L6.5 2.5"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
    </div>
  )
}
