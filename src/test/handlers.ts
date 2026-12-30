import { http, HttpResponse } from 'msw'
import type { components } from '@/lib/api/schema'

type Campus = components['schemas']['CampusResponse']
type Terms = components['schemas']['TermsResponse']

export const campusesFixture: Campus[] = [
  {
    code: 'hssc',
    name: '인문사회과학캠퍼스',
    shortName: '명륜',
    centerLat: 37.5874,
    centerLng: 126.993,
    meetingPlaces: [{ id: 1, name: '정문', lat: 37.5874, lng: 126.993 }],
  },
]

export const termsFixture: Terms[] = [
  { id: 1, type: 'SERVICE', version: '2026-12-01', contentUrl: 'https://x/1', required: true },
  {
    id: 2,
    type: 'PRIVACY_COLLECTION',
    version: '2026-12-01',
    contentUrl: 'https://x/2',
    required: true,
  },
  {
    id: 3,
    type: 'RETENTION_AFTER_WITHDRAWAL',
    version: '2026-12-01',
    contentUrl: 'https://x/3',
    required: true,
  },
  {
    id: 4,
    type: 'GENDER_OPTIONAL',
    version: '2026-12-01',
    contentUrl: 'https://x/4',
    required: false,
  },
]

/** 기본 핸들러. 테스트마다 `server.use(...)`로 덮어씀. 응답 타입은 생성된 스키마를 따름. */
export const handlers = [
  // 기본은 로그아웃 상태
  http.get('*/api/v1/me', () =>
    HttpResponse.json({ status: 401, code: 'UNAUTHENTICATED' }, { status: 401 }),
  ),
  http.get('*/api/v1/terms', () => HttpResponse.json(termsFixture)),
  http.get('*/api/v1/schools/:schoolCode/campuses', ({ params }) =>
    params.schoolCode === 'skku'
      ? HttpResponse.json(campusesFixture)
      : HttpResponse.json(
          { status: 404, code: 'SCHOOL_NOT_FOUND', detail: '지원하지 않는 학교예요.' },
          { status: 404 },
        ),
  ),
]
