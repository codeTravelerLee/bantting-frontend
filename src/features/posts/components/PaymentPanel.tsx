import { useEffect, useState } from 'react'
import { Check, Clock3, Copy, ExternalLink, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import { cn } from '@/lib/cn'
import { formatDateTime, formatWon } from '@/lib/format'
import type { Participant, PostDetail } from '../api'
import { usePostActions } from '../api'

/**
 * 마감 후 정산 (TR-04 선입금 확정).
 *
 * 반띵은 돈을 받지 않고, 카카오페이·토스 개인 송금은 "실제로 보냈는지"를 우리에게 알려주지 않음.
 * 그래서 상태를 이렇게 나눔:
 *  - 송금 전 → (참여자) "보냈어요" = 자기 신고. 완료가 아님
 *  - 보냈다고 함 → (방장) 통장에서 보고 "받았어요" 또는 "못 받았어요"(송금 전으로 되돌림)
 *  - 입금 확인 = 진짜 완료. 이때만 큰 완료 화면을 띄움 (PaymentConfirmedScreen)
 * 방장은 전원 "받았어요" 전에는 완료(주문)를 못 함 → 거짓 "보냈어요"로 방장이 돈을 잃지 않음.
 */
export function PaymentPanel({ detail }: { detail: PostDetail }) {
  return detail.me!.role === 'HOST' ? (
    <HostPanel detail={detail} />
  ) : (
    <MemberPanel detail={detail} />
  )
}

const HOST_LABEL: Record<Participant['paymentState'], string> = {
  UNPAID: '송금 전',
  SENT: '보냈다고 함 · 통장 확인 필요',
  CONFIRMED: '입금 확인',
}

function HostPanel({ detail }: { detail: PostDetail }) {
  const actions = usePostActions(detail.post.id)
  const members = detail.participants.filter((p) => p.role !== 'HOST')
  const allConfirmed = members.every((p) => p.paymentState === 'CONFIRMED')
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
      <h2 className="font-bold">입금 확인</h2>
      <p className="mt-1 text-xs text-stone-500">
        "보냈다고 함"은 참여자의 표시일 뿐이에요. <strong>통장·송금 내역에서 직접 확인한 뒤</strong>{' '}
        눌러 주세요.
        {detail.paymentDueAt && ` 기한 ${formatDateTime(detail.paymentDueAt)}`}
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {members.map((p) => (
          <li
            key={p.member.id}
            className={cn(
              'rounded-xl bg-white p-3',
              p.paymentState === 'SENT' && 'ring-2 ring-amber-300',
            )}
          >
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{p.member.nickname}</p>
                <p className="text-xs text-stone-500">
                  {formatWon(p.owedAmount ?? 0)} · {HOST_LABEL[p.paymentState]}
                </p>
              </div>
              {p.paymentState === 'CONFIRMED' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    actions.confirm.mutate({ memberId: p.member.id, confirmed: false })
                  }
                >
                  확인 취소
                </Button>
              )}
            </div>
            {p.paymentState !== 'CONFIRMED' && (
              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  variant={p.paymentState === 'SENT' ? 'primary' : 'outline'}
                  onClick={() => actions.confirm.mutate({ memberId: p.member.id, confirmed: true })}
                >
                  받았어요
                </Button>
                {p.paymentState === 'SENT' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => actions.notReceived.mutate({ memberId: p.member.id })}
                  >
                    못 받았어요
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => actions.remove.mutate({ memberId: p.member.id })}
                  >
                    내보내기
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Button
        className="mt-3"
        fullWidth
        disabled={!allConfirmed || actions.complete.isPending}
        onClick={() => actions.complete.mutate()}
      >
        {allConfirmed ? '모두 받았어요 · 주문하고 완료' : '모든 입금을 확인하면 완료할 수 있어요'}
      </Button>
    </section>
  )
}

function MemberPanel({ detail }: { detail: PostDetail }) {
  const actions = usePostActions(detail.post.id)
  const showToast = useToast()
  const me = detail.me!
  const owed = me.owedAmount ?? 0
  const [asking, setAsking] = useState(false)
  const [openedPay, setOpenedPay] = useState(false)

  // 송금 앱에 다녀와서 화면으로 돌아오면 "보냈나요?"를 물음
  useEffect(() => {
    if (!openedPay) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setOpenedPay(false)
        setAsking(true)
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [openedPay])

  if (me.paymentState === 'CONFIRMED') {
    return (
      <section className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <ShieldCheck className="size-8 shrink-0 text-emerald-600" />
        <div>
          <h2 className="font-bold text-emerald-900">입금 확인 완료</h2>
          <p className="text-sm text-emerald-800">
            방장이 {formatWon(owed)}을 받았다고 확인했어요.
          </p>
        </div>
      </section>
    )
  }

  if (me.paymentState === 'SENT') {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
        <div className="flex items-center gap-3">
          <Clock3 className="size-8 shrink-0 text-amber-600" />
          <div>
            <h2 className="font-bold">방장이 통장을 확인하고 있어요</h2>
            <p className="text-sm text-stone-600">
              {formatWon(owed)} 보냈다고 알렸어요. 아직 완료가 아니에요 — 방장이 입금을 확인하면
              완료돼요.
            </p>
          </div>
        </div>
        <Button
          className="mt-3"
          size="sm"
          variant="ghost"
          fullWidth
          onClick={() => actions.markSent.mutate(false)}
        >
          잘못 눌렀어요 (송금 전으로)
        </Button>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
      <h2 className="font-bold">방장에게 송금해 주세요</h2>
      {detail.paymentDueAt && (
        <p className="mt-1 text-xs text-stone-500">기한 {formatDateTime(detail.paymentDueAt)}</p>
      )}
      <div className="mt-3 flex items-center justify-between rounded-xl bg-white p-3">
        <span className="text-2xl font-bold">{formatWon(owed)}</span>
        <button
          type="button"
          className="flex items-center gap-1 text-sm text-stone-500"
          onClick={() =>
            navigator.clipboard
              .writeText(String(owed))
              .then(() => showToast('금액을 복사했어요.'))
              .catch(() => showToast('복사하지 못했어요. 금액을 직접 입력해 주세요.'))
          }
        >
          <Copy className="size-4" />
          복사
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {detail.hostPaymentMethods.map((m) => (
          <a
            key={m.type}
            href={m.transferUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpenedPay(true)}
            className={cn(
              'flex h-12 items-center justify-center gap-2 rounded-xl font-semibold',
              m.type === 'KAKAOPAY' ? 'bg-[#FEE500] text-[#191919]' : 'bg-[#0064FF] text-white',
            )}
          >
            {m.type === 'KAKAOPAY' ? '카카오페이로 송금하기' : '토스로 송금하기'}
            <ExternalLink className="size-4" />
          </a>
        ))}
      </div>
      <Button className="mt-2" variant="outline" fullWidth onClick={() => setAsking(true)}>
        <Check className="size-4" />
        송금을 마쳤어요
      </Button>
      {asking && (
        <SentConfirmDialog
          amount={owed}
          pending={actions.markSent.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            actions.markSent.mutate(true, {
              onSuccess: () => {
                setAsking(false)
                showToast('방장에게 알렸어요. 방장이 확인하면 완료돼요.')
              },
            })
          }
        />
      )}
    </section>
  )
}

/** "정말 보냈나요?" — 실수·거짓 표시를 줄이려고 금액을 크게 다시 보여주고 한 번 더 물음 */
function SentConfirmDialog({
  amount,
  pending,
  onCancel,
  onConfirm,
}: {
  amount: number
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sent-confirm-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
        <h2 id="sent-confirm-title" className="text-xl font-bold">
          송금을 마쳤나요?
        </h2>
        <p className="mt-4 text-center text-4xl font-extrabold tracking-tight">
          {formatWon(amount)}
        </p>
        <ul className="mt-5 flex flex-col gap-2 rounded-2xl bg-stone-50 p-4 text-sm text-stone-700">
          <li>
            • 카카오페이·토스 앱에서 <strong>송금 완료 화면</strong>을 봤을 때만 눌러 주세요.
          </li>
          <li>• 누르면 방장에게 알림이 가고, 방장이 통장에서 확인해야 완료돼요.</li>
          <li>• 보내지 않고 누르면 방장이 "못 받았어요"로 되돌리고, 신고 대상이 될 수 있어요.</li>
        </ul>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="lg" fullWidth disabled={pending} onClick={onConfirm}>
            네, {formatWon(amount)} 보냈어요
          </Button>
          <Button size="lg" variant="ghost" fullWidth onClick={onCancel}>
            아직 안 보냈어요
          </Button>
        </div>
      </div>
    </div>
  )
}
