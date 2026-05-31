interface CardProps {
  children: React.ReactNode
  className?: string
  padding?: 'sm' | 'md' | 'lg' | 'none'
  interactive?: boolean
  onClick?: () => void
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-5',
}

export function Card({
  children,
  className = '',
  padding = 'md',
  interactive = false,
  onClick,
}: CardProps) {
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      onClick={onClick}
      className={[
        'w-full rounded-map border border-gray-100 bg-white text-left',
        PADDING_CLASSES[padding],
        interactive || onClick
          ? 'cursor-pointer transition-shadow duration-150 hover:shadow-sm active:scale-[0.99]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Tag>
  )
}

// Divider inside a card
export function CardDivider() {
  return <div className="my-3 h-px bg-gray-100" />
}

// Section header inside a card
export function CardSection({ title }: { title: string }) {
  return (
    <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-gray-400">{title}</p>
  )
}
