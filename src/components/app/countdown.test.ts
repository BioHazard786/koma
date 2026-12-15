import { describe, expect, it } from 'vitest'
import { formatCountdown } from './countdown'

describe('formatCountdown', () => {
  it('formats ranges', () => {
    expect(formatCountdown(0)).toBe('aired')
    expect(formatCountdown(65)).toBe('00h 01m 05s')
    expect(formatCountdown(2 * 86400 + 3 * 3600 + 11 * 60 + 5)).toBe('2d 03h 11m')
  })
})
