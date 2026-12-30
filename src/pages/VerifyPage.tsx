import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { useToast } from '@/components/ui/toast/ToastContext'
import { SignupCodeStep, type VerifiedSchool } from '@/features/auth/components/SignupCodeStep'
import { SignupEmailStep } from '@/features/auth/components/SignupEmailStep'
import { SignupProfileStep } from '@/features/auth/components/SignupProfileStep'
import { useMe, usePendingSocial } from '@/features/auth/api'
import { providerName } from '@/features/auth/social'

type Step =
  | { name: 'email' }
  | { name: 'code'; email: string }
  | { name: 'profile'; email: string; verified: VerifiedSchool }

/** 가입: 메일 → 인증번호 → 프로필·비밀번호·약관. 단계 상태는 이 페이지만 앎. */
export function VerifyPage() {
  const { data: me } = useMe()
  const navigate = useNavigate()
  const showToast = useToast()
  const [step, setStep] = useState<Step>({ name: 'email' })
  const [lastEmail, setLastEmail] = useState('')
  // 소셜 로그인 → 연결된 계정 없음 → /signup?social=google 로 온 경우
  const [searchParams] = useSearchParams()
  const pending = usePendingSocial(searchParams.has('social'))
  const socialProviderName = pending.data ? providerName(pending.data.provider) : undefined

  if (me) return <Navigate to="/" replace />

  const goBack = () => {
    if (step.name === 'code') setStep({ name: 'email' })
    // 프로필 단계에서 뒤로 가면 토큰을 버리고 메일부터 (코드는 이미 소비됨)
    if (step.name === 'profile') setStep({ name: 'email' })
  }

  return (
    <div className="flex min-h-dvh flex-col px-5 pt-4 pb-8">
      <div className="flex h-12 items-center">
        {step.name !== 'email' && (
          <button
            type="button"
            onClick={goBack}
            aria-label="이전 단계"
            className="-ml-3 flex size-11 items-center justify-center rounded-full hover:bg-stone-100"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
      </div>

      {socialProviderName && step.name === 'email' && (
        <p className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-stone-700">
          {socialProviderName} 계정과 연결된 반띵 계정이 아직 없어요. 학교 메일로 인증하면 이{' '}
          {socialProviderName} 계정으로 바로 가입돼요.
        </p>
      )}

      {step.name === 'email' && (
        <SignupEmailStep
          defaultEmail={lastEmail}
          onSent={(email) => {
            setLastEmail(email)
            setStep({ name: 'code', email })
          }}
        />
      )}

      {step.name === 'code' && (
        <SignupCodeStep
          email={step.email}
          onVerified={(verified) => setStep({ name: 'profile', email: step.email, verified })}
        />
      )}

      {step.name === 'profile' && (
        <SignupProfileStep
          verified={step.verified}
          socialProviderName={socialProviderName}
          onExpired={() => {
            showToast('인증 시간이 지났어요. 메일 인증을 다시 해 주세요.')
            setStep({ name: 'email' })
          }}
          // 서버가 가입과 동시에 로그인시키고, useSignup이 me 캐시를 채움
          onSignedUp={() => navigate('/', { replace: true })}
        />
      )}
    </div>
  )
}
