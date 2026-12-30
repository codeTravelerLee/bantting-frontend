import { cn } from '@/lib/cn'
import { SOCIAL_PROVIDERS, startSocial } from '../social'

interface Props {
  returnTo: string
  rememberMe?: boolean
}

/** 로그인 화면의 "카카오로 계속하기 / 구글로 계속하기" */
export function SocialButtons({ returnTo, rememberMe = true }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {SOCIAL_PROVIDERS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => startSocial(p.id, 'login', returnTo, rememberMe)}
          className={cn(
            'h-12 w-full rounded-xl text-[15px] font-semibold transition-colors',
            p.className,
          )}
        >
          {p.name}로 계속하기
        </button>
      ))}
    </div>
  )
}
