import { getResponse } from 'msw'
import { demoHandlers } from './handlers'

/**
 * 데모 빌드에서만: fetch를 가로채 가짜 백엔드(handlers.ts)가 답하게 함.
 * MSW의 서비스워커 방식은 미리보기 페이지(샌드박스 iframe)에서 막혀서, 같은 핸들러를 fetch 단계에서 직접 돌림.
 */
export function installDemo() {
  const original = globalThis.fetch.bind(globalThis)
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init)
    const mocked = await getResponse(demoHandlers, request)
    if (mocked) return mocked
    if (new URL(request.url).pathname.startsWith('/api/')) {
      return Response.json(
        { status: 501, code: 'DEMO_UNSUPPORTED', detail: '데모에서는 아직 안 되는 기능이에요.' },
        { status: 501 },
      )
    }
    return original(input, init)
  }
}
