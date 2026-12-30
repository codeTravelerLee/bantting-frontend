import { describe, expect, it } from 'vitest'
import { formatRating } from './format'

describe('formatRating', () => {
  it('소수 첫째 자리까지만 보여 준다', () => {
    expect(formatRating(4.666666)).toBe('4.7')
    expect(formatRating(4.6999999999)).toBe('4.7')
    expect(formatRating(5)).toBe('5.0')
    expect(formatRating(null)).toBe('-')
  })
})
