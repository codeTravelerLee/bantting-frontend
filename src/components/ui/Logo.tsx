import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
  /** 심볼만 보여줄지 */
  symbolOnly?: boolean
}

/** 반으로 나뉜 원: 하나를 둘이 나눈다는 뜻 */
export function LogoSymbol({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <rect width="32" height="32" rx="9" className="fill-brand-500" />
      <path d="M16 7a9 9 0 0 0 0 18z" fill="#fff" />
      <circle cx="16" cy="16" r="8" fill="none" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}

export function Logo({ className, symbolOnly = false }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoSymbol />
      {!symbolOnly && (
        <span className="text-[22px] font-bold tracking-tight text-stone-900">반띵</span>
      )}
      <span className="sr-only">반띵</span>
    </span>
  )
}
