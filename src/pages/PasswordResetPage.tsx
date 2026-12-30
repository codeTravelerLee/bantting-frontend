import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { api, unwrap } from '@/lib/api/client'
import { ApiError } from '@/lib/api/problem'

/** 비밀번호 찾기: 학교 메일로 코드 → 새 비밀번호. 가입 여부는 화면으로 알려주지 않음. */
export function PasswordResetPage() {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const showToast = useToast()
  const request = useMutation({
    mutationFn: () =>
      unwrap(
        api.POST('/api/v1/auth/password-reset/request', {
          body: { email: email.trim().toLowerCase() },
        }),
      ),
  })
  const confirm = useMutation({
    mutationFn: () =>
      unwrap(
        api.POST('/api/v1/auth/password-reset/confirm', {
          body: { email: email.trim().toLowerCase(), code, newPassword: password },
        }),
      ),
  })
  const error = (request.error ?? confirm.error) as unknown

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (step === 'email') request.mutate(undefined, { onSuccess: () => setStep('code') })
    else
      confirm.mutate(undefined, {
        onSuccess: () => {
          showToast('비밀번호를 바꿨어요. 다시 로그인해 주세요.')
          navigate('/login', { replace: true })
        },
      })
  }

  return (
    <div>
      <PageHeader title="비밀번호 찾기" backTo="/login" />
      <form onSubmit={submit} className="flex flex-col gap-4 px-5">
        <TextField
          label="학교 이메일"
          type="email"
          value={email}
          disabled={step === 'code'}
          onChange={(e) => setEmail(e.target.value)}
        />
        {step === 'code' && (
          <>
            <p className="text-sm text-stone-600">
              가입된 메일이면 인증번호를 보냈어요. 메일함을 확인해 주세요.
            </p>
            <TextField
              label="인증번호 6자리"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <TextField
              label="새 비밀번호 (10자 이상)"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </>
        )}
        {error instanceof ApiError && <p className="text-sm text-red-500">{error.message}</p>}
        <Button
          type="submit"
          fullWidth
          disabled={
            step === 'email' ? !email.includes('@') : code.length !== 6 || password.length < 10
          }
        >
          {step === 'email' ? '인증번호 받기' : '비밀번호 바꾸기'}
        </Button>
      </form>
    </div>
  )
}
