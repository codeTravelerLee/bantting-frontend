import { describe, expect, it } from 'vitest'
import type { PostSummary } from './api'
import { headlineOf, progressOf } from './model'

const base: PostSummary = {
  id: '1',
  category: 'DELIVERY',
  status: 'OPEN',
  title: '치킨',
  place: { name: '정문', lat: 37.58, lng: 126.99, source: 'CUSTOM_PIN' },
  author: { id: 'a', nickname: '방장' },
  createdAt: '2026-12-05T00:00:00Z',
  deadlineAt: '2026-12-05T01:00:00Z',
  participantCount: 2,
  capacity: null,
  currentAmount: 15000,
  currentQuantity: 0,
  details: { storeName: 'BBQ', minOrderAmount: 20000, deliveryFee: 3000 },
}

describe('post model', () => {
  it('배달은 최소주문금액 대비 진행률', () => {
    expect(progressOf(base)).toEqual({ ratio: 0.75, label: '15,000원 / 20,000원' })
  })

  it('구독은 인원 대비 진행률과 1인 금액', () => {
    const sub: PostSummary = {
      ...base,
      category: 'SUBSCRIPTION',
      capacity: 4,
      details: { serviceName: 'YouTube', planName: 'Family', sharePerPerson: 5975 },
    }
    expect(progressOf(sub).label).toBe('2 / 4명')
    expect(headlineOf(sub)).toBe('YouTube Family · 1인 5,975원/월')
  })
})
