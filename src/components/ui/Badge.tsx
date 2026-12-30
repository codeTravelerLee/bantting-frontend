import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap',
        className,
      )}
      {...props}
    />
  )
}
