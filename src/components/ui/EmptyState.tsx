import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-stone-100">
        <span className="block h-7 w-3.5 rounded-l-full bg-stone-300" />
        <span className="block h-7 w-3.5 rounded-r-full border-2 border-l-0 border-stone-300" />
      </div>
      <p className="font-semibold text-stone-800">{title}</p>
      {description && <p className="text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
