import { useState } from 'react'
import { createPortal } from 'react-dom'
import { PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatWon } from '@/lib/format'
import type { PostDetail } from '../api'

const seenKey = (postId: string, memberId: string) => `bantting:paid-seen:${postId}:${memberId}`

function alreadySeen(key: string) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/**
 * 정산 완료 큰 화면. "보냈어요"(자기 신고)가 아니라 방장이 통장에서 확인한 순간(CONFIRMED)에만 뜸.
 * 글마다 한 번만 보여줌.
 */
export function PaymentConfirmedScreen({ detail }: { detail: PostDetail }) {
  const me = detail.me
  const eligible = me != null && me.role !== 'HOST' && me.paymentState === 'CONFIRMED'
  const key = me ? seenKey(detail.post.id, me.member.id) : ''
  const [dismissed, setDismissed] = useState(false)
  if (!eligible || dismissed || alreadySeen(key)) return null

  const close = () => {
    try {
      localStorage.setItem(key, '1')
    } catch {
      /* 저장이 안 돼도 이번엔 닫음 */
    }
    setDismissed(true)
  }

  // 정산 시트 같은 다른 레이어 위에 확실히 뜨도록 body에 직접 그림
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paid-title"
      className="fixed inset-0 z-[100] mx-auto flex max-w-md flex-col items-center justify-center bg-emerald-500 px-8 text-center text-white"
    >
      <div className="flex size-24 items-center justify-center rounded-full bg-white/20 motion-safe:animate-[pop_400ms_ease-out]">
        <PartyPopper className="size-12" />
      </div>
      <h2 id="paid-title" className="mt-6 text-3xl font-extrabold">
        송금이 완료됐어요!
      </h2>
      <p className="mt-3 text-5xl font-extrabold tracking-tight">{formatWon(me.owedAmount ?? 0)}</p>
      <p className="mt-4 text-[15px] leading-relaxed text-white/90">
        방장 {detail.post.author.nickname}님이 통장에서
        <br />
        입금을 확인했어요.
      </p>
      <p className="mt-2 text-sm text-white/75">{detail.post.title}</p>
      <Button
        size="lg"
        fullWidth
        className="mt-10 bg-white text-emerald-700 hover:bg-emerald-50"
        onClick={close}
      >
        확인
      </Button>
    </div>,
    document.body,
  )
}
