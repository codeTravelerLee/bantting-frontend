export interface User {
  id: string
  nickname: string
  email: string
  schoolId: string
  campusId: string
  /** 완료한 반띵 수 */
  completedCount: number
  /** 받은 후기 수 */
  reviewCount: number
  /** 좋은 후기 비율 (0~100) */
  goodReviewRate: number
  /** 카카오페이 '내 송금코드' 링크 (https://qr.kakaopay.com/...). 방장이 송금을 받을 때 씀. */
  kakaoPayLink?: string
}
