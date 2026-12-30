import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { components } from '@/lib/api/schema'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import { ChatListPage } from './ChatListPage'

type Room = components['schemas']['ChatRoom']

const room = (title: string, unread: number, last?: string): Room => ({
  post: {
    id: crypto.randomUUID(),
    category: 'DELIVERY',
    status: 'OPEN',
    title,
    place: { name: '정문', lat: 37.29, lng: 126.97, source: 'CAMPUS_PRESET' },
    author: { id: 'h', nickname: '방장' },
    createdAt: new Date().toISOString(),
    deadlineAt: new Date(Date.now() + 3_600_000).toISOString(),
    participantCount: 3,
    currentAmount: 0,
    currentQuantity: 0,
    details: { storeName: 'BBQ', minOrderAmount: 20000, deliveryFee: 3000 },
  },
  lastMessage: last
    ? {
        id: 1,
        type: 'TEXT',
        sender: { id: 'h', nickname: '방장' },
        content: last,
        createdAt: new Date().toISOString(),
      }
    : undefined,
  unreadCount: unread,
})

function renderPage() {
  renderWithProviders(
    <MemoryRouter>
      <ChatListPage />
    </MemoryRouter>,
  )
}

describe('채팅 탭', () => {
  it('방마다 마지막 메시지와 안 읽은 수를 보여 준다', async () => {
    server.use(
      http.get('*/api/v1/chats', () =>
        HttpResponse.json([room('BBQ 같이 시켜요', 3, '5분 뒤 마감해요'), room('마라탕', 0)]),
      ),
    )
    renderPage()

    expect(await screen.findByText('BBQ 같이 시켜요')).toBeInTheDocument()
    expect(screen.getByText('방장: 5분 뒤 마감해요')).toBeInTheDocument()
    expect(screen.getByLabelText('안 읽은 메시지 3개')).toBeInTheDocument()
    expect(screen.getByText('아직 대화가 없어요. 먼저 인사해 보세요!')).toBeInTheDocument()
    expect(screen.getAllByRole('link')[0]).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/chats\//),
    )
  })

  it('참여한 반띵이 없으면 안내한다', async () => {
    server.use(http.get('*/api/v1/chats', () => HttpResponse.json([])))
    renderPage()
    expect(await screen.findByText('참여 중인 채팅방이 없어요')).toBeInTheDocument()
  })
})
