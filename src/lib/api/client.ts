import createClient from 'openapi-fetch'
import { config } from '@/lib/config'
import { csrfMiddleware } from './csrf'
import { toApiError } from './problem'
import type { paths } from './schema'

/** 타입은 백엔드 OpenAPI에서 생성함: `npm run gen:api`. 손으로 고치지 않음. */
export const api = createClient<paths>({
  // 빈 값이면 같은 오리진. 절대 URL로 만들어야 테스트(Node fetch)에서도 동작함.
  baseUrl: config.apiBaseUrl || window.location.origin,
  credentials: 'include',
  // 호출 시점의 fetch를 씀 (MSW 같은 도구가 나중에 fetch를 바꿔도 따라가도록)
  fetch: (request) => globalThis.fetch(request),
})

api.use(csrfMiddleware)

/** openapi-fetch 결과를 TanStack Query용으로 펼침. 실패하면 ApiError를 던짐. */
export async function unwrap<T>(
  promise: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await promise
  if (error !== undefined || !response.ok) throw toApiError(error, response)
  return data as T
}
