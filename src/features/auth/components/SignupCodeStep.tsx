import { useState, type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { ApiError } from '@/lib/api/problem'
import { useConfirmSignupCode, useRequestSignupCode } from '../api'

const CODE_LENGTH = 6

export interface VerifiedSchool {
  verificationToken: string
  schoolCode: string
  schoolName: string
}

interface Props {
  email: string
  onVerified: (result: VerifiedSchool) => void
}

export function SignupCodeStep({ email, onVerified }: Props) {
  const [code, setCode] = useState('')
  const confirm = useConfirmSignupCode()
  const resend = useRequestSignupCode()
  const showToast = useToast()

  const error = confirm.error instanceof ApiError ? confirm.error : undefined
  // 너무 많이 틀렸거나 만료되면 이 코드는 더 못 씀 → 다시 받기를 눈에 띄게
  const mustResend =
    error?.code === 'VERIFICATION_TOO_MANY_ATTEMPTS' || error?.code === 'VERIFICATION_EXPIRED'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    confirm.mutate({ email, code }, { onSuccess: onVerified })
  }

  const handleResend = () => {
    resend.mutate(email, {
      onSuccess: () => {
        confirm.reset()
        setCode('')
        showToast('인증번호를 다시 보냈어요.')
      },
      onError: (e) => showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.'),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <h1 className="text-[26px] leading-tight font-bold">
        메일로 받은
        <br />
        인증번호를 입력해 주세요
      </h1>
      <p className="mt-3 text-stone-600">
        <span className="font-semibold text-stone-900">{email}</span>로 보냈어요. 10분 동안
        유효해요.
      </p>

      <div className="mt-8">
        <TextField
          label="인증번호 6자리"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          placeholder="000000"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''))
            if (!mustResend) confirm.reset()
          }}
          error={error?.message}
          hint="메일이 안 보이면 스팸함도 확인해 주세요."
          className="text-center text-xl tracking-[0.5em]"
          autoFocus
        />
        <button
          type="button"
          onClick={handleResend}
          disabled={resend.isPending}
          className="mt-3 text-sm font-semibold text-brand-600 underline-offset-2 hover:underline disabled:opacity-50"
        >
          인증번호 다시 받기
        </button>
      </div>

      <div className="mt-6 flex gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-stone-700">
        <ShieldCheck className="size-5 shrink-0 text-brand-600" />
        <p>학교 메일은 인증에만 쓰고, 다른 사람에게는 닉네임과 캠퍼스만 보여요.</p>
      </div>

      <div className="mt-auto pt-8">
        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={code.length !== CODE_LENGTH || confirm.isPending || mustResend}
        >
          확인
        </Button>
      </div>
    </form>
  )
}
