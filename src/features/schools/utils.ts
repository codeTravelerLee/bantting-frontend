import { SCHOOLS } from './constants'
import type { Campus, School } from './types'

export function getEmailDomain(email: string) {
  const at = email.lastIndexOf('@')
  return at === -1
    ? ''
    : email
        .slice(at + 1)
        .trim()
        .toLowerCase()
}

/** 이메일 도메인으로 지원 학교를 찾음. 없으면 undefined. */
export function findSchoolByEmail(email: string): School | undefined {
  const domain = getEmailDomain(email)
  if (!domain) return undefined
  return SCHOOLS.find((school) => school.emailDomains.includes(domain))
}

export function getSchool(schoolId: string): School {
  const school = SCHOOLS.find(({ id }) => id === schoolId)
  if (!school) throw new Error(`Unknown school: ${schoolId}`)
  return school
}

export function getCampus(schoolId: string, campusId: string): Campus {
  const campus = getSchool(schoolId).campuses.find(({ id }) => id === campusId)
  if (!campus) throw new Error(`Unknown campus: ${schoolId}/${campusId}`)
  return campus
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}
