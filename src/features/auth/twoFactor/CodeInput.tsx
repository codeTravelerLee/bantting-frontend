import { useState } from 'react'
import { Button } from '@/components/ui/Button'

/**
 * 2단계 인증 코드 입력. 기본은 인증 앱 6자리(휴대폰 키패드·자동 채우기), "복구 코드 쓰기"로 바꾸면 ABCDE-FGHJK.
 * 6자리가 다 차면 바로 보냄.
 */
export function CodeInput({
  onSubmit,
  pending,
  error,
  allowRecovery = true,
  submitLabel = '확인',
}: {
  onSubmit: (code: string) => void
  pending?: boolean
  error?: string
  allowRecovery?: boolean
  submitLabel?: string
}) {
  const [recovery, setRecovery] = useState(false)
  const [value, setValue] = useState('')
  const ready = recovery ? value.replace(/[^a-z0-9]/gi, '').length === 10 : value.length === 6

  const submit = (code: string) => {
    if (!pending) onSubmit(code)
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) submit(value)
      }}
    >
      {recovery ? (
        <input
          key="recovery"
          className="h-14 rounded-2xl border border-stone-300 px-4 text-center font-mono text-xl tracking-widest uppercase outline-none focus:border-brand-500"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={11}
          placeholder="ABCDE-FGHJK"
          aria-label="복구 코드"
          aria-invalid={error ? true : undefined}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      ) : (
        <input
          key="otp"
          className="h-14 rounded-2xl border border-stone-300 px-4 text-center font-mono text-3xl tracking-[0.4em] outline-none focus:border-brand-500"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          aria-label="인증 앱 6자리 코드"
          aria-invalid={error ? true : undefined}
          autoFocus
          value={value}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, '').slice(0, 6)
            setValue(next)
            if (next.length === 6) submit(next)
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={!ready || pending}>
        {submitLabel}
      </Button>
      {allowRecovery && (
        <button
          type="button"
          className="text-sm text-stone-500 underline underline-offset-2"
          onClick={() => {
            setRecovery(!recovery)
            setValue('')
          }}
        >
          {recovery ? '인증 앱 코드 입력하기' : '휴대폰을 잃어버렸어요 · 복구 코드 쓰기'}
        </button>
      )}
    </form>
  )
}
