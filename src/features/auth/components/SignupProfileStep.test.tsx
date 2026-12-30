import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { renderWithProviders } from '@/test/render'
import { SignupProfileStep } from './SignupProfileStep'

const verified = { verificationToken: 'tok', schoolCode: 'skku', schoolName: '성균관대학교' }

async function fillForm() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('닉네임'), '반띵러')
  await user.click(await screen.findByRole('button', { name: /명륜/ }))
  await user.type(screen.getByLabelText('비밀번호'), 'correct horse battery')
  await user.type(screen.getByLabelText('비밀번호 확인'), 'correct horse battery')
  for (const label of [/이용약관/, /수집·이용/, /보관/])
    await user.click(screen.getByLabelText(label))
  return user
}

describe('SignupProfileStep', () => {
  it('필수 약관에 모두 동의해야 버튼이 켜진다', async () => {
    renderWithProviders(
      <SignupProfileStep verified={verified} onSignedUp={vi.fn()} onExpired={vi.fn()} />,
    )
    const submit = screen.getByRole('button', { name: '반띵 시작하기' })
    expect(submit).toBeDisabled()
    await fillForm()
    expect(submit).toBeEnabled()
  })

  it('서버의 닉네임 중복 오류를 닉네임 칸에 보여준다', async () => {
    server.use(
      http.post('*/api/v1/auth/signup', () =>
        HttpResponse.json(
          {
            status: 409,
            code: 'MEMBER_NICKNAME_DUPLICATED',
            detail: '이미 쓰고 있는 닉네임이에요.',
          },
          { status: 409 },
        ),
      ),
    )
    const onSignedUp = vi.fn()
    renderWithProviders(
      <SignupProfileStep verified={verified} onSignedUp={onSignedUp} onExpired={vi.fn()} />,
    )
    const user = await fillForm()
    await user.click(screen.getByRole('button', { name: '반띵 시작하기' }))

    expect(await screen.findByText('이미 쓰고 있는 닉네임이에요.')).toBeInTheDocument()
    expect(onSignedUp).not.toHaveBeenCalled()
  })

  it('가입 토큰이 만료되면 메일 인증으로 돌려보낸다', async () => {
    server.use(
      http.post('*/api/v1/auth/signup', () =>
        HttpResponse.json({ status: 400, code: 'VERIFICATION_TOKEN_INVALID' }, { status: 400 }),
      ),
    )
    const onExpired = vi.fn()
    renderWithProviders(
      <SignupProfileStep verified={verified} onSignedUp={vi.fn()} onExpired={onExpired} />,
    )
    const user = await fillForm()
    await user.click(screen.getByRole('button', { name: '반띵 시작하기' }))
    await waitFor(() => expect(onExpired).toHaveBeenCalled())
  })
})

describe('SignupProfileStep (소셜로 시작한 가입)', () => {
  it('비밀번호 칸 없이 가입하고 password는 null로 보낸다', async () => {
    let body: unknown
    server.use(
      http.post('*/api/v1/auth/signup', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const onSignedUp = vi.fn()
    renderWithProviders(
      <SignupProfileStep
        verified={verified}
        onSignedUp={onSignedUp}
        onExpired={vi.fn()}
        socialProviderName="카카오"
      />,
    )
    expect(screen.queryByLabelText('비밀번호')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.type(screen.getByLabelText('닉네임'), '반띵러')
    await user.click(await screen.findByRole('button', { name: /명륜/ }))
    for (const label of [/이용약관/, /수집·이용/, /보관/])
      await user.click(screen.getByLabelText(label))
    await user.click(screen.getByRole('button', { name: '반띵 시작하기' }))

    await waitFor(() => expect(onSignedUp).toHaveBeenCalled())
    expect(body).toMatchObject({ password: null, nickname: '반띵러' })
  })
})
