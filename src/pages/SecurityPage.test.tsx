import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import { SecurityPage } from './SecurityPage'

function renderPage() {
  const router = createMemoryRouter([{ path: '/me/security', element: <SecurityPage /> }], {
    initialEntries: ['/me/security'],
  })
  renderWithProviders(<RouterProvider router={router} />)
}

describe('SecurityPage', () => {
  it('재인증이 필요하면 비밀번호를 받고 해제를 이어서 한다', async () => {
    let reauthenticated = false
    server.use(
      http.get('*/api/v1/me/login-methods', () =>
        HttpResponse.json({ hasPassword: true, linkedProviders: ['KAKAO'] }),
      ),
      http.delete('*/api/v1/me/login-methods/kakao', () =>
        reauthenticated
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json(
              {
                status: 403,
                code: 'REAUTH_REQUIRED',
                detail: '비밀번호를 한 번 더 입력해 주세요.',
              },
              { status: 403 },
            ),
      ),
      http.post('*/api/v1/auth/reauthenticate', () => {
        reauthenticated = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderPage()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '연결 해제' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('비밀번호'), 'correct horse battery')
    await user.click(within(sheet).getByRole('button', { name: '확인' }))

    expect(await screen.findByText('연결을 해제했어요.')).toBeInTheDocument()
  })

  it('연결 안 된 소셜에는 연결하기 버튼이 있다', async () => {
    server.use(
      http.get('*/api/v1/me/login-methods', () =>
        HttpResponse.json({ hasPassword: true, linkedProviders: [] }),
      ),
    )
    renderPage()
    expect(await screen.findAllByRole('button', { name: '연결하기' })).toHaveLength(2)
  })
})
