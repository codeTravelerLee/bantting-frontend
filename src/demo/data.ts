import type { components } from '@/lib/api/schema'

type S = components['schemas']
export type DemoPost = {
  summary: S['PostSummary']
  body: string
  images: S['Image'][]
  participants: S['Participant'][]
  paymentDueAt?: string | null
}

const now = Date.now()
const min = (m: number) => new Date(now + m * 60_000).toISOString()

export const ME: S['MemberSummary'] = {
  id: '019a0000-0000-7000-8000-000000000001',
  nickname: '율전새내기',
}
const HOST_A: S['MemberSummary'] = {
  id: '019a0000-0000-7000-8000-000000000002',
  nickname: '자과캠치킨러',
}
const HOST_B: S['MemberSummary'] = {
  id: '019a0000-0000-7000-8000-000000000003',
  nickname: '명륜자취생',
}
const HOST_C: S['MemberSummary'] = {
  id: '019a0000-0000-7000-8000-000000000004',
  nickname: '과잠장인',
}
const HOST_D: S['MemberSummary'] = {
  id: '019a0000-0000-7000-8000-000000000005',
  nickname: '혼밥탈출',
}
export const MEMBERS = [ME, HOST_A, HOST_B, HOST_C, HOST_D]

export const meResponse: S['MemberResponse'] = {
  ...ME,
  email: 'demo@skku.edu',
  role: 'ADMIN',
  school: {
    schoolCode: 'skku',
    schoolName: '성균관대학교',
    campusCode: 'nsc',
    campusShortName: '율전',
  },
  reverifyRequired: false,
}

export const campuses: S['CampusResponse'][] = [
  {
    code: 'nsc',
    name: '자연과학캠퍼스',
    shortName: '율전',
    centerLat: 37.2939,
    centerLng: 126.9748,
    meetingPlaces: [
      { id: 1, name: '정문', lat: 37.2913, lng: 126.9742 },
      { id: 2, name: '학생회관 앞', lat: 37.2945, lng: 126.9757 },
      { id: 3, name: '기숙사 인관 입구', lat: 37.2963, lng: 126.9712 },
    ],
  },
  {
    code: 'hssc',
    name: '인문사회과학캠퍼스',
    shortName: '명륜',
    centerLat: 37.5874,
    centerLng: 126.993,
    meetingPlaces: [{ id: 4, name: '정문', lat: 37.5874, lng: 126.993 }],
  },
]

export const terms: S['TermsResponse'][] = [
  { id: 1, type: 'SERVICE', version: '2026-12-01', contentUrl: '#', required: true },
  { id: 2, type: 'PRIVACY_COLLECTION', version: '2026-12-01', contentUrl: '#', required: true },
  {
    id: 3,
    type: 'RETENTION_AFTER_WITHDRAWAL',
    version: '2026-12-01',
    contentUrl: '#',
    required: true,
  },
  { id: 4, type: 'GENDER_OPTIONAL', version: '2026-12-01', contentUrl: '#', required: false },
]

