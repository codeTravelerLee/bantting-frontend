import { useState, type FormEvent } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { TextField } from '@/components/ui/Field'
import { ApiError } from '@/lib/api/problem'
import { formatWon } from '@/lib/format'
import type { JoinRequest, PostSummary } from '../api'

interface Props {
  post: PostSummary
  pending: boolean
  error: unknown
  onClose: () => void
  onSubmit: (entry: JoinRequest) => void
}

/** 참여할 때 내 몫 입력: 배달은 담을 금액, 공구는 수량·옵션, 구독·한끼는 확인만 */
export function JoinSheet({ post, pending, error, onClose, onSubmit }: Props) {
  const [amount, setAmount] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [option, setOption] = useState<string>()
  const d = post.details
  const options = d.options ?? []

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (post.category === 'DELIVERY') onSubmit({ amount: Number(amount) })
    else if (post.category === 'GROUPBUY') onSubmit({ quantity, option: option ?? null })
    else onSubmit({})
  }
  const invalid =
    (post.category === 'DELIVERY' && Number(amount) < 1000) ||
    (post.category === 'GROUPBUY' && options.length > 0 && !option)

  return (
    <BottomSheet open title="반띵 참여하기" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {post.category === 'DELIVERY' && (
          <TextField
            label="내가 담을 메뉴 금액"
            inputMode="numeric"
            suffix="원"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            hint={`배달비 ${formatWon(d.deliveryFee ?? 0)}는 마감 때 인원수로 나눠요.`}
            autoFocus
          />
        )}
        {post.category === 'GROUPBUY' && (
          <>
            <TextField
              label="수량"
              type="number"
              min={1}
              max={100}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              hint={`개당 ${formatWon(d.unitPrice ?? 0)} → ${formatWon((d.unitPrice ?? 0) * quantity)}`}
            />
            {options.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-stone-700">옵션</legend>
                <div className="flex flex-wrap gap-2">
                  {options.map((o) => (
                    <Chip key={o} selected={option === o} onClick={() => setOption(o)}>
                      {o}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
        {post.category === 'SUBSCRIPTION' && (
          <p className="text-sm text-stone-600">
            마감되면 1인 {formatWon(d.sharePerPerson ?? 0)}/월을 방장에게 보내요.
          </p>
        )}
        {post.category === 'MEAL' && (
          <p className="text-sm text-stone-600">식사비는 각자 계산해요.</p>
        )}
        <p className="rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
          반띵은 돈을 받지 않아요. 마감 후 방장의 송금 링크로 직접 보내고, 방장이 확인해야 주문이
          진행돼요.
        </p>
        {error instanceof ApiError && <p className="text-sm text-red-500">{error.message}</p>}
        <Button type="submit" fullWidth disabled={invalid || pending}>
          참여하기
        </Button>
      </form>
    </BottomSheet>
  )
}
