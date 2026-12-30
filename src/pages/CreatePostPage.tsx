import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useMe } from '@/features/auth/api'
import { PlacePicker, type PlaceValue } from '@/features/map/PlacePicker'
import {
  useCreatePost,
  usePost,
  usePostActions,
  type Category,
  type PostDetail,
} from '@/features/posts/api'
import { CATEGORY_META, CATEGORY_ORDER } from '@/features/posts/constants'
import { fromExisting, type PickedImage } from '@/features/posts/images/api'
import { ImagePicker } from '@/features/posts/images/ImagePicker'
import { toCategory } from '@/features/posts/model'
import { useCampuses } from '@/features/schools/api'
import { ApiError } from '@/lib/api/problem'
import { formatWon } from '@/lib/format'

/** 입금 기한 선택지 (TR-04): 배달 10분~3시간, 그 외 1시간~7일 */
const DUE_OPTIONS: Record<'short' | 'long', { label: string; minutes: number }[]> = {
  short: [10, 20, 30, 60, 120, 180].map((m) => ({
    label: m < 60 ? `${m}분` : `${m / 60}시간`,
    minutes: m,
  })),
  long: [60, 180, 720, 1440, 4320, 10080].map((m) => ({
    label: m < 1440 ? `${m / 60}시간` : `${m / 1440}일`,
    minutes: m,
  })),
}

const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
const fromLocalInput = (value: string) => new Date(value).toISOString()
const inHours = (h: number) => toLocalInput(new Date(Date.now() + h * 3_600_000).toISOString())

export function CreatePostPage() {
  const { postId } = useParams()
  const existing = usePost(postId ?? '')
  if (postId && existing.isPending) return null
  return <PostForm existing={postId ? existing.data : undefined} />
}

