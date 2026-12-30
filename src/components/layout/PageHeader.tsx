import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

interface PageHeaderProps {
  title?: string
  /** 뒤로가기 버튼을 누르면 갈 곳. 없으면 history back */
  backTo?: string
  right?: ReactNode
  /** 탭 화면처럼 돌아갈 곳이 없으면 false */
  back?: boolean
}

export function PageHeader({ title, backTo, right, back = true }: PageHeaderProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (backTo) navigate(backTo)
    else navigate(-1)
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-stone-100 bg-white/95 px-2 backdrop-blur">
      {back && (
        <button
          type="button"
          onClick={handleBack}
          aria-label="뒤로 가기"
          className="flex size-11 items-center justify-center rounded-full text-stone-700 hover:bg-stone-100"
        >
          <ChevronLeft className="size-6" />
        </button>
      )}
      {title && (
        <h1
          className={`min-w-0 flex-1 truncate font-bold ${back ? 'text-[17px]' : 'pl-3 text-[20px]'}`}
        >
          {title}
        </h1>
      )}
      {right && <div className="ml-auto flex items-center">{right}</div>}
    </header>
  )
}
