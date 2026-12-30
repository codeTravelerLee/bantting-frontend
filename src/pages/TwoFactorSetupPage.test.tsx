import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import { TwoFactorSetupPage } from './TwoFactorSetupPage'

const setup = {
  otpauthUri:
    'otpauth://totp/%EB%B0%98%EB%9D%B5:hong%40skku.edu?secret=JBSWY3DPEHPK3PXP&issuer=%EB%B0%98%EB%9D%B5',
  manualKey: 'JBSW Y3DP EHPK 3PXP',
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
}
const codes = Array.from({ length: 10 }, (_, i) => `ABCDE-FGH${String.fromCharCode(65 + i)}K`)

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/me/security/2fa', element: <TwoFactorSetupPage /> },
      { path: '/me/security', element: <p>보안 설정</p> },
    ],
    { initialEntries: ['/me/security/2fa'] },
  )
  renderWithProviders(<RouterProvider router={router} />)
}

describe('2단계 인증 켜기', () => {
  it('재인증 → QR·키 → 코드 확인 → 복구 코드 저장까지', async () => {
    let reauthed = false
    server.use(
      http.get('*/api/v1/me/2fa', () =>
        HttpResponse.json({ enabled: false, required: false, recoveryCodesRemaining: 0 }),
      ),
      http.post('*/api/v1/me/2fa/setup', () =>
        reauthed
          ? HttpResponse.json(setup)
          : HttpResponse.json(
              { status: 403, code: 'REAUTH_REQUIRED', detail: '비밀번호를 한 번 더' },
              { status: 403 },
            ),
      ),
      http.post('*/api/v1/auth/reauthenticate', () => {
        reauthed = true
        return new HttpResponse(null, { status: 204 })
      }),
      http.post('*/api/v1/me/2fa/enable', () => HttpResponse.json({ codes })),
    )
    renderPage()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '시작하기' }))
    // 비밀번호 재확인 시트가 뜨고, 확인되면 같은 작업을 이어서 함
    await user.type(await screen.findByLabelText(/비밀번호/), 'correct horse battery')
    await user.click(screen.getByRole('button', { name: /확인/ }))

    expect(await screen.findByText('JBSW Y3DP EHPK 3PXP')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /인증 앱에서 열기/ })).toHaveAttribute(
      'href',
      setup.otpauthUri,
    )
    await user.click(screen.getByRole('button', { name: '등록했어요' }))

    await user.type(await screen.findByLabelText('인증 앱 6자리 코드'), '123456')
    expect(await screen.findByText('2단계 인증이 켜졌어요')).toBeInTheDocument()
    expect(screen.getByText(codes[0]!)).toBeInTheDocument()

    // 저장했다고 체크해야 끝낼 수 있음
    const done = screen.getByRole('button', { name: '완료' })
    expect(done).toBeDisabled()
    await user.click(screen.getByLabelText('안전한 곳에 저장했어요'))
    await user.click(done)
    expect(await screen.findByText('보안 설정')).toBeInTheDocument()
  })
})
