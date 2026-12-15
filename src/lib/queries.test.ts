import { describe, expect, it } from 'vitest'
import { effectiveSort } from './queries'

describe('effectiveSort', () => {
  it('defaults to relevance only while searching', () => {
    expect(effectiveSort(undefined, 'frieren')).toBe('SEARCH_MATCH')
    expect(effectiveSort(undefined, undefined)).toBe('POPULARITY_DESC')
    expect(effectiveSort(undefined, '')).toBe('POPULARITY_DESC')
  })
  it('keeps an explicit sort, but drops relevance without search text', () => {
    expect(effectiveSort('SCORE_DESC', 'frieren')).toBe('SCORE_DESC')
    expect(effectiveSort('SCORE_DESC', undefined)).toBe('SCORE_DESC')
    expect(effectiveSort('SEARCH_MATCH', undefined)).toBe('POPULARITY_DESC')
  })
})