/** 사진 대신 쓰는 그림 (데모 페이지는 외부 이미지를 못 불러옴) */
function picture(label: string, from: string, to: string): S['Image'] {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="620" cy="140" r="90" fill="#fff" opacity=".18"/><circle cx="180" cy="470" r="140" fill="#fff" opacity=".12"/><text x="400" y="320" font-family="sans-serif" font-size="64" font-weight="700" fill="#fff" text-anchor="middle">${label}</text></svg>`
  return {
    key: `demo/${label}`,
    url: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width: 800,
    height: 600,
  }
}

const place = (name: string, lat: number, lng: number): S['PlaceResponse'] => ({
  name,
  lat,
  lng,
  source: 'CAMPUS_PRESET',
})

const join = (
  member: S['MemberSummary'],
  role: 'HOST' | 'MEMBER',
  extra: Partial<S['Participant']> = {},
): S['Participant'] => ({
  member,
  role,
  paymentState: 'UNPAID',
  reconfirmPending: false,
  joinedAt: min(-30),
  ...extra,
})

function post(
  id: number,
  p: Omit<
    S['PostSummary'],
    'id' | 'createdAt' | 'participantCount' | 'currentAmount' | 'currentQuantity'
  >,
  rest: Omit<DemoPost, 'summary'>,
): DemoPost {
  const amount = rest.participants.reduce((s, x) => s + (x.amount ?? 0), 0)
  const quantity = rest.participants.reduce((s, x) => s + (x.quantity ?? 0), 0)
  return {
    summary: {
      id: `019a0000-0000-7000-9000-${String(id).padStart(12, '0')}`,
      createdAt: min(-60 - id * 7),
      participantCount: rest.participants.length,
      currentAmount: amount,
      currentQuantity: quantity,
      thumbnail: rest.images[0],
      ...p,
    },
    ...rest,
  }
}

export const posts: DemoPost[] = [
  post(
    1,
    {
      category: 'DELIVERY',
      status: 'OPEN',
      title: 'BBQ 황올 같이 시켜요 (인관 앞)',
      place: place('기숙사 인관 입구', 37.2963, 126.9712),
      author: HOST_A,
      deadlineAt: min(25),
      details: { storeName: 'BBQ 성대점', minOrderAmount: 25000, deliveryFee: 4000 },
    },
    {
      body: '황금올리브 반반 시킬 건데 최소주문 맞춰 주실 분!\n음료는 각자 담아 주세요.',
      images: [picture('황금올리브', '#ff8a3d', '#e2541b')],
      participants: [
        join(HOST_A, 'HOST', { amount: 13000 }),
        join(HOST_D, 'MEMBER', { amount: 6500 }),
      ],
    },
  ),
  post(
    2,
    {
      category: 'SUBSCRIPTION',
      status: 'OPEN',
      title: '유튜브 프리미엄 가족 2자리',
      place: place('학생회관 앞', 37.2945, 126.9757),
      author: HOST_B,
      deadlineAt: min(60 * 30),
      capacity: 6,
      details: {
        serviceName: '유튜브 프리미엄',
        planName: '가족 요금제',
        monthlyPrice: 23900,
        slots: 6,
        sharePerPerson: 3984,
      },
    },
    {
      body: '공식 가족 요금제예요. 같은 주소지 인증은 제가 처리해요. 매달 1일에 송금 부탁드려요.',
      images: [],
      participants: [
        join(HOST_B, 'HOST'),
        join(HOST_A, 'MEMBER'),
        join(HOST_C, 'MEMBER'),
        join(HOST_D, 'MEMBER'),
      ],
    },
  ),
  post(
    3,
    {
      category: 'GROUPBUY',
      status: 'OPEN',
      title: '소프트웨어학과 과잠 단체 주문',
      place: place('정문', 37.2913, 126.9742),
      author: HOST_C,
      deadlineAt: min(60 * 72),
      details: {
        kind: 'APPAREL',
        productName: '26학번 과잠 (네이비)',
        unitPrice: 58000,
        targetQuantity: 30,
        options: ['S', 'M', 'L', 'XL'],
      },
    },
    {
      body: '30벌 모이면 단가 58,000원 확정! 사이즈표는 사진 참고.',
      images: [
        picture('과잠 앞면', '#24306b', '#3e58c9'),
        picture('사이즈표', '#3e58c9', '#7d93f0'),
      ],
      participants: [
        join(HOST_C, 'HOST', { quantity: 1, option: 'L' }),
        join(HOST_A, 'MEMBER', { quantity: 2, option: 'M' }),
        join(HOST_B, 'MEMBER', { quantity: 1, option: 'XL' }),
        join(ME, 'MEMBER', { quantity: 1, option: 'M' }),
      ],
    },
  ),
  post(
    4,
    {
      category: 'MEAL',
      status: 'OPEN',
      title: '저녁 마라탕 같이 먹어요',
      place: place('율전 마라공방', 37.2998, 126.9721),
      author: HOST_D,
      deadlineAt: min(90),
      capacity: 4,
      details: { menu: '마라탕', mealAt: min(150), maxPeople: 4, sameGenderOnly: false },
    },
    {
      body: '혼밥 탈출! 각자 계산해요. 맵기 조절 가능.',
      images: [picture('마라탕', '#c3261b', '#ff6b3d')],
      participants: [join(HOST_D, 'HOST'), join(HOST_B, 'MEMBER')],
    },
  ),
  post(
    5,
    {
      category: 'DELIVERY',
      status: 'CLOSED',
      title: '엽떡 오리지널 반띵',
      place: place('학생회관 앞', 37.2945, 126.9757),
      author: ME,
      deadlineAt: min(-20),
      details: { storeName: '동대문엽기떡볶이 율전점', minOrderAmount: 16000, deliveryFee: 3000 },
    },
    {
      body: '오리지널 + 주먹밥. 송금 확인되면 바로 주문할게요.',
      images: [],
      paymentDueAt: min(15),
      participants: [
        join(ME, 'HOST', { amount: 9000, owedAmount: 10500, paymentState: 'CONFIRMED' }),
        join(HOST_A, 'MEMBER', { amount: 8000, owedAmount: 9500, paymentState: 'SENT' }),
      ],
    },
  ),
  post(
    6,
    {
      category: 'GROUPBUY',
      status: 'OPEN',
      title: '삼다수 2L 24병 나눠요',
      place: place('기숙사 인관 입구', 37.2963, 126.9712),
      author: HOST_B,
      deadlineAt: min(60 * 20),
      details: { kind: 'BULK', productName: '제주 삼다수 2L', unitPrice: 750, targetQuantity: 24 },
    },
    {
      body: '쿠팡 대량 구매. 6병 단위로 나눠요.',
      images: [],
      participants: [
        join(HOST_B, 'HOST', { quantity: 6 }),
        join(HOST_C, 'MEMBER', { quantity: 6 }),
      ],
    },
  ),
]

// 내가 참여자인데 방장이 마감한 글 → 참여자 쪽 정산(송금하기) 화면을 볼 수 있음
posts.push(
  post(
    7,
    {
      category: 'DELIVERY',
      status: 'CLOSED',
      title: '교촌 허니콤보 반띵해요',
      place: place('정문', 37.2913, 126.9742),
      author: HOST_A,
      deadlineAt: min(-5),
      details: { storeName: '교촌치킨 율전점', minOrderAmount: 23000, deliveryFee: 3000 },
    },
    {
      body: '허니콤보 + 웨지감자. 송금 확인되면 바로 주문해요!',
      images: [picture('허니콤보', '#c98a1b', '#8a4b0f')],
      paymentDueAt: min(25),
      participants: [
        join(HOST_A, 'HOST', { amount: 12000, owedAmount: 13000, paymentState: 'CONFIRMED' }),
        join(ME, 'MEMBER', { amount: 11000, owedAmount: 12000 }),
        join(HOST_D, 'MEMBER', { amount: 3000, owedAmount: 4000, paymentState: 'SENT' }),
      ],
    },
  ),
)

export const paymentMethods: S['PaymentMethod'][] = [
  {
    type: 'KAKAOPAY',
    value: 'https://qr.kakaopay.com/demo',
    transferUrl: 'https://qr.kakaopay.com/demo',
  },
]

export const stats = (id: string): S['MemberStats'] => {
  const n = MEMBERS.findIndex((m) => m.id === id) + 1
  return {
    completedCount: 3 + n * 2,
    hostedCount: n,
    reviewCount: 2 + n,
    ratingAverage: 4.6 + (n % 4) / 10,
  }
}
