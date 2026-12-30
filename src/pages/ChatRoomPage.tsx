import { useState } from 'react'
import { ChevronRight, ReceiptText } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { useMe } from '@/features/auth/api'
import { ChatRoom } from '@/features/chat/ChatRoom'
import { usePost, type PostDetail } from '@/features/posts/api'
import { PaymentConfirmedScreen } from '@/features/posts/components/PaymentConfirmedScreen'
import { PaymentPanel } from '@/features/posts/components/PaymentPanel'
import { CategoryBadge, StatusBadge } from '@/features/posts/components/PostBadges'
import { collectsPayment, headlineOf } from '@/features/posts/model'
import { formatWon } from '@/lib/format'

/** 채팅방 전체 화면. 위에는 글 요약과 (마감 후) 정산 바로가기, 아래는 대화. */
export function ChatRoomPage() {
  const { postId = '' } = useParams()
  const { data: me } = useMe()
  const post = usePost(postId)
  const [settling, setSettling] = useState(false)
  const detail = post.data

  if (post.isPending || !me) return null
  if (!detail?.me) {
    return (
      <div>
        <PageHeader title="채팅" backTo="/chats" />
        <p className="p-10 text-center text-sm text-stone-500">
          참여한 사람만 볼 수 있는 채팅방이에요.
        </p>
      </div>
    )
  }
  const p = detail.post
  const settlement = p.status === 'CLOSED' && collectsPayment(p)

  return (
    <div className="flex h-dvh flex-col">
      <PageHeader title={p.title} backTo="/chats" />
      <Link
        to={`/posts/${p.id}`}
        className="flex items-center gap-2 border-b border-stone-100 px-4 py-2.5 text-sm"
      >
        <CategoryBadge category={p.category} />
        <StatusBadge post={p} />
        <span className="min-w-0 flex-1 truncate text-stone-600">{headlineOf(p)}</span>
        <span className="flex shrink-0 items-center text-xs text-stone-400">
          글 보기
          <ChevronRight className="size-4" />
        </span>
      </Link>
      {settlement && <SettlementBar detail={detail} onOpen={() => setSettling(true)} />}
      <ChatRoom postId={p.id} myId={me.id} />
      <PaymentConfirmedScreen detail={detail} />
      {settling && (
        <BottomSheet open title="정산" onClose={() => setSettling(false)}>
          <PaymentPanel detail={detail} />
        </BottomSheet>
      )}
    </div>
  )
}

/** 마감 후 채팅방 상단 띠: 지금 내가 할 일(송금 / 입금 확인)을 한 줄로 */
function SettlementBar({ detail, onOpen }: { detail: PostDetail; onOpen: () => void }) {
  const me = detail.me!
  const members = detail.participants.filter((x) => x.role !== 'HOST')
  const waiting = members.filter((x) => x.paymentState !== 'CONFIRMED').length
  const text =
    me.role === 'HOST'
      ? waiting
        ? `입금 확인 ${members.length - waiting}/${members.length}${
            members.some((x) => x.paymentState === 'SENT') ? ' · 통장 확인할 사람 있어요' : ''
          }`
        : '모두 입금했어요 · 완료할 수 있어요'
      : me.paymentState === 'UNPAID'
        ? `송금할 금액 ${formatWon(me.owedAmount ?? 0)}`
        : me.paymentState === 'SENT'
          ? '보냈다고 알렸어요 · 방장이 통장 확인 중'
          : '입금 확인 완료'
  const urgent = me.role === 'HOST' ? waiting === 0 : me.paymentState === 'UNPAID'
  return (
    <button
      type="button"
      onClick={onOpen}
      className={
        urgent
          ? 'flex items-center gap-2 bg-brand-500 px-4 py-3 text-left text-sm font-semibold text-white'
          : 'flex items-center gap-2 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-900'
      }
    >
      <ReceiptText className="size-5 shrink-0" />
      <span className="flex-1">{text}</span>
      <span className="flex items-center text-xs opacity-80">
        정산 열기
        <ChevronRight className="size-4" />
      </span>
    </button>
  )
}
