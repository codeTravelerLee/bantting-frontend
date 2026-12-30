/** 목업용 간단한 고유 ID. 실제 서버 연동 시 서버가 발급한 ID로 대체함. */
export function createId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}
