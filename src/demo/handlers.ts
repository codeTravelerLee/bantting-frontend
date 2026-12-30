import { delay, http, HttpResponse } from 'msw'
import type { components } from '@/lib/api/schema'
import {
  campuses,
  ME,
  MEMBERS,
  meResponse,
  paymentMethods,
  posts,
  stats,
  terms,
  type DemoPost,
} from './data'
import * as totp from './totp'

/**
 * 데모 전용 가짜 백엔드. 실제 서버 규칙 중 "화면을 둘러보는 데 필요한 만큼"만 흉내 냄.
 * 상태는 메모리에만 있음 — 새로고침하면 처음으로 돌아감.
 */
type S = components['schemas']

let loggedIn = true
let otpPassed = false
/** 2단계 인증 (데모: 브라우저에서 진짜 TOTP 계산) */
const twoFactor = {
  enabled: false,
  enabledAt: null as string | null,
  secret: null as Uint8Array<ArrayBuffer> | null,
  pending: null as Uint8Array<ArrayBuffer> | null,
  used: new Set<number>(),
  recovery: new Map<string, boolean>(), // 정규화한 코드 → 사용 여부
  mfaPending: false,
}
async function checkSecondFactor(code: string) {
  if (/^\d{6}$/.test(code))
    return twoFactor.secret != null && totp.verify(twoFactor.secret, code, twoFactor.used)
  const key = totp.normalizeRecovery(code)
  if (twoFactor.recovery.get(key) === false) {
    twoFactor.recovery.set(key, true)
    return true
  }
  return false
}
function issueRecovery() {
  const codes = totp.recoveryCodes()
  twoFactor.recovery = new Map(codes.map((c) => [totp.normalizeRecovery(c), false]))
  return codes
}
let msgSeq = 100
let notiSeq = 10
const messages = new Map<string, S['ChatMessage'][]>()
const uploads = new Map<string, string>() // key → blob: URL
const lastRead = new Map<string, number>() // postId → 내가 읽은 마지막 메시지 id
let methods = [...paymentMethods]

const notifications: S['Notification'][] = [
  n(
    'PAYMENT_SENT',
    '자과캠치킨러님이 "엽떡 오리지널 반띵" 송금했다고 알렸어요. 확인해 주세요.',
    posts[4],
    false,
    -3,
  ),
  n('POST_JOINED', '혼밥탈출님이 "BBQ 황올 같이 시켜요"에 참여했어요.', posts[0], false, -12),
  n('REVIEW_RECEIVED', '새 후기가 도착했어요: ★5 "송금 확인이 빨라요"', undefined, true, -60 * 26),
]

function n(
  type: S['Notification']['type'],
  message: string,
  post: DemoPost | undefined,
  read: boolean,
  minutes: number,
): S['Notification'] {
  return {
    id: ++notiSeq,
    type,
    message,
    link: post ? `/posts/${post.summary.id}` : null,
    read,
    createdAt: new Date(Date.now() + minutes * 60_000).toISOString(),
  }
}

const problem = (status: number, code: string, detail: string) =>
  HttpResponse.json({ status, code, detail, title: detail }, { status })
const unauth = () => problem(401, 'UNAUTHENTICATED', '로그인이 필요해요.')
const noContent = () => new HttpResponse(null, { status: 204 })
const find = (id: string) => posts.find((p) => p.summary.id === id)
const page = <T>(items: T[]) => ({ items, nextCursor: null })

function recount(p: DemoPost) {
  const active = p.participants
  p.summary.participantCount = active.length
  p.summary.currentAmount = active.reduce((s, x) => s + (x.amount ?? 0), 0)
  p.summary.currentQuantity = active.reduce((s, x) => s + (x.quantity ?? 0), 0)
}

