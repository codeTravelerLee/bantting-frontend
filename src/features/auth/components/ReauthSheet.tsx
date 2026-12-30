import { useState, type FormEvent } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { ApiError } from '@/lib/api/problem'
import { useReauthenticate } from '../api'

interface Props {
  onClose: () => void
  onDone: () => void
}

/** 민감한 작업 전에 비밀번호를 한 번 더 받음. 성공하면 서버가 10분 동안 기억함. */
export function ReauthSheet({ onClose, onDone }: Props) {
  const [password, setPassword] = useState('')
  const reauth = useReauthenticate()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    reauth.mutate(password, { onSuccess: onDone })
  }

  return (
    <BottomSheet open title="본인 확인" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-stone-600">보안을 위해 비밀번호를 한 번 더 입력해 주세요.</p>
        <TextField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            reauth.reset()
          }}
          error={reauth.error instanceof ApiError ? reauth.error.message : undefined}
          autoFocus
        />
        <Button type="submit" fullWidth disabled={!password || reauth.isPending}>
          확인
        </Button>
      </form>
    </BottomSheet>
  )
}
