interface EmptyStateProps {
  title: string
  description: string
  action?: React.ReactNode
  icon?: React.ReactNode
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          {icon}
        </div>
      )}
      <h3 className="text-[15px] font-medium text-gray-900">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-gray-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
