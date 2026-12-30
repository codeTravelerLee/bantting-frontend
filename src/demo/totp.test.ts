import { describe, expect, it } from 'vitest'
import { base32, code } from './totp'

// 백엔드 TotpTest와 같은 RFC 6238 벡터 — 데모와 서버가 같은 코드를 만듦
const secret = new TextEncoder().encode('12345678901234567890') as Uint8Array<ArrayBuffer>

describe('데모 TOTP', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1234567890, '005924'],
    [20000000000, '353130'],
  ])('RFC 6238: %i초 → %s', async (t, expected) => {
    expect(await code(secret, Math.floor(t / 30))).toBe(expected)
  })

  it('base32', () => {
    expect(base32(secret)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
  })
})
