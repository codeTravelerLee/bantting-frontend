import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/lib/api/problem'
import { useLoginMfa } from '../api'
import { CodeInput } from './CodeInput'

/** 이 오류가 나면 코드 대기 상태가 서버에서 지워졌음 → 처음(비밀번호·소셜)부터 */
const RESTART = new Set(['MFA_LOGIN_EXPIRED', 'MFA_TOO_MANY_ATTEMPTS'])

/** 로그인 2단계 화면. 비밀번호 로그인(같은 화면)과 소셜 로그인(/login/2fa)이 같이 씀. */
export function MfaStep({
  onDone,
  onRestart,
}: {
  onDone: (returnTo: string) => void
  onRestart: () => void
}) {
  const mfa = useLoginMfa()
  const error = mfa.error instanceof ApiError ? mfa.error : undefined
  const mustRestart = error?.code != null && RESTART.has(error.code)

  return (
    <div className="flex flex-col">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50">
        <ShieldCheck className="size-7 text-brand-600" />
      </span>
      <h1 className="mt-5 text-[26px] leading-tight font-bold">2단계 인증</h1>
      <p className="mt-2 text-[15px] text-stone-600">
        구글 OTP 같은 인증 앱에서 <strong>반띵</strong>의 6자리 코드를 입력해 주세요.
      </p>
      <div className="mt-8">
        {mustRestart ? (
          <div className="flex flex-col gap-3">
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error?.message}
            </p>
            <Button size="lg" fullWidth onClick={onRestart}>
              다시 로그인하기
            </Button>
          </div>
        ) : (
          <CodeInput
            pending={mfa.isPending}
            error={error?.message}
            submitLabel="로그인"
            onSubmit={(code) => mfa.mutate(code, { onSuccess: (res) => onDone(res.returnTo) })}
          />
        )}
      </div>
    </div>
  )
}
