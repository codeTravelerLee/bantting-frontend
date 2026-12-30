import type { Middleware } from 'openapi-fetch'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function readCookie(name: string): string | undefined {
  return document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`))
    ?.split('=')[1]
}

/**
 * Spring Security `csrf().spa()`: 서버가 XSRF-TOKEN 쿠키를 주고, 상태를 바꾸는 요청은
 * 같은 값을 X-XSRF-TOKEN 헤더로 돌려보냄 (AU-14).
 */
export const csrfMiddleware: Middleware = {
  onRequest({ request }) {
    if (SAFE_METHODS.has(request.method)) return request
    const token = readCookie('XSRF-TOKEN')
    if (token) request.headers.set('X-XSRF-TOKEN', decodeURIComponent(token))
    return request
  },
}
