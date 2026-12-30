import type { ReactNode } from 'react'

/** 데스크톱에서도 모바일 폭으로 보여주는 앱 프레임 */
export function MobileFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto min-h-dvh max-w-md bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_8px_40px_rgb(0_0_0/0.08)]">
      {children}
    </div>
  )
}
