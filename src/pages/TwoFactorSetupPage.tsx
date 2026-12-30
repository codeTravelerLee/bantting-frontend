import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Smartphone } from 'lucide-react'
import QRCode from 'qrcode'
import { Navigate, useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useReauthGuard } from '@/features/account/useReauthGuard'
import {
  useTwoFactorActions,
  useTwoFactorStatus,
  type TwoFactorSetup,
} from '@/features/auth/twoFactor/api'
import { CodeInput } from '@/features/auth/twoFactor/CodeInput'
import { RecoveryCodesView } from '@/features/auth/twoFactor/RecoveryCodesView'
import { ApiError } from '@/lib/api/problem'

type Step =
  | { name: 'intro' }
  | { name: 'scan'; setup: TwoFactorSetup }
  | { name: 'verify'; setup: TwoFactorSetup }
  | { name: 'codes'; codes: string[] }

/** 2단계 인증 켜기: 안내 → QR(또는 키) 등록 → 코드 확인 → 복구 코드 저장 */
export function TwoFactorSetupPage() {
  const status = useTwoFactorStatus()
  const actions = useTwoFactorActions()
  const { guard, sheet } = useReauthGuard()
  const navigate = useNavigate()
  const showToast = useToast()
  const [step, setStep] = useState<Step>({ name: 'intro' })
  const fail = (e: unknown) => showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.')

  if (status.data?.enabled && step.name !== 'codes') return <Navigate to="/me/security" replace />

  const total = 3
  const index = { intro: 0, scan: 1, verify: 2, codes: 3 }[step.name]

  return (
    <div className="pb-10">
      <PageHeader title="2단계 인증 켜기" backTo="/me/security" />
      {index > 0 && (
        <div className="flex gap-1.5 px-5 pt-3" aria-label={`${index}/${total} 단계`}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${i < index ? 'bg-brand-500' : 'bg-stone-200'}`}
            />
          ))}
        </div>
      )}
      <div className="px-5 pt-6">
        {step.name === 'intro' && (
          <div className="flex flex-col gap-5">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50">
              <Smartphone className="size-7 text-brand-600" />
            </span>
            <div>
              <h2 className="text-[22px] font-bold">비밀번호가 새도 계정은 지켜요</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-stone-600">
                로그인할 때 비밀번호와 함께 인증 앱의 6자리 코드를 입력해요. 코드는 30초마다 바뀌고
                내 휴대폰에서만 볼 수 있어요.
              </p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-700">
              <p className="font-semibold">먼저 인증 앱을 설치해 주세요 (무료)</p>
              <p className="mt-1">Google Authenticator, Microsoft Authenticator, 1Password 등</p>
            </div>
            <Button
              size="lg"
              fullWidth
              disabled={actions.setup.isPending}
              onClick={() =>
                guard(
                  () =>
                    actions.setup.mutateAsync().then((setup) => setStep({ name: 'scan', setup })),
                  fail,
                )
              }
            >
              시작하기
            </Button>
          </div>
        )}

        {step.name === 'scan' && (
          <ScanStep
            setup={step.setup}
            onNext={() => setStep({ name: 'verify', setup: step.setup })}
          />
        )}

        {step.name === 'verify' && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-[22px] font-bold">앱에 보이는 코드를 입력해요</h2>
              <p className="mt-2 text-[15px] text-stone-600">
                맞으면 2단계 인증이 켜져요. 10분 안에 입력해 주세요.
              </p>
            </div>
            <CodeInput
              allowRecovery={false}
              submitLabel="켜기"
              pending={actions.enable.isPending}
              error={
                actions.enable.error instanceof ApiError ? actions.enable.error.message : undefined
              }
              onSubmit={(code) =>
                guard(
                  () =>
                    actions.enable
                      .mutateAsync(code)
                      .then((r) => setStep({ name: 'codes', codes: r.codes })),
                  (e) => {
                    if (e instanceof ApiError && e.code === 'TWO_FACTOR_SETUP_EXPIRED')
                      setStep({ name: 'intro' })
                  },
                )
              }
            />
            <button
              type="button"
              className="text-sm text-stone-500 underline underline-offset-2"
              onClick={() => setStep({ name: 'scan', setup: step.setup })}
            >
              QR 코드 다시 보기
            </button>
          </div>
        )}

        {step.name === 'codes' && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-[22px] font-bold">2단계 인증이 켜졌어요</h2>
              <p className="mt-2 text-[15px] text-stone-600">
                마지막으로 복구 코드를 저장해 주세요.
              </p>
            </div>
            <RecoveryCodesView
              codes={step.codes}
              onDone={() => {
                showToast('2단계 인증을 켰어요.')
                navigate('/me/security', { replace: true })
              }}
            />
          </div>
        )}
      </div>
      {sheet}
    </div>
  )
}

function ScanStep({ setup, onNext }: { setup: TwoFactorSetup; onNext: () => void }) {
  const showToast = useToast()
  const [qr, setQr] = useState<string>()
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(setup.otpauthUri, { margin: 1, width: 440, errorCorrectionLevel: 'M' })
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(undefined))
    return () => {
      alive = false
    }
  }, [setup.otpauthUri])

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-[22px] font-bold">인증 앱에 반띵을 추가해요</h2>
        <p className="mt-2 text-[15px] text-stone-600">
          인증 앱에서 <strong>+ → QR 코드 스캔</strong>을 누르고 아래 코드를 찍어 주세요.
        </p>
      </div>
      <div className="mx-auto flex size-56 items-center justify-center rounded-2xl border border-stone-200 bg-white p-3">
        {qr ? (
          <img src={qr} alt="인증 앱에 등록할 QR 코드" className="size-full" />
        ) : (
          <span className="text-sm text-stone-400">QR 만드는 중…</span>
        )}
      </div>
      <a
        href={setup.otpauthUri}
        className="flex h-12 items-center justify-center gap-2 rounded-xl border border-stone-300 font-semibold"
      >
        이 휴대폰의 인증 앱에서 열기
        <ExternalLink className="size-4" />
      </a>
      <div className="rounded-2xl bg-stone-50 p-4">
        <p className="text-sm text-stone-600">QR을 못 찍으면 이 키를 직접 입력해요 (시간 기준)</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 font-mono text-[15px] font-semibold tracking-wider break-words">
            {setup.manualKey}
          </code>
          <button
            type="button"
            aria-label="키 복사"
            className="flex size-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
            onClick={() =>
              navigator.clipboard
                .writeText(setup.manualKey.replace(/\s/g, ''))
                .then(() => showToast('키를 복사했어요.'))
                .catch(() => showToast('복사하지 못했어요. 직접 입력해 주세요.'))
            }
          >
            <Copy className="size-4" />
          </button>
        </div>
      </div>
      <Button size="lg" fullWidth onClick={onNext}>
        등록했어요
      </Button>
    </div>
  )
}
