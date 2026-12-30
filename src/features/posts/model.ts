import { formatWon } from '@/lib/format'
import type { CategoryId } from './types'
import type { Category, PostDetail, PostSummary } from './api'

export const toCategoryId = (c: Category) => c.toLowerCase() as CategoryId
export const toCategory = (id: CategoryId) => id.toUpperCase() as Category

export const STATUS_LABEL: Record<PostSummary['status'], string> = {
  OPEN: '모집중',
  CLOSED: '입금 확인 중',
  DONE: '반띵 완료',
  CANCELLED: '취소됨',
}

/** 카드·상세 상단의 "얼마나 찼나" 막대 */
export function progressOf(post: PostSummary): { ratio: number; label: string } {
  const d = post.details
  switch (post.category) {
    case 'DELIVERY':
      return {
        ratio: Math.min(1, post.currentAmount / (d.minOrderAmount ?? 1)),
        label: `${formatWon(post.currentAmount)} / ${formatWon(d.minOrderAmount ?? 0)}`,
      }
    case 'GROUPBUY':
      return {
        ratio: Math.min(1, post.currentQuantity / (d.targetQuantity ?? 1)),
        label: `${post.currentQuantity} / ${d.targetQuantity}개`,
      }
    default:
      return {
        ratio: Math.min(1, post.participantCount / (post.capacity ?? 1)),
        label: `${post.participantCount} / ${post.capacity}명`,
      }
  }
}

/** 카드의 한 줄 요약 */
export function headlineOf(post: PostSummary): string {
  const d = post.details
  switch (post.category) {
    case 'DELIVERY':
      return `${d.storeName} · 배달비 ${formatWon(d.deliveryFee ?? 0)}`
    case 'SUBSCRIPTION':
      return `${d.serviceName} ${d.planName} · 1인 ${formatWon(d.sharePerPerson ?? 0)}/월`
    case 'GROUPBUY':
      return `${d.productName} · 개당 ${formatWon(d.unitPrice ?? 0)}`
    case 'MEAL':
      return `${d.menu}${d.sameGenderOnly ? ' · 같은 성별만' : ''}`
  }
}

export const collectsPayment = (post: Pick<PostSummary, 'category'>) => post.category !== 'MEAL'

export function isHost(detail: PostDetail) {
  return detail.me?.role === 'HOST'
}
