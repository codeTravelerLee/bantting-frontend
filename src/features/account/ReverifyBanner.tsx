import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useMe } from '@/features/auth/api'
import { ApiError } from '@/lib/api/problem'
import { useAccountActions } from './api'

/** 학기 재인증 (AU-20). 기한이 지나면 글쓰기·참여가 막히므로 홈 위에 띄움. */
export function ReverifyBanner() {
  const { data: me } = useMe()
  const { requestReverify, confirmReverify } = useAccountActions()
  const [code, setCode] = useState('')
  const showToast = useToast()
  if (!me?.reverifyRequired) return null
  const error = (confirmReverify.error ?? requestReverify.error) as unknown
  return (
    <div className="m-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
      <p className="font-semibold">새 학기예요. 학교 메일로 다시 인증해 주세요.</p>
      <p className="mt-1 text-xs text-stone-600">
        {me.email}로 인증번호를 보내요. 인증 전에는 글쓰기·참여가 잠겨요.
      </p>
      {!requestReverify.isSuccess ? (
        <Button className="mt-3" size="sm" onClick={() => requestReverify.mutate()}>
          인증번호 받기
        </Button>
      ) : (
        <div className="mt-3 flex gap-2">
          <input
            className="h-9 flex-1 rounded-lg border border-stone-300 px-2"
            inputMode="numeric"
            maxLength={6}
            aria-label="인증번호"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          <Button
            size="sm"
            disabled={code.length !== 6}
            onClick={() =>
              confirmReverify.mutate(code, { onSuccess: () => showToast('재인증했어요.') })
            }
          >
            확인
          </Button>
        </div>
      )}
      {error instanceof ApiError && <p className="mt-2 text-xs text-red-600">{error.message}</p>}
    </div>
  )
}
