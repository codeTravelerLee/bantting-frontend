import { Bike, Package, Repeat, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import type { CategoryId, PostStatus, SortKey } from './types'

interface CategoryMeta {
  id: CategoryId
  name: string
  shortName: string
  tagline: string
  icon: LucideIcon
  /** Tailwind 클래스는 빌드 시 스캔되도록 문자열 리터럴로 둠 */
  tone: {
    badge: string
    soft: string
    icon: string
    bar: string
  }
}

export const CATEGORY_ORDER: CategoryId[] = ['delivery', 'subscription', 'groupbuy', 'meal']

export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  delivery: {
    id: 'delivery',
    name: '배달반띵',
    shortName: '배달',
    tagline: '최소주문금액, 같이 채워요',
    icon: Bike,
    tone: {
      badge: 'bg-brand-100 text-brand-700',
      soft: 'bg-brand-50',
      icon: 'text-brand-600',
      bar: 'bg-brand-500',
    },
  },
  subscription: {
    id: 'subscription',
    name: '구독반띵',
    shortName: '구독',
    tagline: '가족·팀 요금제, 나눠 내요',
    icon: Repeat,
    tone: {
      badge: 'bg-indigo-100 text-indigo-700',
      soft: 'bg-indigo-50',
      icon: 'text-indigo-600',
      bar: 'bg-indigo-500',
    },
  },
  groupbuy: {
    id: 'groupbuy',
    name: '공구반띵',
    shortName: '공구',
    tagline: '대량구매·단체복, 같이 사요',
    icon: Package,
    tone: {
      badge: 'bg-sky-100 text-sky-700',
      soft: 'bg-sky-50',
      icon: 'text-sky-600',
      bar: 'bg-sky-500',
    },
  },
  meal: {
    id: 'meal',
    name: '한끼반띵',
    shortName: '한끼',
    tagline: '혼밥 말고, 같이 먹어요',
    icon: UtensilsCrossed,
    tone: {
      badge: 'bg-emerald-100 text-emerald-700',
      soft: 'bg-emerald-50',
      icon: 'text-emerald-600',
      bar: 'bg-emerald-500',
    },
  },
}

export const STATUS_META: Record<PostStatus, { label: string; className: string }> = {
  open: { label: '모집중', className: 'bg-stone-900 text-white' },
  // 송금이 있는 카테고리는 마감 후 '송금 확인 중'으로 보임 (getStatusLabel)
  closed: { label: '모집 마감', className: 'bg-amber-100 text-amber-800' },
  done: { label: '반띵 완료', className: 'bg-stone-100 text-stone-400' },
}

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'deadline', label: '마감 임박순' },
  { value: 'latest', label: '최신순' },
]

/** 마감 시간 프리셋 (분 단위). 카테고리 성격에 맞춰 다르게 제공함. */
export const DEADLINE_PRESETS: Record<CategoryId, { label: string; minutes: number }[]> = {
  delivery: [
    { label: '20분 뒤', minutes: 20 },
    { label: '30분 뒤', minutes: 30 },
    { label: '1시간 뒤', minutes: 60 },
  ],
  meal: [
    { label: '1시간 뒤', minutes: 60 },
    { label: '3시간 뒤', minutes: 180 },
    { label: '내일', minutes: 60 * 24 },
  ],
  subscription: [
    { label: '1일', minutes: 60 * 24 },
    { label: '3일', minutes: 60 * 24 * 3 },
    { label: '7일', minutes: 60 * 24 * 7 },
  ],
  groupbuy: [
    { label: '3일', minutes: 60 * 24 * 3 },
    { label: '7일', minutes: 60 * 24 * 7 },
    { label: '14일', minutes: 60 * 24 * 14 },
  ],
}

export const APPAREL_SIZES = ['S', 'M', 'L', 'XL', '2XL']

/** 구독반띵 이용 규칙. 작성 시 동의를 받음. */
export const SUBSCRIPTION_RULES = [
  '공식적으로 여러 명이 쓸 수 있는 요금제(가족·팀·추가 회원)만 모집할 수 있어요.',
  '계정이나 비밀번호를 사고파는 글은 바로 삭제되고 이용이 제한돼요.',
  '서비스 약관은 각자 확인해 주세요. 반띵은 결제와 계정 관리에 관여하지 않아요.',
]

export const MONEY_NOTICE =
  '반띵은 돈을 받지 않아요. 송금은 참여자끼리 직접 하고, 끝나면 서로 후기를 남겨주세요.'
