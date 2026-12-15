import { describe, expect, it } from 'vitest'
import {
  compactNumber,
  fuzzyDate,
  hasPrequel,
  label,
  plainText,
  rankingLabel,
  sequelIds,
  sfx,
} from './media'

const rel = (relationType: string, id = 1) => ({
  relations: { edges: [{ relationType, node: { id, type: 'ANIME' } }] },
})

describe('media helpers', () => {
  it('strips html', () => {
    expect(plainText('A<br>B <i>c</i> &amp; d')).toBe('A\nB c & d')
    expect(plainText(null)).toBe('')
    // AniList sends "<br>\n" pairs; they must not stack into blank gaps.
    expect(plainText('A<br><br>\n<br>\nB')).toBe('A\n\nB')
  })
  it('reads relations', () => {
    expect(hasPrequel(rel('PREQUEL'))).toBe(true)
    expect(hasPrequel(rel('SEQUEL'))).toBe(false)
    expect(sequelIds(rel('SEQUEL', 7))).toEqual([7])
    expect(sfx({ ...rel('PREQUEL'), status: 'FINISHED' })).toBe('SEQUEL!')
    expect(sfx({ ...rel('SEQUEL'), status: 'NOT_YET_RELEASED' })).toBe('NEW!')
    expect(sfx({ ...rel('SEQUEL'), status: 'FINISHED' })).toBe(null)
  })
  it('labels formats', () => {
    expect(label('TV_SHORT')).toBe('TV Short')
    expect(label('OVA')).toBe('OVA')
    expect(label('MOVIE')).toBe('Movie')
  })
  it('formats partial dates, numbers and rankings', () => {
    expect(fuzzyDate({ year: 2023, month: 9, day: 29 })).toBe('Sep 29, 2023')
    expect(fuzzyDate({ year: 2023, month: 9, day: null })).toBe('Sep 2023')
    expect(fuzzyDate({ year: 2023, month: null, day: null })).toBe('2023')
    expect(fuzzyDate({ year: null, month: null, day: null })).toBe(null)
    expect(compactNumber(508035)).toBe('508K')
    const r = { rank: 3, context: 'most popular', year: 2023, season: 'FALL' }
    expect(rankingLabel(r)).toBe('#3 Most popular Fall 2023')
    expect(rankingLabel({ ...r, year: null, season: null })).toBe('#3 Most popular')
  })
})
