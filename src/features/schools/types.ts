export interface Campus {
  id: string
  name: string
  /** 학생들이 부르는 짧은 이름 (예: 명륜, 율전) */
  shortName: string
  /** 수령·만남 장소로 자주 쓰는 곳 */
  meetingPlaces: string[]
}

/**
 * 학교 단위 설정. 새 학교를 열 때는 SCHOOLS에 한 항목만 추가하면 됨.
 * 모든 게시글·사용자는 schoolId로 격리됨.
 */
export interface School {
  id: string
  name: string
  shortName: string
  /** 인증에 허용할 학교 이메일 도메인 */
  emailDomains: string[]
  campuses: Campus[]
}
