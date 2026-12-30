import { useState } from 'react'
import { ShieldCheck, ShieldOff } from 'lucide-react'
import { Link } from 'react-router'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/components/ui/buttonStyles'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useReauthGuard } from '@/features/account/useReauthGuard'
import { ApiError } from '@/lib/api/problem'
import { useTwoFactorActions, useTwoFactorStatus } from './api'
import { CodeInput } from './CodeInput'
import { RecoveryCodesView } from './RecoveryCodesView'

const dateFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' })

/** 설정 > 보안의 "2단계 인증" 칸 */
export function TwoFactorSection() {
  const status = useTwoFactorStatus()
  const actions = useTwoFactorActions()
  const { guard, sheet } = useReauthGuard()
  const showToast = useToast()
  const [disabling, setDisabling] = useState(false)
  const [codes, setCodes] = useState<string[]>()
  const s = status.data
  const fail = (e: unknown) => showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.')

  return (
    <section className="mt-8 px-5">
      <h2 className="mb-2 text-sm font-semibold text-stone-500">2단계 인증</h2>
      <div className="rounded-2xl border border-stone-200 p-4">
        {!s ? (
          <div className="h-16" />
        ) : s.enabled ? (
          <>
            <div className="flex items-center gap-3">
              <ShieldCheck className="size-6 text-emerald-600" />
              <div className="flex-1">
                <p className="font-semibold">켜져 있어요</p>
                <p className="text-xs text-stone-500">
                  {s.enabledAt && `${dateFormatter.format(new Date(s.enabledAt))}부터 · `}
                  인증 앱 코드로 로그인해요
                </p>
              </div>
            </div>
            <p
              className={`mt-3 text-sm ${s.recoveryCodesRemaining <= 3 ? 'font-semibold text-red-600' : 'text-stone-600'}`}
            >
              남은 복구 코드 {s.recoveryCodesRemaining}개
              {s.recoveryCodesRemaining <= 3 && ' · 새로 만들어 두세요'}
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                disabled={actions.regenerate.isPending}
                onClick={() =>
                  guard(() => actions.regenerate.mutateAsync().then((r) => setCodes(r.codes)), fail)
                }
              >
                복구 코드 새로 만들기
              </Button>
              {!s.required && (
                <Button variant="ghost" size="sm" onClick={() => setDisabling(true)}>
                  끄기
                </Button>
              )}
            </div>
            {s.required && (
              <p className="mt-2 text-xs text-stone-500">
                관리자 계정은 2단계 인증을 끌 수 없어요.
              </p>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <ShieldOff className="size-6 text-stone-400" />
              <div className="flex-1">
                <p className="font-semibold">꺼져 있어요</p>
                <p className="text-xs text-stone-500">
                  비밀번호가 유출돼도 내 휴대폰 없이는 로그인할 수 없게 해요. 돈이 오가는 방장이라면
                  켜 두는 걸 권해요.
                </p>
              </div>
            </div>
            <Link
              to="/me/security/2fa"
              className={buttonStyles({ fullWidth: true, className: 'mt-3' })}
            >
              2단계 인증 켜기
            </Link>
          </>
        )}
      </div>

      {disabling && (
        <BottomSheet open title="2단계 인증 끄기" onClose={() => setDisabling(false)}>
          <p className="mb-4 text-sm text-stone-600">
            끄면 비밀번호만으로 로그인돼요. 인증 앱의 현재 코드(또는 복구 코드)를 입력해 주세요.
          </p>
          <CodeInput
            submitLabel="끄기"
            pending={actions.disable.isPending}
            error={
              actions.disable.error instanceof ApiError &&
              actions.disable.error.code !== 'REAUTH_REQUIRED'
                ? actions.disable.error.message
                : undefined
            }
            onSubmit={(code) =>
              guard(() =>
                actions.disable.mutateAsync(code).then(() => {
                  setDisabling(false)
                  showToast('2단계 인증을 껐어요.')
                }),
              )
            }
          />
        </BottomSheet>
      )}
      {codes && (
        <BottomSheet open title="새 복구 코드" onClose={() => setCodes(undefined)}>
          <p className="mb-3 text-sm text-stone-600">이전 복구 코드는 이제 쓸 수 없어요.</p>
          <RecoveryCodesView codes={codes} onDone={() => setCodes(undefined)} />
        </BottomSheet>
      )}
      {sheet}
    </section>
  )
}
