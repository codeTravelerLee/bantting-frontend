import { useState } from 'react'
import {
  ChevronRight,
  Clock,
  Flag,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Users,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useMe } from '@/features/auth/api'
import { KakaoMap } from '@/features/map/KakaoMap'
import { ReportSheet } from '@/features/moderation'
import { usePost, usePostActions, type PostDetail } from '@/features/posts/api'
import { useChatRooms } from '@/features/chat/api'
import { JoinSheet } from '@/features/posts/components/JoinSheet'
import { PaymentConfirmedScreen } from '@/features/posts/components/PaymentConfirmedScreen'
import { PaymentPanel } from '@/features/posts/components/PaymentPanel'
import { CategoryBadge, StatusBadge } from '@/features/posts/components/PostBadges'
import { ReviewSection } from '@/features/posts/components/ReviewSection'
import { ImageGallery } from '@/features/posts/images/ImageGallery'
import { CATEGORY_META } from '@/features/posts/constants'
import { collectsPayment, headlineOf, progressOf, toCategoryId } from '@/features/posts/model'
import { ApiError } from '@/lib/api/problem'
import { formatDateTime, formatRemaining, formatWon, formatRating } from '@/lib/format'

export function PostDetailPage() {
  const { postId = '' } = useParams()
  const post = usePost(postId)
  const { data: me } = useMe()

  if (post.isPending) return <p className="p-10 text-center text-sm text-stone-400">불러오는 중…</p>
  if (post.isError || !me) {
    return (
      <div>
        <PageHeader title="" backTo="/" />
        <p className="p-10 text-center text-sm text-stone-500">
          {post.error instanceof ApiError ? post.error.message : '글을 불러오지 못했어요.'}
        </p>
      </div>
    )
  }
  return <Detail detail={post.data} />
}

