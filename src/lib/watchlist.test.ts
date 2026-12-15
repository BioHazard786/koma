import { describe, expect, it } from 'vitest'
import { mergeItems, parseWatchlist, toggleItem } from './watchlist'

describe('watchlist', () => {
  it('adds then removes', () => {
    const a = toggleItem([], 1, 100)
    expect(a).toEqual([{ id: 1, addedAt: 100 }])
    expect(toggleItem(a, 1)).toEqual([])
  })

  it('survives corrupt storage', () => {
    expect(parseWatchlist('{nope')).toEqual([])
    expect(parseWatchlist('{"a":1}')).toEqual([])
    expect(parseWatchlist(null)).toEqual([])
    expect(parseWatchlist('[{"id":1,"addedAt":2},{"id":"x"}]')).toEqual([{ id: 1, addedAt: 2 }])
  })

  it('merges without duplicates, keeping the earlier addedAt', () => {
    const a = [
      { id: 1, addedAt: 50 },
      { id: 2, addedAt: 10 },
    ]
    const b = [
      { id: 1, addedAt: 20 },
      { id: 3, addedAt: 30 },
    ]
    expect(mergeItems(a, b)).toEqual([
      { id: 1, addedAt: 20 },
      { id: 2, addedAt: 10 },
      { id: 3, addedAt: 30 },
    ])
  })
})
