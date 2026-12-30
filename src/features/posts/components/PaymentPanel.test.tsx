import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import type { PostDetail } from '../api'
import { PaymentPanel } from './PaymentPanel'

const member = { id: 'm1', nickname: '참여자' }
const host = { id: 'h1', nickname: '방장' }

function detail(
  role: 'HOST' | 'MEMBER',
  state: 'UNPAID' | 'SENT' | 'CONFIRMED' = 'UNPAID',
): PostDetail {
  const participants = [
    {
      member: host,
      role: 'HOST' as const,
      owedAmount: 11000,
      paymentState: 'CONFIRMED' as const,
      reconfirmPending: false,
      joinedAt: '',
    },
    {
      member,
      role: 'MEMBER' as const,
      owedAmount: 13000,
      paymentState: state,
      reconfirmPending: false,
      joinedAt: '',
    },
  ]
  return {
    post: {
      id: 'p1',
      category: 'DELIVERY',
      status: 'CLOSED',
      title: '치킨',
      place: { name: '정문', lat: 37.58, lng: 126.99, source: 'CUSTOM_PIN' },
      author: host,
      createdAt: '',
      deadlineAt: '',
      participantCount: 2,
      currentAmount: 0,
      currentQuantity: 0,
      details: {},
    },
    body: '',
    images: [],
    hidden: false,
    participants,
    me: role === 'HOST' ? participants[0] : participants[1],
    hostPaymentMethods: [
      {
        type: 'KAKAOPAY',
        value: 'https://qr.kakaopay.com/abc',
        transferUrl: 'https://qr.kakaopay.com/abc',
      },
    ],
    hostStats: { completedCount: 0, hostedCount: 0, reviewCount: 0 },
  }
}

describe('PaymentPanel', () => {
  it('참여자: "송금을 마쳤어요"는 금액을 크게 보여주며 한 번 더 묻고, 그다음에야 알린다', async () => {
    let sent = false
    server.use(
      http.put('*/api/v1/posts/p1/participation/sent', () => {
        sent = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderWithProviders(<PaymentPanel detail={detail('MEMBER')} />)
    const user = userEvent.setup()

    expect(screen.getByRole('link', { name: /카카오페이로 송금하기/ })).toHaveAttribute(
      'href',
      'https://qr.kakaopay.com/abc',
    )
    await user.click(screen.getByRole('button', { name: /송금을 마쳤어요/ }))
    const dialog = screen.getByRole('dialog', { name: '송금을 마쳤나요?' })
    expect(dialog).toHaveTextContent('13,000원')
    expect(sent).toBe(false) // 묻기만 하고 아직 안 보냈음

    await user.click(screen.getByRole('button', { name: '아직 안 보냈어요' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent).toBe(false)

    await user.click(screen.getByRole('button', { name: /송금을 마쳤어요/ }))
    await user.click(screen.getByRole('button', { name: '네, 13,000원 보냈어요' }))
    await expect.poll(() => sent).toBe(true)
  })

  it('참여자: 보냈다고 알린 뒤에도 "완료"라고 하지 않는다', () => {
    renderWithProviders(<PaymentPanel detail={detail('MEMBER', 'SENT')} />)
    expect(screen.getByText('방장이 통장을 확인하고 있어요')).toBeInTheDocument()
    expect(screen.getByText(/아직 완료가 아니에요/)).toBeInTheDocument()
  })

  it('방장: 보냈다고 한 사람을 "못 받았어요"로 되돌릴 수 있고, 모두 확인 전엔 완료 불가', async () => {
    let rejected = false
    server.use(
      http.post('*/api/v1/posts/p1/participants/m1/not-received', () => {
        rejected = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderWithProviders(<PaymentPanel detail={detail('HOST', 'SENT')} />)

    expect(screen.getByText(/보냈다고 함 · 통장 확인 필요/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /모든 입금을 확인하면/ })).toBeDisabled()
    await userEvent.setup().click(screen.getByRole('button', { name: '못 받았어요' }))
    await expect.poll(() => rejected).toBe(true)
  })
})
