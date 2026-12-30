import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { useLogin, useMe } from '@/features/auth/api'
import { SocialButtons } from '@/features/auth/components/SocialButtons'
import { SOCIAL_ERROR_MESSAGES } from '@/features/auth/social'
import { MfaStep } from '@/features/auth/twoFactor/MfaStep'
import { loginSchema, type LoginForm } from '@/features/auth/schemas'
import { applyServerErrors } from '@/lib/api/formErrors'

export function LoginPage() {
  const { data: me } = useMe()
  const login = useLogin()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [searchParams] = useSearchParams()
  const socialError = searchParams.get('socialError')

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  })

  const rememberMe = useWatch({ control, name: 'rememberMe' })
  // 비밀번호는 맞았고 2단계 인증 코드를 기다리는 중
  const [mfa, setMfa] = useState(false)

  if (me) return <Navigate to={from} replace />

  if (mfa) {
    return (
      <div className="flex min-h-dvh flex-col px-5 pt-16 pb-8">
        <MfaStep onDone={() => navigate(from, { replace: true })} onRestart={() => setMfa(false)} />
      </div>
    )
  }

  const onSubmit = handleSubmit((form) => {
    login.mutate(
      { ...form, email: form.email.trim().toLowerCase() },
      {
        onSuccess: (outcome) =>
          outcome.kind === 'mfa' ? setMfa(true) : navigate(from, { replace: true }),
        // 로그인 실패·잠금·정지는 모두 폼 위에 한 줄로. 어느 칸이 틀렸는지 알려주지 않음.
        onError: (error) => applyServerErrors(error, setError),
      },
    )
  })

  return (
    <div className="flex min-h-dvh flex-col px-5 pt-16 pb-8">
      <form onSubmit={onSubmit} className="flex flex-1 flex-col" noValidate>
        <Logo />
        <h1 className="mt-6 text-[26px] leading-tight font-bold">다시 만나서 반가워요</h1>

        <div className="mt-8 flex flex-col gap-5">
          <TextField
            label="학교 이메일"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="학번@skku.edu"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="비밀번호"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              className="size-5 accent-brand-500"
              {...register('rememberMe')}
            />
            로그인 유지 (30일)
          </label>
          {socialError && !errors.root && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {SOCIAL_ERROR_MESSAGES[socialError] ?? SOCIAL_ERROR_MESSAGES.SOCIAL_LOGIN_FAILED}
            </p>
          )}
          {errors.root && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {errors.root.message}
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-8">
          <Button type="submit" size="lg" fullWidth disabled={login.isPending}>
            {login.isPending ? '로그인하는 중…' : '로그인'}
          </Button>
          <div className="my-1 flex items-center gap-3 text-xs text-stone-400">
            <span className="h-px flex-1 bg-stone-200" />
            또는
            <span className="h-px flex-1 bg-stone-200" />
          </div>
          <SocialButtons returnTo={from} rememberMe={rememberMe} />
          <Link to="/password-reset" className="text-center text-sm text-stone-500">
            비밀번호를 잊었어요
          </Link>
          <p className="text-center text-sm text-stone-600">
            처음이에요?{' '}
            <Link to="/signup" className="font-semibold text-brand-600">
              학교 메일로 가입하기
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}