function Detail({ detail }: { detail: PostDetail }) {
  const p = detail.post
  const meta = CATEGORY_META[toCategoryId(p.category)]
  const progress = progressOf(p)
  const actions = usePostActions(p.id)
  const navigate = useNavigate()
  const showToast = useToast()
  const [joining, setJoining] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reporting, setReporting] = useState(false)
  const host = detail.me?.role === 'HOST'
  const participating = detail.me != null
  const run = (m: { mutate: (v: undefined, o: object) => void }, message: string) =>
    m.mutate(undefined, {
      onSuccess: () => showToast(message),
      onError: (e: unknown) => showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.'),
    })

  return (
    <div className="pb-28">
      <PageHeader
        title=""
        backTo="/"
        right={
          <button
            type="button"
            aria-label="더보기"
            onClick={() => setMenu(true)}
            className="flex size-10 items-center justify-center"
          >
            <MoreHorizontal className="size-5" />
          </button>
        }
      />
      <div className="flex flex-col gap-5 px-5">
        {detail.hidden && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
            신고가 접수돼 검토 중인 글이에요. 참여자에게만 보여요.
          </p>
        )}
        <div>
          <div className="flex items-center gap-1.5">
            <CategoryBadge category={p.category} />
            <StatusBadge post={p} />
          </div>
          <h1 className="mt-2 text-[22px] leading-snug font-bold">{p.title}</h1>
          <p className="mt-1 text-stone-600">{headlineOf(p)}</p>
          <ProgressBar
            className="mt-3"
            ratio={progress.ratio}
            barClassName={meta.tone.bar}
            label={progress.label}
          />
        </div>

        {/* 마감 후엔 정산이 이 글에서 가장 중요한 일이라 맨 위에 둠 */}
        {participating && p.status === 'CLOSED' && collectsPayment(p) && (
          <PaymentPanel detail={detail} />
        )}
        {participating && <ChatEntry postId={p.id} count={detail.participants.length} />}

        <ImageGallery images={detail.images} />

        <ul className="flex flex-col gap-2 text-sm">
          <li className="flex items-center gap-2">
            <Clock className="size-4 text-stone-400" />
            모집 마감 {formatDateTime(p.deadlineAt)}{' '}
            {p.status === 'OPEN' && (
              <span className="text-brand-600">({formatRemaining(p.deadlineAt)})</span>
            )}
          </li>
          {p.details.mealAt && (
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-stone-400" />
              식사 {formatDateTime(p.details.mealAt)}
            </li>
          )}
          <li className="flex items-center gap-2">
            <MapPin className="size-4 text-stone-400" />
            {p.place.name}
          </li>
          <li className="flex items-center gap-2">
            <Users className="size-4 text-stone-400" />
            {p.participantCount}
            {p.capacity ? `/${p.capacity}` : ''}명 참여
          </li>
        </ul>
        <KakaoMap
          center={{ lat: p.place.lat, lng: p.place.lng }}
          level={3}
          markers={[{ id: p.id, lat: p.place.lat, lng: p.place.lng, title: p.place.name }]}
          className="h-44 w-full overflow-hidden rounded-2xl"
        />
        {detail.body && (
          <p className="text-[15px] whitespace-pre-wrap text-stone-700">{detail.body}</p>
        )}

        <Link
          to={`/members/${p.author.id}`}
          className="flex items-center gap-3 rounded-2xl bg-stone-50 p-3"
        >
          <Avatar name={p.author.nickname} />
          <div className="flex-1">
            <p className="text-sm font-semibold">방장 {p.author.nickname}</p>
            <p className="text-xs text-stone-500">
              완료 {detail.hostStats.completedCount}회 · 후기 {detail.hostStats.reviewCount}
              {detail.hostStats.ratingAverage != null &&
                ` · ★ ${formatRating(detail.hostStats.ratingAverage)}`}
            </p>
          </div>
        </Link>

        {detail.latestRevision && detail.me?.reconfirmPending && (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <h2 className="font-bold">방장이 조건을 바꿨어요</h2>
            <ul className="mt-2 text-sm">
              {detail.latestRevision.changes.map((c) => (
                <li key={c.field}>
                  {c.field}: {c.before} → <strong>{c.after}</strong>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-stone-500">
              {formatDateTime(detail.latestRevision.respondUntil)}까지 답하지 않으면 자동으로
              빠져요.
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => run(actions.reconfirm, '계속 참여해요.')}>
                계속 참여
              </Button>
              <Button size="sm" variant="outline" onClick={() => run(actions.leave, '나왔어요.')}>
                나가기
              </Button>
            </div>
          </section>
        )}

        {participating && p.status === 'DONE' && <ReviewSection postId={p.id} />}

        <section>
          <h2 className="mb-2 font-bold">참여자 {detail.participants.length}명</h2>
          <ul className="flex flex-col gap-1.5">
            {detail.participants.map((pt) => (
              <li key={pt.member.id} className="flex items-center gap-2 text-sm">
                <Avatar name={pt.member.nickname} size="sm" />
                <span className="flex-1">
                  {pt.member.nickname}
                  {pt.role === 'HOST' && <span className="ml-1 text-xs text-brand-600">방장</span>}
                </span>
                <span className="text-xs text-stone-500">
                  {pt.amount != null && formatWon(pt.amount)}
                  {pt.quantity != null && `${pt.quantity}개${pt.option ? ` · ${pt.option}` : ''}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-stone-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {p.status === 'OPEN' && !participating && (
          <Button size="lg" fullWidth onClick={() => setJoining(true)}>
            참여하기
          </Button>
        )}
        {p.status === 'OPEN' && participating && !host && (
          <Button
            size="lg"
            variant="outline"
            fullWidth
            onClick={() => run(actions.leave, '나왔어요.')}
          >
            참여 취소
          </Button>
        )}
        {p.status === 'OPEN' && host && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/posts/${p.id}/edit`)}>
              <Pencil className="size-4" />
              수정
            </Button>
            <Button
              className="flex-1"
              onClick={() => run(actions.close, '마감했어요. 참여자에게 송금 요청을 보냈어요.')}
            >
              지금 마감하기
            </Button>
          </div>
        )}
        {p.status === 'CLOSED' && host && !collectsPayment(p) && (
          <Button size="lg" fullWidth onClick={() => run(actions.complete, '반띵 완료!')}>
            만났어요 · 완료
          </Button>
        )}
        {(p.status === 'DONE' || p.status === 'CANCELLED' || (p.status === 'CLOSED' && !host)) && (
          <p className="text-center text-sm text-stone-500">
            {p.status === 'CANCELLED'
              ? '취소된 반띵이에요.'
              : p.status === 'DONE'
                ? '완료된 반띵이에요.'
                : '방장이 입금을 확인하고 있어요.'}
          </p>
        )}
      </div>

      <PaymentConfirmedScreen detail={detail} />
      {joining && (
        <JoinSheet
          post={p}
          pending={actions.join.isPending}
          error={actions.join.error}
          onClose={() => setJoining(false)}
          onSubmit={(entry) =>
            actions.join.mutate(entry, {
              onSuccess: () => {
                setJoining(false)
                showToast('참여했어요! 채팅방에서 인사해 보세요.')
                navigate(`/chats/${p.id}`)
              },
            })
          }
        />
      )}
      {menu && (
        <BottomSheet open title="더보기" onClose={() => setMenu(false)}>
          <div className="flex flex-col gap-2">
            {host && (p.status === 'OPEN' || p.status === 'CLOSED') && (
              <Button
                variant="danger"
                fullWidth
                onClick={() => {
                  setMenu(false)
                  run(actions.cancel, '반띵을 취소했어요.')
                }}
              >
                반띵 취소하기
              </Button>
            )}
            {!host && (
              <Button
                variant="outline"
                fullWidth
                onClick={() => {
                  setMenu(false)
                  setReporting(true)
                }}
              >
                <Flag className="size-4" />이 글 신고하기
              </Button>
            )}
          </div>
        </BottomSheet>
      )}
      {reporting && (
        <ReportSheet targetType="POST" targetId={p.id} onClose={() => setReporting(false)} />
      )}
    </div>
  )
}

/** 참여자에게만: 채팅방 바로가기 (안 읽은 수 포함) */
function ChatEntry({ postId, count }: { postId: string; count: number }) {
  const rooms = useChatRooms()
  const unread = rooms.data?.find((r) => r.post.id === postId)?.unreadCount ?? 0
  return (
    <Link
      to={`/chats/${postId}`}
      className="flex items-center gap-3 rounded-2xl border border-stone-200 p-3.5 transition-colors hover:bg-stone-50"
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50">
        <MessageCircle className="size-5 text-brand-600" />
      </span>
      <span className="flex-1">
        <span className="block font-semibold">채팅방</span>
        <span className="block text-xs text-stone-500">{count}명이 함께 있어요</span>
      </span>
      {unread > 0 && (
        <span className="min-w-5 rounded-full bg-brand-500 px-1.5 text-center text-xs leading-5 font-bold text-white">
          {unread}
        </span>
      )}
      <ChevronRight className="size-5 text-stone-400" />
    </Link>
  )
}
