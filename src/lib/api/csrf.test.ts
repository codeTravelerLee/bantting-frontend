import { afterEach, describe, expect, it } from 'vitest'
import { csrfMiddleware } from './csrf'

type OnRequest = NonNullable<typeof csrfMiddleware.onRequest>

async function run(method: string) {
  const request = new Request('http://localhost/api/v1/posts', { method })
  const result = await (csrfMiddleware.onRequest as OnRequest)({
    request,
  } as Parameters<OnRequest>[0])
  return (result as Request).headers.get('X-XSRF-TOKEN')
}

describe('csrfMiddleware', () => {
  afterEach(() => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  })

  it('상태를 바꾸는 요청에 쿠키 값을 헤더로 붙인다', async () => {
    document.cookie = 'XSRF-TOKEN=abc%2B1'
    expect(await run('POST')).toBe('abc+1')
  })

  it('GET에는 붙이지 않는다', async () => {
    document.cookie = 'XSRF-TOKEN=abc'
    expect(await run('GET')).toBeNull()
  })
})
