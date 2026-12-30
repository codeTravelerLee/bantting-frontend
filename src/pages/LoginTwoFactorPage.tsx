import { useNavigate } from 'react-router'
import { MfaStep } from '@/features/auth/twoFactor/MfaStep'

/** 소셜 로그인 뒤 2단계 인증 (서버가 /login/2fa로 보냄). 성공하면 원래 가려던 곳으로. */
export function LoginTwoFactorPage() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-dvh flex-col px-5 pt-16 pb-8">
      <MfaStep
        onDone={(returnTo) => navigate(returnTo, { replace: true })}
        onRestart={() => navigate('/login', { replace: true })}
      />
    </div>
  )
}
