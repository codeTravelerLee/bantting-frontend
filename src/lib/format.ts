const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function formatWon(value: number) {
  return `${value.toLocaleString('ko-KR')}원`
}

/** 마감까지 남은 시간: "23분 남음", "2시간 남음", "3일 남음", "마감" */
export function formatRemaining(iso: string, now = Date.now()) {
  const diff = new Date(iso).getTime() - now
  if (diff <= 0) return '마감'
  if (diff < HOUR) return `${Math.max(1, Math.floor(diff / MINUTE))}분 남음`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 남음`
  return `${Math.floor(diff / DAY)}일 남음`
}

/** 지난 시간: "방금 전", "5분 전", "3시간 전", "2일 전" */
export function formatRelative(iso: string, now = Date.now()) {
  const diff = now - new Date(iso).getTime()
  if (diff < MINUTE) return '방금 전'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`
  return `${Math.floor(diff / DAY)}일 전`
}

const clockFormatter = new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' })
const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatClock(iso: string) {
  return clockFormatter.format(new Date(iso))
}

export function formatDateTime(iso: string) {
  return dateTimeFormatter.format(new Date(iso))
}

/** 별점 평균: 소수 첫째 자리까지 (4.666… → "4.7"). 후기가 없으면 "-" */
export const formatRating = (value: number | null | undefined) =>
  value == null ? '-' : (Math.round(value * 10) / 10).toFixed(1)