function PostForm({ existing }: { existing?: PostDetail }) {
  const { data: me } = useMe()
  const campuses = useCampuses(me?.school.schoolCode ?? '')
  const campus = campuses.data?.find((c) => c.code === me?.school.campusCode)
  const create = useCreatePost()
  const update = usePostActions(existing?.post.id ?? '').update
  const navigate = useNavigate()
  const showToast = useToast()
  const e = existing?.post
  const d = e?.details

  const [category, setCategory] = useState<Category>(e?.category ?? 'DELIVERY')
  const [title, setTitle] = useState(e?.title ?? '')
  const [body, setBody] = useState(existing?.body ?? '')
  const [place, setPlace] = useState<PlaceValue | undefined>(
    e
      ? {
          name: e.place.name,
          lat: e.place.lat,
          lng: e.place.lng,
          source: e.place.source,
          kakaoPlaceId: e.place.kakaoPlaceId,
          meetingPlaceId: null,
        }
      : undefined,
  )
  const [images, setImages] = useState<PickedImage[]>(() => fromExisting(existing?.images ?? []))
  const [deadline, setDeadline] = useState(e ? toLocalInput(e.deadlineAt) : inHours(1))
  const [due, setDue] = useState<number>(30)
  const [f, setF] = useState<Record<string, string>>({
    storeName: d?.storeName ?? '',
    minOrderAmount: String(d?.minOrderAmount ?? ''),
    deliveryFee: String(d?.deliveryFee ?? ''),
    serviceName: d?.serviceName ?? '',
    planName: d?.planName ?? '',
    monthlyPrice: String(d?.monthlyPrice ?? ''),
    slots: String(d?.slots ?? 4),
    kind: d?.kind ?? 'BULK',
    productName: d?.productName ?? '',
    productUrl: d?.productUrl ?? '',
    unitPrice: String(d?.unitPrice ?? ''),
    targetQuantity: String(d?.targetQuantity ?? ''),
    options: (d?.options ?? []).join(', '),
    menu: d?.menu ?? '',
    mealAt: d?.mealAt ? toLocalInput(d.mealAt) : inHours(3),
    maxPeople: String(d?.maxPeople ?? 4),
    hostAmount: '',
    hostQuantity: '1',
    hostOption: '',
  })
  const set = (k: string) => (ev: { target: { value: string } }) =>
    setF({ ...f, [k]: ev.target.value })
  const n = (k: string) => (f[k] ? Number(f[k]) : null)
  const short = category === 'DELIVERY'
  const mutation = existing ? update : create

  const details = {
    DELIVERY: {
      storeName: f.storeName,
      minOrderAmount: n('minOrderAmount')!,
      deliveryFee: n('deliveryFee')!,
    },
    SUBSCRIPTION: {
      serviceName: f.serviceName,
      planName: f.planName,
      monthlyPrice: n('monthlyPrice')!,
      slots: n('slots')!,
    },
    GROUPBUY: {
      kind: f.kind as 'BULK' | 'APPAREL',
      productName: f.productName,
      productUrl: f.productUrl || undefined,
      unitPrice: n('unitPrice')!,
      targetQuantity: n('targetQuantity')!,
      options: f.options
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    },
    MEAL: { menu: f.menu, mealAt: fromLocalInput(f.mealAt), maxPeople: n('maxPeople')! },
  }[category]

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (!place) return showToast('만날 장소를 골라 주세요.')
    if (images.some((i) => i.uploading))
      return showToast('사진을 올리는 중이에요. 잠시만 기다려 주세요.')
    const common = {
      title: title.trim(),
      body: body.trim(),
      place,
      deadlineAt: fromLocalInput(deadline),
      paymentDueMinutes: category === 'MEAL' ? null : due,
      details,
      imageKeys: images.map((i) => i.key!),
    }
    if (existing) {
      update.mutate(common, {
        onSuccess: () => {
          showToast('수정했어요.')
          navigate(`/posts/${existing.post.id}`, { replace: true })
        },
      })
      return
    }
    const hostEntry =
      category === 'DELIVERY'
        ? { amount: n('hostAmount') }
        : category === 'GROUPBUY'
          ? { quantity: n('hostQuantity'), option: f.hostOption || null }
          : {}
    create.mutate(
      { ...common, category, hostEntry },
      {
        onSuccess: (res) => navigate(`/posts/${res.id}`, { replace: true }),
      },
    )
  }

  return (
    <div className="pb-10">
      <PageHeader title={existing ? '반띵 수정' : '반띵 열기'} />
      <form onSubmit={submit} className="flex flex-col gap-5 px-5">
        {!existing && (
          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_ORDER.map((id) => {
              const meta = CATEGORY_META[id]
              const Icon = meta.icon
              return (
                <Chip
                  key={id}
                  selected={category === toCategory(id)}
                  onClick={() => setCategory(toCategory(id))}
                >
                  <Icon className="size-4" />
                  {meta.name}
                </Chip>
              )
            })}
          </div>
        )}
        <TextField
          label="제목"
          maxLength={40}
          required
          value={title}
          onChange={(ev) => setTitle(ev.target.value)}
          placeholder="예: 율전 BBQ 같이 시켜요"
        />

        {category === 'DELIVERY' && (
          <>
            <TextField label="가게 이름" required value={f.storeName} onChange={set('storeName')} />
            <TextField
              label="최소주문금액"
              inputMode="numeric"
              suffix="원"
              required
              value={f.minOrderAmount}
              onChange={set('minOrderAmount')}
            />
            <TextField
              label="배달비"
              inputMode="numeric"
              suffix="원"
              required
              value={f.deliveryFee}
              onChange={set('deliveryFee')}
              hint="마감 때 참여 인원으로 나눠요."
            />
            {!existing && (
              <TextField
                label="내가 담을 금액"
                inputMode="numeric"
                suffix="원"
                required
                value={f.hostAmount}
                onChange={set('hostAmount')}
              />
            )}
          </>
        )}
        {category === 'SUBSCRIPTION' && (
          <>
            <TextField
              label="서비스"
              required
              value={f.serviceName}
              onChange={set('serviceName')}
              placeholder="예: 유튜브 프리미엄"
            />
            <TextField
              label="요금제"
              required
              value={f.planName}
              onChange={set('planName')}
              placeholder="공식 가족·팀 요금제만"
              hint="계정 공유·판매는 약관 위반이에요."
            />
            <TextField
              label="월 요금"
              inputMode="numeric"
              suffix="원"
              required
              value={f.monthlyPrice}
              onChange={set('monthlyPrice')}
            />
            <TextField
              label="총 인원 (나 포함)"
              type="number"
              min={2}
              max={10}
              required
              value={f.slots}
              onChange={set('slots')}
              hint={
                n('monthlyPrice') && n('slots')
                  ? `1인 ${formatWon(Math.ceil(n('monthlyPrice')! / n('slots')!))}/월`
                  : undefined
              }
            />
          </>
        )}
        {category === 'GROUPBUY' && (
          <>
            <div className="flex gap-2">
              <Chip selected={f.kind === 'BULK'} onClick={() => setF({ ...f, kind: 'BULK' })}>
                대량구매
              </Chip>
              <Chip selected={f.kind === 'APPAREL'} onClick={() => setF({ ...f, kind: 'APPAREL' })}>
                단체복
              </Chip>
            </div>
            <TextField
              label="상품 이름"
              required
              value={f.productName}
              onChange={set('productName')}
            />
            <TextField
              label="상품 링크 (선택)"
              type="url"
              value={f.productUrl}
              onChange={set('productUrl')}
            />
            <TextField
              label="개당 가격"
              inputMode="numeric"
              suffix="원"
              required
              value={f.unitPrice}
              onChange={set('unitPrice')}
            />
            <TextField
              label="목표 수량"
              type="number"
              min={1}
              required
              value={f.targetQuantity}
              onChange={set('targetQuantity')}
            />
            {!existing && (
              <TextField
                label="옵션 (쉼표로 구분, 선택)"
                value={f.options}
                onChange={set('options')}
                placeholder="S, M, L, XL"
              />
            )}
            {!existing && (
              <TextField
                label="내 수량"
                type="number"
                min={1}
                value={f.hostQuantity}
                onChange={set('hostQuantity')}
              />
            )}
            {!existing && f.options.trim() && (
              <TextField label="내 옵션" value={f.hostOption} onChange={set('hostOption')} />
            )}
          </>
        )}
        {category === 'MEAL' && (
          <>
            <TextField
              label="메뉴"
              required
              value={f.menu}
              onChange={set('menu')}
              placeholder="예: 마라탕"
            />
            <TextField
              label="식사 시간"
              type="datetime-local"
              required
              value={f.mealAt}
              onChange={set('mealAt')}
            />
            <TextField
              label="최대 인원 (나 포함)"
              type="number"
              min={2}
              max={10}
              required
              value={f.maxPeople}
              onChange={set('maxPeople')}
            />
          </>
        )}

        <TextField
          label="모집 마감"
          type="datetime-local"
          required
          value={deadline}
          onChange={(ev) => setDeadline(ev.target.value)}
        />
        {category !== 'MEAL' && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-stone-700">마감 후 송금 기한</legend>
            <div className="flex flex-wrap gap-2">
              {DUE_OPTIONS[short ? 'short' : 'long'].map((o) => (
                <Chip
                  key={o.minutes}
                  selected={due === o.minutes}
                  onClick={() => setDue(o.minutes)}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              모두 송금한 걸 확인한 뒤에 주문해요. 기한이 지나면 알림이 가요.
            </p>
          </fieldset>
        )}
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-stone-700">만날 장소</legend>
          {campus && <PlacePicker campus={campus} value={place} onChange={setPlace} />}
        </fieldset>
        <TextAreaField
          label="설명 (선택)"
          maxLength={2000}
          value={body}
          onChange={(ev) => setBody(ev.target.value)}
        />
        <ImagePicker value={images} onChange={setImages} />
        {existing && existing.participants.length > 1 && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            금액·장소·시간을 바꾸면 참여자에게 다시 확인을 받아요. 1시간 안에 답하지 않으면 자동으로
            빠져요.
          </p>
        )}
        {mutation.error instanceof ApiError && (
          <p className="text-sm text-red-500">{mutation.error.message}</p>
        )}
        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={mutation.isPending || images.some((i) => i.uploading)}
        >
          {existing ? '수정하기' : '반띵 열기'}
        </Button>
      </form>
    </div>
  )
}
