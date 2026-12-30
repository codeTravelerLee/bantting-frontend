import { useState } from 'react'
import { Star } from 'lucide-react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useBlock, useMemberReviews, useProfile } from '@/features/account/api'
import { useMe } from '@/features/auth/api'
import { ReportSheet } from '@/features/moderation'
import { formatRelative, formatRating } from '@/lib/format'

/** 다른 사람의 신뢰 지표와 받은 후기 */
export function MemberProfilePage() {
  const { memberId = '' } = useParams()
  const profile = useProfile(memberId)
  const reviews = useMemberReviews(memberId)
  const { data: me } = useMe()
  const block = useBlock()
  const showToast = useToast()
  const [reporting, setReporting] = useState(false)
  const p = profile.data
  if (!p) return <PageHeader title="" />
  const isMe = me?.id === p.id

  return (
    <div className="pb-10">
      <PageHeader title="" />
      <div className="flex flex-col items-center gap-2 px-5">
        <Avatar name={p.nickname} size="lg" />
        <p className="text-lg font-bold">{p.nickname}</p>
        <p className="text-sm text-stone-500">{p.campusShortName}</p>
        <div className="mt-2 grid w-full grid-cols-3 rounded-2xl bg-stone-50 p-3 text-center text-sm">
          <div>
            <p className="font-bold">{p.completedCount}</p>
            <p className="text-xs text-stone-500">완료</p>
          </div>
          <div>
            <p className="font-bold">{p.hostedCount}</p>
            <p className="text-xs text-stone-500">방장</p>
          </div>
          <div>
            <p className="font-bold">{formatRating(p.ratingAverage)}</p>
            <p className="text-xs text-stone-500">후기 {p.reviewCount}</p>
          </div>
        </div>
        {!isMe && (
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                block.mutate(
                  { memberId: p.id, block: !p.blockedByMe },
                  {
                    onSuccess: () => {
                      showToast(
                        p.blockedByMe ? '차단을 풀었어요.' : '차단했어요. 서로의 글이 안 보여요.',
                      )
                      void profile.refetch()
                    },
                  },
                )
              }
            >
              {p.blockedByMe ? '차단 해제' : '차단'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setReporting(true)}>
              신고
            </Button>
          </div>
        )}
      </div>
      <section className="mt-6 px-5">
        <h2 className="mb-2 font-bold">받은 후기</h2>
        <ul className="flex flex-col gap-3">
          {reviews.data?.items.map((r) => (
            <li key={r.id} className="rounded-xl border border-stone-100 p-3">
              <div className="flex items-center gap-1 text-sm">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                {r.rating} · {r.reviewer.nickname}
                <span className="ml-auto text-xs text-stone-400">
                  {formatRelative(r.createdAt)}
                </span>
              </div>
              {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
              {r.reply && (
                <p className="mt-1 rounded-lg bg-stone-50 p-2 text-xs text-stone-600">
                  답글: {r.reply}
                </p>
              )}
            </li>
          ))}
          {reviews.data?.items.length === 0 && (
            <p className="text-sm text-stone-400">아직 후기가 없어요.</p>
          )}
        </ul>
      </section>
      {reporting && (
        <ReportSheet targetType="MEMBER" targetId={p.id} onClose={() => setReporting(false)} />
      )}
    </div>
  )
}
