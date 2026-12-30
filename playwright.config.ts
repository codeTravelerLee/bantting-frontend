import { defineConfig, devices } from '@playwright/test'

/** qa 배포 후 실제 서버로 도는 E2E (TS-05). 계정은 qa에 미리 만든 테스트 학교 계정을 환경변수로 받음. */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 1,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'retain-on-failure',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
})
