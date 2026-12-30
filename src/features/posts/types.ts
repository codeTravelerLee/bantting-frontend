export type CategoryId = 'delivery' | 'subscription' | 'groupbuy' | 'meal'

/** open: 모집중 → closed: 모집 마감(주문·결제 진행) → done: 반띵 완료 */
export type PostStatus = 'open' | 'closed' | 'done'

export interface Participant {
  userId: string
  joinedAt: string
  /** 배달반띵: 내가 담은 주문 금액 */
  amount?: number
  /** 공구반띵: 신청 수량 */
  quantity?: number
  /** 공구반띵(단체복 등): 선택한 옵션 */
  option?: string
  /** 참여자가 방장에게 송금했다고 표시했는지 (반띵은 돈을 받지 않음) */
  paid: boolean
  /** 방장이 입금을 확인했는지 */
  confirmed: boolean
}

export interface ChatMessage {
  id: string
  /** system 메시지는 userId가 없음 */
  userId?: string
  text: string
  createdAt: string
}

interface BasePost {
  id: string
  schoolId: string
  campusId: string
  authorId: string
  title: string
  body: string
  /** 수령·만남 장소 */
  place: string
  createdAt: string
  deadline: string
  status: PostStatus
  participants: Participant[]
  messages: ChatMessage[]
}

export interface DeliveryDetails {
  storeName: string
  minOrderAmount: number
  deliveryFee: number
}

export interface SubscriptionDetails {
  serviceName: string
  planName: string
  /** 요금제 월 총액 */
  monthlyPrice: number
  /** 방장 포함 총 인원 */
  slots: number
}

export interface GroupBuyDetails {
  kind: 'bulk' | 'apparel'
  productName: string
  unitPrice: number
  targetQuantity: number
  /** 단체복 사이즈 등 선택지 */
  options?: string[]
}

export interface MealDetails {
  menu: string
  mealAt: string
  /** 방장 포함 최대 인원 */
  maxPeople: number
}

export type DeliveryPost = BasePost & { category: 'delivery'; details: DeliveryDetails }
export type SubscriptionPost = BasePost & { category: 'subscription'; details: SubscriptionDetails }
export type GroupBuyPost = BasePost & { category: 'groupbuy'; details: GroupBuyDetails }
export type MealPost = BasePost & { category: 'meal'; details: MealDetails }

export type Post = DeliveryPost | SubscriptionPost | GroupBuyPost | MealPost

/** 참여할 때 입력하는 값 (카테고리별로 필요한 것만 채움) */
export type JoinEntry = Pick<Participant, 'amount' | 'quantity' | 'option'>

type DraftOf<P extends Post> = Pick<
  P,
  'category' | 'details' | 'title' | 'body' | 'place' | 'deadline'
> & {
  /** 방장이 처음 담은 금액·수량·옵션 */
  authorEntry: JoinEntry
}

/** 새 글 작성 시 클라이언트가 채우는 값 (id, 시간, 상태 등은 생성 시 부여) */
export type PostDraft =
  DraftOf<DeliveryPost> | DraftOf<SubscriptionPost> | DraftOf<GroupBuyPost> | DraftOf<MealPost>

export type SortKey = 'deadline' | 'latest'