function detail(p: DemoPost): S['PostDetail'] {
  const me = p.participants.find((x) => x.member.id === ME.id)
  const closed = p.summary.status !== 'OPEN'
  return {
    post: p.summary,
    body: p.body,
    images: p.images,
    paymentDueAt: p.paymentDueAt ?? null,
    hidden: false,
    participants: p.participants,
    me,
    hostPaymentMethods: closed && me ? methods : [],
    hostStats: stats(p.summary.author.id),
  }
}

function system(postId: string, content: string) {
  const list = messages.get(postId) ?? []
  list.push({ id: ++msgSeq, type: 'SYSTEM', content, createdAt: new Date().toISOString() })
  messages.set(postId, list)
}

for (const p of posts) {
  const host = p.summary.author.nickname
  messages.set(p.summary.id, [
    {
      id: ++msgSeq,
      type: 'SYSTEM',
      content: `${host}님이 반띵을 열었어요.`,
      createdAt: p.summary.createdAt,
    },
    {
      id: ++msgSeq,
      type: 'TEXT',
      sender: p.summary.author,
      content: '안녕하세요! 편하게 물어보세요 🙂',
      createdAt: p.summary.createdAt,
    },
  ])
}
system(posts[4].summary.id, '모집이 마감됐어요. 1인당 배달비 1,500원이 더해졌어요.')
{
  const kyochon = posts[6].summary
  system(kyochon.id, '모집이 마감됐어요. 1인당 배달비 1,000원이 더해졌어요.')
  messages.get(kyochon.id)!.push({
    id: ++msgSeq,
    type: 'TEXT',
    sender: kyochon.author,
    content: '송금 확인되면 바로 주문할게요! 15분 안에 부탁드려요 🙏',
    createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  })
  system(kyochon.id, '혼밥탈출님이 송금했다고 알렸어요.')
}
// 처음엔 내가 방장인 방만 다 읽은 상태
for (const p of posts) {
  const mine = p.participants.find((x) => x.member.id === ME.id)
  if (mine?.role === 'HOST') lastRead.set(p.summary.id, messages.get(p.summary.id)?.at(-1)?.id ?? 0)
}

function toPlace(r: S['PlaceRequest']): S['PlaceResponse'] {
  return { name: r.name, lat: r.lat, lng: r.lng, source: r.source, kakaoPlaceId: r.kakaoPlaceId }
}

function images(keys: string[] | null | undefined): S['Image'][] {
  return (keys ?? []).map((key) => ({
    key,
    url: uploads.get(key) ?? '',
    width: 1600,
    height: 1200,
  }))
}

const api = (path: string) => `*/api/v1${path}`

