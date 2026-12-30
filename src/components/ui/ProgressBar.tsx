import { cn } from '@/lib/cn'

interface ProgressBarProps {
  /** 0~1 */
  ratio: number
  barClassName?: string
  className?: string
  label?: string
}

export function ProgressBar({ ratio, barClassName, className, label }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100)

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label}
      className={cn('h-2 overflow-hidden rounded-full bg-stone-100', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', barClassName)}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
