import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'
import type { PostDetail } from '../api'
import { PaymentConfirmedScreen } from './PaymentConfirmedScreen'

const base = (state: 'UNPAID' | 'SENT' | 'CONFIRMED'): PostDetail =>
  ({
    post: { id: 'p9', title: '교촌 반띵', author: { id: 'h', nickname: '방장님' } },
    me: {
      member: { id: 'm', nickname: '나' },
      role: 'MEMBER',
      owedAmount: 12000,
      paymentState: state,
      reconfirmPending: false,
      joinedAt: '',
    },
  }) as unknown as PostDetail

describe('송금 완료 화면', () => {
  beforeEach(() => localStorage.clear())

  it('"보냈어요"만으로는 뜨지 않는다', () => {
    renderWithProviders(<PaymentConfirmedScreen detail={base('SENT')} />)
    expect(screen.queryByText('송금이 완료됐어요!')).not.toBeInTheDocument()
  })

  it('방장이 확인하면 크게 한 번 뜨고, 닫으면 다시 안 뜬다', async () => {
    const { unmount } = renderWithProviders(<PaymentConfirmedScreen detail={base('CONFIRMED')} />)
    expect(screen.getByRole('dialog', { name: '송금이 완료됐어요!' })).toHaveTextContent('12,000원')
    await userEvent.setup().click(screen.getByRole('button', { name: '확인' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    unmount()

    renderWithProviders(<PaymentConfirmedScreen detail={base('CONFIRMED')} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
