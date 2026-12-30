import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

interface ChipProps extends ComponentProps<'button'> {
  selected?: boolean
}

/** 선택형 칩. 필터나 프리셋 선택에 씀. */
export function Chip({ selected = false, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors',
        'focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none',
        selected
          ? 'border-stone-900 bg-stone-900 text-white'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300',
        className,
      )}
      {...props}
    />
  )
}
