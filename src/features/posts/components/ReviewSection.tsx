import { useState } from 'react'
import { Star } from 'lucide-react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { TextAreaField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import type { components } from '@/lib/api/schema'
import { ApiError } from '@/lib/api/problem'
import { usePostActions, useReviewTargets } from '../api'

type Tag = NonNullable<components['schemas']['ReviewRequest']['tags']>[number]
const TAGS: Record<Tag, string> = {
  FAST_PAYMENT: '송금이 빨라요',
  ON_TIME: '시간 약속을 지켜요',
  KIND: '친절해요',
  CLEAR_NOTICE: '안내가 명확해요',
  FAIR_SPLIT: '공정하게 나눠요',
}

/** 완료된 반띵: 함께한 사람에게 후기 (14일 안, 한 번) */
export function ReviewSection({ postId }: { postId: string }) {
  const targets = useReviewTargets(postId, true)
  const [target, setTarget] = useState<components['schemas']['ReviewTarget']>()
  if (!targets.data?.length) return null
  return (
    <section className="rounded-2xl border border-stone-200 p-4">
      <h2 className="font-bold">함께한 사람에게 후기 남기기</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {targets.data.map((t) => (
          <li key={t.member.id} className="flex items-center justify-between">
            <span className="text-sm">{t.member.nickname}</span>
            {t.written ? (
              <span className="text-xs text-stone-400">작성함</span>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setTarget(t)}>
                후기 쓰기
              </Button>
            )}
          </li>
        ))}
      </ul>
      {target && (
        <ReviewSheet postId={postId} target={target} onClose={() => setTarget(undefined)} />
      )}
    </section>
  )
}

function ReviewSheet({
  postId,
  target,
  onClose,
}: {
  postId: string
  target: components['schemas']['ReviewTarget']
  onClose: () => void
}) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [tags, setTags] = useState<Tag[]>([])
  const { review } = usePostActions(postId)
  const showToast = useToast()
  return (
    <BottomSheet open title={`${target.member.nickname}님 후기`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-center gap-1" role="radiogroup" aria-label="별점">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n}점`}
              onClick={() => setRating(n)}
            >
              <Star
                className={
                  n <= rating ? 'size-8 fill-amber-400 text-amber-400' : 'size-8 text-stone-300'
                }
              />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TAGS) as Tag[]).map((t) => (
            <Chip
              key={t}
              selected={tags.includes(t)}
              onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}
            >
              {TAGS[t]}
            </Chip>
          ))}
        </div>
        <TextAreaField
          label="한마디 (선택)"
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        {review.error instanceof ApiError && (
          <p className="text-sm text-red-500">{review.error.message}</p>
        )}
        <Button
          fullWidth
          disabled={review.isPending}
          onClick={() =>
            review.mutate(
              { revieweeId: target.member.id, rating, comment: comment.trim() || null, tags },
              {
                onSuccess: () => {
                  showToast('후기를 남겼어요.')
                  onClose()
                },
              },
            )
          }
        >
          남기기
        </Button>
      </div>
    </BottomSheet>
  )
}
