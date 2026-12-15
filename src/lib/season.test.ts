import { describe, expect, it } from 'vitest'
import { currentSeason, nextSeason, prevSeason, seasonStart } from './season'

describe('season', () => {
  it('maps months, rolling December into next winter', () => {
    expect(currentSeason(new Date(2026, 11, 15))).toEqual({ season: 'WINTER', year: 2027 })
    expect(currentSeason(new Date(2027, 0, 1))).toEqual({ season: 'WINTER', year: 2027 })
    expect(currentSeason(new Date(2027, 1, 28))).toEqual({ season: 'WINTER', year: 2027 })
    expect(currentSeason(new Date(2027, 2, 1))).toEqual({ season: 'SPRING', year: 2027 })
    expect(currentSeason(new Date(2027, 5, 1))).toEqual({ season: 'SUMMER', year: 2027 })
    expect(currentSeason(new Date(2027, 8, 1))).toEqual({ season: 'FALL', year: 2027 })
    expect(currentSeason(new Date(2027, 10, 30))).toEqual({ season: 'FALL', year: 2027 })
  })

  it('rolls the year at the boundaries', () => {
    expect(nextSeason({ season: 'FALL', year: 2026 })).toEqual({ season: 'WINTER', year: 2027 })
    expect(prevSeason({ season: 'WINTER', year: 2027 })).toEqual({ season: 'FALL', year: 2026 })
    expect(nextSeason({ season: 'WINTER', year: 2027 })).toEqual({ season: 'SPRING', year: 2027 })
  })

  it('computes season start dates', () => {
    expect(seasonStart({ season: 'WINTER', year: 2027 })).toBe(20261201)
    expect(seasonStart({ season: 'FALL', year: 2026 })).toBe(20260901)
  })
})
