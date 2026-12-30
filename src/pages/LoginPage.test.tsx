import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import { LoginPage } from './LoginPage'

const me = {
  id: '019a0000-0000-7000-8000-000000000001',
  nickname: '반띵러',
  email: 'hong@skku.edu',
  role: 'USER',
  school: { schoolCode: 'skku', schoolName: '성대', campusCode: 'hssc', campusShortName: '명륜' },
  reverifyRequired: false,
}

function renderApp(initialPath: string) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [{ path: '/me', element: <p>내 페이지</p> }],
      },
    ],
    { initialEntries: [initialPath] },
  )
  renderWithProviders(<RouterProvider router={router} />)
}

describe('로그인', () => {
  it('로그인 안 했으면 로그인 화면으로 보내고, 로그인하면 원래 가려던 곳으로 돌아간다', async () => {
    server.use(http.post('*/api/v1/auth/login', () => HttpResponse.json(me)))
    renderApp('/me')

    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('학교 이메일'), 'hong@skku.edu')
    await user.type(screen.getByLabelText('비밀번호'), 'correct horse battery')
    await user.click(screen.getByRole('button', { name: '로그인' }))

    expect(await screen.findByText('내 페이지')).toBeInTheDocument()
  })

  it('잠긴 계정이면 서버 메시지를 보여준다', async () => {
    server.use(
      http.post('*/api/v1/auth/login', () =>
        HttpResponse.json(
          {
            status: 423,
            code: 'LOGIN_LOCKED',
            detail: '로그인을 여러 번 실패해서 15분 동안 잠겼어요.',
          },
          { status: 423 },
        ),
      ),
    )
    renderApp('/login')

    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('학교 이메일'), 'hong@skku.edu')
    await user.type(screen.getByLabelText('비밀번호'), 'wrong')
    await user.click(screen.getByRole('button', { name: '로그인' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('15분 동안 잠겼어요')
  })

  it('2단계 인증을 켠 계정은 비밀번호 뒤에 인증 앱 코드를 받고, 맞으면 원래 가려던 곳으로 간다', async () => {
    let sentCode: unknown
    server.use(
      http.post('*/api/v1/auth/login', () =>
        HttpResponse.json({ mfaRequired: true }, { status: 202 }),
      ),
      http.post('*/api/v1/auth/login/mfa', async ({ request }) => {
        sentCode = ((await request.json()) as { code: string }).code
        if (sentCode === '111111')
          return HttpResponse.json(
            { status: 400, code: 'TWO_FACTOR_CODE_INVALID', detail: '인증 코드가 맞지 않아요.' },
            { status: 400 },
          )
        return HttpResponse.json({ me, returnTo: '/' })
      }),
    )
    renderApp('/me')

    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('학교 이메일'), 'hong@skku.edu')
    await user.type(screen.getByLabelText('비밀번호'), 'correct horse battery')
    await user.click(screen.getByRole('button', { name: '로그인' }))

    // 6자리를 다 치면 바로 보냄
    const otp = await screen.findByLabelText('인증 앱 6자리 코드')
    await user.type(otp, '111111')
    expect(await screen.findByRole('alert')).toHaveTextContent('인증 코드가 맞지 않아요')

    await user.clear(otp)
    await user.type(otp, '654321')
    expect(await screen.findByText('내 페이지')).toBeInTheDocument()
    expect(sentCode).toBe('654321')
  })

  it('휴대폰이 없으면 복구 코드로 바꿔 입력할 수 있다', async () => {
    let sentCode: unknown
    server.use(
      http.post('*/api/v1/auth/login', () =>
        HttpResponse.json({ mfaRequired: true }, { status: 202 }),
      ),
      http.post('*/api/v1/auth/login/mfa', async ({ request }) => {
        sentCode = ((await request.json()) as { code: string }).code
        return HttpResponse.json({ me, returnTo: '/' })
      }),
    )
    renderApp('/me')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('학교 이메일'), 'hong@skku.edu')
    await user.type(screen.getByLabelText('비밀번호'), 'pw-123456')
    await user.click(screen.getByRole('button', { name: '로그인' }))

    await user.click(await screen.findByRole('button', { name: /복구 코드 쓰기/ }))
    await user.type(screen.getByLabelText('복구 코드'), 'abcde-fghjk')
    await user.click(screen.getByRole('button', { name: '로그인' }))
    expect(await screen.findByText('내 페이지')).toBeInTheDocument()
    expect(sentCode).toBe('abcde-fghjk')
  })
})
