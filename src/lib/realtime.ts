import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs'

/**
 * 웹소켓(STOMP) 연결 하나를 앱 전체가 같이 씀. 인증은 세션 쿠키가 핸드셰이크에 실려 감.
 * 끊기면 stompjs가 5초 뒤 다시 붙고, 붙으면 구독을 다시 걺.
 */
let client: Client | undefined
const subscriptions = new Map<
  string,
  { handlers: Set<(body: unknown) => void>; sub?: StompSubscription }
>()

function ensureClient() {
  if (client) return client
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  client = new Client({
    brokerURL: `${scheme}://${window.location.host}/ws`,
    reconnectDelay: 5000,
    heartbeatIncoming: 25000,
    heartbeatOutgoing: 25000,
  })
  client.onConnect = () => {
    for (const [destination, entry] of subscriptions) entry.sub = subscribeRaw(destination)
  }
  client.activate()
  return client
}

function subscribeRaw(destination: string) {
  return client!.subscribe(destination, (message: IMessage) => {
    const body = JSON.parse(message.body) as unknown
    subscriptions.get(destination)?.handlers.forEach((h) => h(body))
  })
}

/** 구독. 돌려받은 함수를 부르면 해제됨 (마지막 구독자가 나가면 실제 구독도 끊음). */
export function subscribe<T>(destination: string, handler: (body: T) => void) {
  if (import.meta.env.VITE_DEMO === 'true') return () => {} // 데모엔 웹소켓 서버가 없음
  const c = ensureClient()
  let entry = subscriptions.get(destination)
  if (!entry) {
    entry = { handlers: new Set() }
    subscriptions.set(destination, entry)
    if (c.connected) entry.sub = subscribeRaw(destination)
  }
  const h = handler as (body: unknown) => void
  entry.handlers.add(h)
  return () => {
    const e = subscriptions.get(destination)
    if (!e) return
    e.handlers.delete(h)
    if (e.handlers.size === 0) {
      e.sub?.unsubscribe()
      subscriptions.delete(destination)
    }
  }
}

export function publish(destination: string, body: unknown) {
  if (import.meta.env.VITE_DEMO === 'true') return false // 데모: REST로 보냄
  const c = ensureClient()
  if (!c.connected) return false
  c.publish({ destination, body: JSON.stringify(body) })
  return true
}

/** 로그아웃 때 끊음 (다음 로그인은 새 세션 쿠키로 다시 붙음) */
export function disconnectRealtime() {
  subscriptions.clear()
  void client?.deactivate()
  client = undefined
}