export const demoHandlers = [
  // ---- 인증 ----
  http.get(api('/me'), () => (loggedIn ? HttpResponse.json(meResponse) : unauth())),
  http.patch(api('/me'), async ({ request }) => {
    const body = (await request.json()) as S['ProfileUpdateRequest']
    if (body.nickname) meResponse.nickname = ME.nickname = body.nickname
    return HttpResponse.json(meResponse)
  }),
  http.post(api('/auth/login'), async () => {
    await delay(300)
    if (twoFactor.enabled) {
      twoFactor.mfaPending = true
      return HttpResponse.json({ mfaRequired: true }, { status: 202 })
    }
    loggedIn = true
    return HttpResponse.json(meResponse)
  }),
  http.post(api('/auth/login/mfa'), async ({ request }) => {
    const { code } = (await request.json()) as { code: string }
    if (!twoFactor.mfaPending)
      return problem(400, 'MFA_LOGIN_EXPIRED', '인증 시간이 지났어요. 다시 로그인해 주세요.')
    if (!(await checkSecondFactor(code)))
      return problem(
        400,
        'TWO_FACTOR_CODE_INVALID',
        '인증 코드가 맞지 않아요. 인증 앱의 최신 코드를 입력해 주세요.',
      )
    twoFactor.mfaPending = false
    loggedIn = true
    return HttpResponse.json({ me: meResponse, returnTo: '/' })
  }),
  http.get(api('/me/2fa'), () =>
    HttpResponse.json({
      enabled: twoFactor.enabled,
      enabledAt: twoFactor.enabledAt,
      // 데모 계정은 관리자지만, 끄기도 해 볼 수 있게 필수로 두지 않음
      required: false,
      recoveryCodesRemaining: [...twoFactor.recovery.values()].filter((u) => !u).length,
    }),
  ),
  http.post(api('/me/2fa/setup'), () => {
    twoFactor.pending = totp.newSecret()
    const label = encodeURIComponent(`반띵:${meResponse.email}`)
    const key = totp.base32(twoFactor.pending)
    return HttpResponse.json({
      otpauthUri: `otpauth://totp/${label}?secret=${key}&issuer=${encodeURIComponent('반띵')}&algorithm=SHA1&digits=6&period=30`,
      manualKey: key.replace(/(.{4})(?!$)/g, '$1 '),
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    })
  }),
  http.post(api('/me/2fa/enable'), async ({ request }) => {
    const { code } = (await request.json()) as { code: string }
    if (!twoFactor.pending)
      return problem(
        400,
        'TWO_FACTOR_SETUP_EXPIRED',
        '설정 시간이 지났어요. 처음부터 다시 해 주세요.',
      )
    if (!(await totp.verify(twoFactor.pending, code, twoFactor.used)))
      return problem(
        400,
        'TWO_FACTOR_CODE_INVALID',
        '인증 코드가 맞지 않아요. 인증 앱의 최신 코드를 입력해 주세요.',
      )
    Object.assign(twoFactor, {
      enabled: true,
      enabledAt: new Date().toISOString(),
      secret: twoFactor.pending,
      pending: null,
    })
    return HttpResponse.json({ codes: issueRecovery() })
  }),
  http.post(api('/me/2fa/disable'), async ({ request }) => {
    const { code } = (await request.json()) as { code: string }
    if (!(await checkSecondFactor(code)))
      return problem(
        400,
        'TWO_FACTOR_CODE_INVALID',
        '인증 코드가 맞지 않아요. 인증 앱의 최신 코드를 입력해 주세요.',
      )
    Object.assign(twoFactor, { enabled: false, enabledAt: null, secret: null })
    twoFactor.recovery.clear()
    return noContent()
  }),
  http.post(api('/me/2fa/recovery-codes'), () => HttpResponse.json({ codes: issueRecovery() })),
  http.post(api('/auth/logout'), () => {
    loggedIn = false
    return noContent()
  }),
  http.post(api('/auth/reauthenticate'), () => noContent()),
  http.get(api('/auth/oauth2/pending'), () => noContent()),
  http.get(api('/terms'), () => HttpResponse.json(terms)),
  http.get(api('/schools/:code/campuses'), () => HttpResponse.json(campuses)),
  http.post(api('/auth/signup/email-verifications'), () => new HttpResponse(null, { status: 202 })),
  http.post(api('/auth/signup/email-verifications/confirm'), async ({ request }) => {
    const { code } = (await request.json()) as { code: string }
    if (code !== '123456')
      return problem(400, 'VERIFICATION_CODE_MISMATCH', '인증번호가 맞지 않아요. (데모: 123456)')
    return HttpResponse.json({
      verificationToken: 'demo',
      expiresInSeconds: 1800,
      schoolCode: 'skku',
      schoolName: '성균관대학교',
    })
  }),
  http.post(api('/auth/signup'), () => {
    loggedIn = true
    return HttpResponse.json(meResponse, { status: 201 })
  }),
  http.post(api('/auth/password-reset/request'), () => new HttpResponse(null, { status: 202 })),
  http.post(api('/auth/password-reset/confirm'), () => noContent()),

  // ---- 내 계정 ----
  http.get(api('/me/sessions'), () =>
    HttpResponse.json([
      {
        id: 'a1',
        userAgent: navigator.userAgent,
        ip: '115.145.0.12',
        loginAt: new Date(Date.now() - 3_600_000).toISOString(),
        lastAccessedAt: new Date().toISOString(),
        current: true,
      },
      {
        id: 'b2',
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
        ip: '211.36.0.7',
        loginAt: new Date(Date.now() - 86_400_000 * 3).toISOString(),
        lastAccessedAt: new Date(Date.now() - 86_400_000).toISOString(),
        current: false,
      },
    ] satisfies S['DeviceSessionResponse'][]),
  ),
  http.delete(api('/me/sessions'), () => noContent()),
  http.delete(api('/me/sessions/:id'), () => noContent()),
  http.get(api('/me/login-methods'), () =>
    HttpResponse.json({
      hasPassword: true,
      linkedProviders: ['KAKAO'],
    } satisfies S['LoginMethodsResponse']),
  ),
  http.delete(api('/me/login-methods/:provider'), () => noContent()),
  http.get(api('/me/payment-methods'), () => HttpResponse.json(methods)),
  http.put(api('/me/payment-methods/:type'), async ({ params, request }) => {
    const { value } = (await request.json()) as S['PaymentMethodRequest']
    const method = { type: params.type as 'KAKAOPAY' | 'TOSS', value, transferUrl: value }
    methods = [...methods.filter((m) => m.type !== method.type), method]
    return HttpResponse.json({ method, sharedWithOthers: false })
  }),
  http.delete(api('/me/payment-methods/:type'), ({ params }) => {
    methods = methods.filter((m) => m.type !== params.type)
    return noContent()
  }),
  http.get(api('/me/blocks'), () => HttpResponse.json([])),
  http.put(api('/me/blocks/:id'), () => noContent()),
  http.delete(api('/me/blocks/:id'), () => noContent()),
  http.put(api('/me/password'), () => noContent()),
  http.post(api('/me/reverify/request'), () => new HttpResponse(null, { status: 202 })),
  http.post(api('/me/reverify/confirm'), () => noContent()),
  http.delete(api('/me'), () =>
    problem(409, 'MEMBER_HAS_ACTIVE_POSTS', '진행 중인 반띵이 있어서 탈퇴할 수 없어요. (데모)'),
  ),

  // ---- 글 ----
  http.get(api('/posts'), ({ request }) => {
    const q = new URL(request.url).searchParams
    const category = q.get('category')
    const list = posts
      .filter((p) => p.summary.status === 'OPEN' && (!category || p.summary.category === category))
      .sort((a, b) =>
        q.get('sort') === 'LATEST'
          ? b.summary.createdAt.localeCompare(a.summary.createdAt)
          : a.summary.deadlineAt.localeCompare(b.summary.deadlineAt),
      )
    return HttpResponse.json(page(list.map((p) => p.summary)))
  }),
  http.get(api('/posts/search'), ({ request }) => {
    const words = (new URL(request.url).searchParams.get('q') ?? '').trim().split(/\s+/)
    const list = posts.filter((p) => words.some((w) => w && (p.summary.title + p.body).includes(w)))
    return HttpResponse.json(page(list.map((p) => p.summary)))
  }),
  http.get(api('/posts/map'), () =>
    HttpResponse.json(posts.filter((p) => p.summary.status === 'OPEN').map((p) => p.summary)),
  ),
  http.get(api('/posts/mine'), ({ request }) => {
    const hosted = new URL(request.url).searchParams.get('role') !== 'JOINED'
    const list = posts.filter((p) =>
      p.participants.some((x) => x.member.id === ME.id && (x.role === 'HOST') === hosted),
    )
    return HttpResponse.json(page(list.map((p) => p.summary)))
  }),
  http.post(api('/posts'), async ({ request }) => {
    const r = (await request.json()) as S['CreatePostRequest']
    await delay(300)
    const id = crypto.randomUUID()
    const d = r.details
    const capacity =
      r.category === 'SUBSCRIPTION' ? d.slots : r.category === 'MEAL' ? d.maxPeople : undefined
    const p: DemoPost = {
      summary: {
        id,
        category: r.category,
        status: 'OPEN',
        title: r.title,
        place: toPlace(r.place),
        author: ME,
        createdAt: new Date().toISOString(),
        deadlineAt: r.deadlineAt,
        participantCount: 1,
        capacity,
        currentAmount: 0,
        currentQuantity: 0,
        details:
          r.category === 'SUBSCRIPTION' && d.monthlyPrice && d.slots
            ? { ...d, sharePerPerson: Math.ceil(d.monthlyPrice / d.slots) }
            : d,
      },
      body: r.body,
      images: images(r.imageKeys),
      participants: [
        {
          member: ME,
          role: 'HOST',
          amount: r.hostEntry.amount ?? null,
          quantity: r.hostEntry.quantity ?? null,
          option: r.hostEntry.option ?? null,
          paymentState: 'CONFIRMED',
          reconfirmPending: false,
          joinedAt: new Date().toISOString(),
        },
      ],
    }
    p.summary.thumbnail = p.images[0]
    recount(p)
    posts.unshift(p)
    messages.set(id, [])
    system(id, `${ME.nickname}님이 반띵을 열었어요.`)
    return HttpResponse.json({ id }, { status: 201 })
  }),
  http.get(api('/posts/:id'), ({ params }) => {
    const p = find(params.id as string)
    return p ? HttpResponse.json(detail(p)) : problem(404, 'POST_NOT_FOUND', '글을 찾을 수 없어요.')
  }),
  http.put(api('/posts/:id'), async ({ params, request }) => {
    const p = find(params.id as string)!
    const r = (await request.json()) as S['UpdatePostRequest']
    Object.assign(p.summary, { title: r.title, place: toPlace(r.place), deadlineAt: r.deadlineAt })
    p.summary.details = { ...p.summary.details, ...r.details }
    p.body = r.body
    if (r.imageKeys) {
      const old = new Map(p.images.map((i) => [i.key, i]))
      p.images = r.imageKeys.map((k) => old.get(k) ?? images([k])[0])
      p.summary.thumbnail = p.images[0]
    }
    return noContent()
  }),
  http.post(api('/posts/:id/cancel'), ({ params }) => {
    const p = find(params.id as string)!
    p.summary.status = 'CANCELLED'
    system(p.summary.id, '방장이 반띵을 취소했어요.')
    return noContent()
  }),
  http.post(api('/posts/:id/close'), ({ params }) => {
    const p = find(params.id as string)!
    p.summary.status = 'CLOSED'
    p.paymentDueAt = new Date(Date.now() + 30 * 60_000).toISOString()
    const fee = p.summary.details.deliveryFee
    const share = fee ? Math.ceil(fee / p.participants.length) : 0
    const unit = p.summary.details.unitPrice ?? 0
    const monthly = p.summary.details.sharePerPerson ?? 0
    for (const x of p.participants) {
      x.owedAmount =
        p.summary.category === 'DELIVERY'
          ? (x.amount ?? 0) + share
          : p.summary.category === 'GROUPBUY'
            ? (x.quantity ?? 0) * unit
            : monthly
      if (x.role === 'HOST') x.paymentState = 'CONFIRMED'
    }
    system(p.summary.id, '모집이 마감됐어요. 방장 송금 수단으로 금액을 보내 주세요.')
    return noContent()
  }),
  http.post(api('/posts/:id/complete'), ({ params }) => {
    const p = find(params.id as string)!
    if (p.participants.some((x) => x.paymentState !== 'CONFIRMED'))
      return problem(
        409,
        'PAYMENT_NOT_ALL_CONFIRMED',
        '모든 참여자의 입금을 확인해야 완료할 수 있어요.',
      )
    p.summary.status = 'DONE'
    system(p.summary.id, '반띵이 완료됐어요. 서로 후기를 남겨 보세요.')
    return noContent()
  }),
  http.post(api('/posts/:id/participation'), async ({ params, request }) => {
    const p = find(params.id as string)!
    const r = (await request.json()) as S['JoinRequest']
    if (p.participants.some((x) => x.member.id === ME.id))
      return problem(409, 'PARTICIPATION_ALREADY_JOINED', '이미 참여한 반띵이에요.')
    if (p.summary.capacity && p.participants.length >= p.summary.capacity)
      return problem(409, 'POST_FULL', '자리가 다 찼어요.')
    p.participants.push({
      member: ME,
      role: 'MEMBER',
      amount: r.amount ?? null,
      quantity: r.quantity ?? null,
      option: r.option ?? null,
      paymentState: 'UNPAID',
      reconfirmPending: false,
      joinedAt: new Date().toISOString(),
    })
    recount(p)
    system(p.summary.id, `${ME.nickname}님이 참여했어요.`)
    return noContent()
  }),
  http.patch(api('/posts/:id/participation'), async ({ params, request }) => {
    const p = find(params.id as string)!
    const r = (await request.json()) as S['JoinRequest']
    Object.assign(
      p.participants.find((x) => x.member.id === ME.id)!,
      r,
    )
    recount(p)
    return noContent()
  }),
  http.delete(api('/posts/:id/participation'), ({ params }) => {
    const p = find(params.id as string)!
    p.participants = p.participants.filter((x) => x.member.id !== ME.id)
    recount(p)
    system(p.summary.id, `${ME.nickname}님이 나갔어요.`)
    return noContent()
  }),
  http.post(api('/posts/:id/participation/reconfirm'), () => noContent()),
  http.put(api('/posts/:id/participation/sent'), ({ params }) => {
    const p = find(params.id as string)!
    const mine = p.participants.find((x) => x.member.id === ME.id)!
    mine.paymentState = 'SENT'
    system(p.summary.id, `${ME.nickname}님이 송금했다고 표시했어요.`)
    // 데모 전용: 방장이 통장을 확인하는 척 — 4초 뒤 "받았어요" (완료 화면을 보여주려고)
    setTimeout(() => {
      if (mine.paymentState !== 'SENT') return
      mine.paymentState = 'CONFIRMED'
      system(p.summary.id, '방장이 입금을 확인했어요.')
      notifications.unshift(
        n('PAYMENT_CONFIRMED', `${p.summary.title} 방장이 입금을 확인했어요.`, p, false, 0),
      )
    }, 4000)
    return noContent()
  }),
  http.post(api('/posts/:id/participants/:mid/not-received'), ({ params }) => {
    const p = find(params.id as string)!
    const x = p.participants.find((y) => y.member.id === params.mid)!
    if (x.paymentState !== 'SENT')
      return problem(409, 'POST_INVALID_STATE', '지금 상태에서는 할 수 없어요.')
    x.paymentState = 'UNPAID'
    system(p.summary.id, "방장이 통장에서 입금을 찾지 못해 '송금 전'으로 되돌렸어요.")
    return noContent()
  }),
  http.delete(api('/posts/:id/participation/sent'), ({ params }) => {
    find(params.id as string)!.participants.find((x) => x.member.id === ME.id)!.paymentState =
      'UNPAID'
    return noContent()
  }),
  http.put(api('/posts/:id/participants/:mid/confirmed'), ({ params }) => {
    const p = find(params.id as string)!
    const x = p.participants.find((y) => y.member.id === params.mid)!
    x.paymentState = 'CONFIRMED'
    system(p.summary.id, `방장이 ${x.member.nickname}님 입금을 확인했어요.`)
    return noContent()
  }),
  http.delete(api('/posts/:id/participants/:mid/confirmed'), ({ params }) => {
    find(params.id as string)!.participants.find((y) => y.member.id === params.mid)!.paymentState =
      'SENT'
    return noContent()
  }),
  http.post(api('/posts/:id/participants/:mid/remove'), ({ params }) => {
    const p = find(params.id as string)!
    p.participants = p.participants.filter((x) => x.member.id !== params.mid)
    recount(p)
    return noContent()
  }),

  // ---- 채팅 ----
  http.get(api('/posts/:id/messages'), ({ params }) =>
    HttpResponse.json(page([...(messages.get(params.id as string) ?? [])].reverse())),
  ),
  http.post(api('/posts/:id/messages'), async ({ params, request }) => {
    const body = (await request.json()) as { content: string; clientMessageId?: string }
    const m: S['ChatMessage'] = {
      id: ++msgSeq,
      type: 'TEXT',
      sender: ME,
      content: body.content,
      clientMessageId: body.clientMessageId ?? null,
      createdAt: new Date().toISOString(),
    }
    messages.get(params.id as string)?.push(m)
    return HttpResponse.json(m, { status: 201 })
  }),
  http.get(api('/posts/:id/messages/state'), ({ params }) => {
    const list = messages.get(params.id as string) ?? []
    return HttpResponse.json({ unreadCount: 0, lastReadMessageId: list.at(-1)?.id ?? 0 })
  }),
  http.put(api('/posts/:id/messages/read'), async ({ params, request }) => {
    const { lastReadMessageId } = (await request.json()) as { lastReadMessageId: number }
    lastRead.set(
      params.id as string,
      Math.max(lastRead.get(params.id as string) ?? 0, lastReadMessageId),
    )
    return noContent()
  }),
  http.get(api('/chats'), () => {
    const rooms = posts
      .filter(
        (p) =>
          p.summary.status !== 'CANCELLED' && p.participants.some((x) => x.member.id === ME.id),
      )
      .map((p) => {
        const list = messages.get(p.summary.id) ?? []
        const read = lastRead.get(p.summary.id) ?? 0
        return {
          post: p.summary,
          lastMessage: list.at(-1) ?? null,
          unreadCount: list.filter((m) => m.id > read && m.sender?.id !== ME.id).length,
        }
      })
      .sort((a, b) =>
        (b.lastMessage?.createdAt ?? b.post.createdAt).localeCompare(
          a.lastMessage?.createdAt ?? a.post.createdAt,
        ),
      )
    return HttpResponse.json(rooms)
  }),

  // ---- 후기·프로필 ----
  http.get(api('/posts/:id/review-targets'), ({ params }) => {
    const p = find(params.id as string)!
    return HttpResponse.json(
      p.participants
        .filter((x) => x.member.id !== ME.id)
        .map((x) => ({ member: x.member, written: false })),
    )
  }),
  http.post(api('/posts/:id/reviews'), () => new HttpResponse(null, { status: 201 })),
  http.get(api('/members/:id'), ({ params }) => {
    const m = MEMBERS.find((x) => x.id === params.id) ?? ME
    return HttpResponse.json({ ...m, campusShortName: '율전', ...stats(m.id), blockedByMe: false })
  }),
  http.get(api('/members/:id/reviews'), () =>
    HttpResponse.json(
      page([
        {
          id: 1,
          reviewer: MEMBERS[3],
          rating: 5,
          comment: '송금 확인이 엄청 빨라요',
          tags: ['FAST_PAYMENT', 'CLEAR_NOTICE'],
          createdAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
        },
        {
          id: 2,
          reviewer: MEMBERS[4],
          rating: 4,
          comment: '시간 약속 잘 지켜요',
          tags: ['ON_TIME'],
          reply: '감사합니다!',
          createdAt: new Date(Date.now() - 86_400_000 * 9).toISOString(),
        },
      ] satisfies S['Review'][]),
    ),
  ),
  http.post(api('/reviews/:id/reply'), () => noContent()),
  http.post(api('/reports'), () => new HttpResponse(null, { status: 201 })),
  http.get(api('/banners'), () => HttpResponse.json([])),

  // ---- 알림 ----
  http.get(api('/notifications'), () => HttpResponse.json(page(notifications))),
  http.get(api('/notifications/unread-count'), () =>
    HttpResponse.json({ count: notifications.filter((x) => !x.read).length }),
  ),
  http.put(api('/notifications/:id/read'), ({ params }) => {
    const x = notifications.find((y) => y.id === Number(params.id))
    if (x) x.read = true
    return noContent()
  }),
  http.post(api('/notifications/read-all'), () => {
    notifications.forEach((x) => (x.read = true))
    return noContent()
  }),
  http.get(api('/notifications/settings'), () =>
    HttpResponse.json(
      (
        [
          'POST_JOINED',
          'POST_LEFT',
          'PAYMENT_REQUESTED',
          'PAYMENT_SENT',
          'PAYMENT_CONFIRMED',
          'PAYMENT_NOT_RECEIVED',
          'PAYMENT_OVERDUE',
          'RECONFIRM_REQUESTED',
          'POST_CANCELLED',
          'POST_COMPLETED',
          'REVIEW_RECEIVED',
          'SANCTIONED',
        ] as const
      ).map((type) => ({
        type,
        enabled: true,
        locked:
          type === 'SANCTIONED' || type === 'PAYMENT_REQUESTED' || type === 'PAYMENT_NOT_RECEIVED',
      })),
    ),
  ),
  http.put(api('/notifications/settings'), () => noContent()),

  // ---- 사진 업로드: 스토리지 대신 브라우저 메모리에 둠 ----
  http.post(api('/uploads/post-images'), async ({ request }) => {
    const r = (await request.json()) as S['ImageUploadRequest']
    const key = `posts/demo/${crypto.randomUUID()}.${r.contentType.split('/')[1]}`
    return HttpResponse.json({
      key,
      uploadUrl: `https://demo-storage.invalid/${key}`,
      expiresAt: new Date(Date.now() + 300_000).toISOString(),
    })
  }),
  http.put('https://demo-storage.invalid/*', async ({ request }) => {
    const key = new URL(request.url).pathname.slice(1)
    uploads.set(key, URL.createObjectURL(await request.blob()))
    await delay(400)
    return new HttpResponse(null, { status: 200 })
  }),

  // ---- 관리자 ----
  http.post('*/api/admin/totp/verify', async ({ request }) => {
    const { code } = (await request.json()) as { code: string }
    if (!twoFactor.enabled || !twoFactor.secret)
      return problem(403, 'ADMIN_TOTP_REQUIRED', '설정 > 보안에서 2단계 인증을 먼저 켜 주세요.')
    if (!(await totp.verify(twoFactor.secret, code, twoFactor.used)))
      return problem(400, 'ADMIN_TOTP_INVALID', 'OTP 코드가 맞지 않아요.')
    otpPassed = true
    return noContent()
  }),
  http.get('*/api/admin/reports', () =>
    otpPassed
      ? HttpResponse.json({
          items: [
            {
              id: 7,
              reporter: MEMBERS[4],
              targetType: 'POST',
              targetId: 6,
              targetMember: MEMBERS[2],
              reason: 'UNPAID',
              detail: '마감 후 송금했는데 물건을 안 줘요',
              snapshot: { title: posts[5].summary.title },
              status: 'OPEN',
              sameTargetOpenCount: 2,
              createdAt: new Date(Date.now() - 7_200_000).toISOString(),
            },
          ] satisfies S['AdminReport'][],
          page: 0,
          size: 30,
          total: 1,
        })
      : problem(403, 'ADMIN_TOTP_REQUIRED', 'OTP 인증이 필요해요.'),
  ),
  http.post('*/api/admin/reports/:id/resolve', () => noContent()),
]
