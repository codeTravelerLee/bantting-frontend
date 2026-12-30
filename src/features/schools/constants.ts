import type { School } from './types'

export const SCHOOLS: School[] = [
  {
    id: 'skku',
    name: '성균관대학교',
    shortName: '성대',
    emailDomains: ['skku.edu', 'g.skku.edu'],
    campuses: [
      {
        id: 'hssc',
        name: '인문사회과학캠퍼스',
        shortName: '명륜',
        meetingPlaces: ['정문', '600주년기념관 앞', '경영관 앞', '법학관 앞', '학생회관 앞'],
      },
      {
        id: 'nsc',
        name: '자연과학캠퍼스',
        shortName: '율전',
        meetingPlaces: [
          '정문',
          '삼성학술정보관 앞',
          '제2공학관 앞',
          '기숙사 인관 앞',
          '학생회관 앞',
        ],
      },
    ],
  },
]
