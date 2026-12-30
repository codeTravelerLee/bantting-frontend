/** 데모 전용: 브라우저에서 진짜 TOTP(RFC 6238) 계산 — 실제 인증 앱으로 찍어서 써 볼 수 있게 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function newSecret(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(20))
}

export function base32(bytes: Uint8Array) {
  let out = ''
  let buffer = 0
  let bits = 0
  for (const b of bytes) {
    buffer = (buffer << 8) | b
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(buffer >> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(buffer << (5 - bits)) & 31]
  return out
}

export async function code(secret: Uint8Array<ArrayBuffer>, step: number) {
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, [
    'sign',
  ])
  const msg = new ArrayBuffer(8)
  new DataView(msg).setBigUint64(0, BigInt(step))
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg))
  const o = h[h.length - 1]! & 0x0f
  const bin = ((h[o]! & 0x7f) << 24) | (h[o + 1]! << 16) | (h[o + 2]! << 8) | h[o + 3]!
  return String(bin % 1_000_000).padStart(6, '0')
}

/** ±30초 허용. 같은 칸은 한 번만 (used에 기록) */
export async function verify(secret: Uint8Array<ArrayBuffer>, input: string, used: Set<number>) {
  if (!/^\d{6}$/.test(input)) return false
  const now = Math.floor(Date.now() / 1000 / 30)
  for (let s = now - 1; s <= now + 1; s++) {
    if ((await code(secret, s)) === input && !used.has(s)) {
      used.add(s)
      return true
    }
  }
  return false
}

export function recoveryCodes() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 10 }, () => {
    const r = crypto.getRandomValues(new Uint8Array(10))
    const s = Array.from(r, (b) => abc[b % abc.length]).join('')
    return `${s.slice(0, 5)}-${s.slice(5)}`
  })
}

export const normalizeRecovery = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')
