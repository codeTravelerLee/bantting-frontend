import { expect, test, type Browser, type Page } from '@playwright/test'

/**
 * 출시 전 반드시 통과해야 하는 5개 시나리오. 방장과 참여자 두 브라우저로 한 바퀴를 돎.
 * 필요: E2E_HOST_EMAIL/PASSWORD (송금 수단 등록된 계정), E2E_MEMBER_EMAIL/PASSWORD
 */
const env = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required`)
  return value
}

async function login(browser: Browser, email: string, password: string) {
  const page = await (await browser.newContext()).newPage()
  await page.goto('/login')
  await page.getByLabel('학교 이메일').fill(email)
  await page.getByLabel('비밀번호').fill(password)
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByLabel('반띵 검색')).toBeVisible()
  return page
}

test.describe.serial('반띵 한 바퀴', () => {
  let host: Page
  let member: Page
  let postUrl: string
  const title = `E2E 치킨 ${Date.now().toString(36)}`

  test('1. 두 사람이 로그인하고 피드가 보인다', async ({ browser }) => {
    host = await login(browser, env('E2E_HOST_EMAIL'), env('E2E_HOST_PASSWORD'))
    member = await login(browser, env('E2E_MEMBER_EMAIL'), env('E2E_MEMBER_PASSWORD'))
    await expect(member.getByRole('button', { name: '마감 임박순' })).toBeVisible()
  })

  test('2. 방장이 배달반띵을 연다', async () => {
    await host.goto('/new')
    await host.getByLabel('제목').fill(title)
    await host.getByLabel('가게 이름').fill('E2E 치킨집')
    await host.getByLabel('최소주문금액').fill('20000')
    await host.getByLabel('배달비').fill('3000')
    await host.getByLabel('내가 담을 금액').fill('10000')
    await host.getByRole('button', { name: '30분' }).click()
    await host.getByRole('button', { name: '캠퍼스 장소' }).click()
    await host
      .locator('fieldset')
      .filter({ hasText: '만날 장소' })
      .getByRole('button')
      .nth(3)
      .click()
    await host.getByRole('button', { name: '반띵 열기' }).last().click()
    await expect(host.getByRole('heading', { name: title })).toBeVisible()
    postUrl = host.url()
  })

  test('3. 참여자가 검색해서 참여하고 채팅한다', async () => {
    await member.goto('/')
    await member.getByLabel('반띵 검색').fill(title)
    await member.getByText(title).click()
    await member.getByRole('button', { name: '참여하기' }).click()
    await member.getByLabel('내가 담을 메뉴 금액').fill('12000')
    await member.getByRole('button', { name: '참여하기' }).last().click()
    await member.getByLabel('메시지').fill('안녕하세요!')
    await member.getByRole('button', { name: '보내기' }).click()
    await host.goto(postUrl)
    await expect(host.getByText('안녕하세요!')).toBeVisible()
  })

  test('4. 방장이 마감하면 참여자에게 낼 금액과 송금 버튼이 보인다', async () => {
    await host.getByRole('button', { name: '지금 마감하기' }).click()
    await member.reload()
    // 방장 포함 2명 → 배달비 3000/2 = 1500, 참여자 몫 12000 + 1500
    await expect(member.getByText('13,500원')).toBeVisible()
    await expect(member.getByRole('link', { name: /송금하기/ }).first()).toBeVisible()
    await member.getByRole('button', { name: /송금했어요/ }).click()
  })

  test('5. 방장이 입금을 확인하고 완료하면 후기를 남길 수 있다', async () => {
    await host.reload()
    await host.getByRole('button', { name: '받았어요' }).click()
    await host.getByRole('button', { name: /모두 받았어요/ }).click()
    await member.reload()
    await expect(member.getByText('완료된 반띵이에요.')).toBeVisible()
    await member.getByRole('button', { name: '후기 쓰기' }).click()
    await member.getByRole('button', { name: '남기기' }).click()
    await expect(member.getByText('작성함')).toBeVisible()
  })
})
