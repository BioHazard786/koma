export const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'] as const
export type Season = (typeof SEASONS)[number]
export type SeasonRef = { season: Season; year: number }

// AniList convention: Winter = Dec–Feb, and December belongs to the next year's winter.
export function currentSeason(date = new Date()): SeasonRef {
  const m = date.getMonth() // 0-based
  const year = date.getFullYear()
  if (m === 11) return { season: 'WINTER', year: year + 1 }
  return { season: SEASONS[Math.floor(((m + 1) % 12) / 3)], year }
}

export function nextSeason({ season, year }: SeasonRef): SeasonRef {
  const i = SEASONS.indexOf(season)
  return i === 3 ? { season: 'WINTER', year: year + 1 } : { season: SEASONS[i + 1], year }
}

export function prevSeason({ season, year }: SeasonRef): SeasonRef {
  const i = SEASONS.indexOf(season)
  return i === 0 ? { season: 'FALL', year: year - 1 } : { season: SEASONS[i - 1], year }
}

/** First day of the season as AniList FuzzyDateInt (YYYYMMDD). */
export function seasonStart({ season, year }: SeasonRef): number {
  switch (season) {
    case 'WINTER':
      return (year - 1) * 10000 + 1201
    case 'SPRING':
      return year * 10000 + 301
    case 'SUMMER':
      return year * 10000 + 601
    case 'FALL':
      return year * 10000 + 901
  }
}

export const seasonLabel = ({ season, year }: SeasonRef) =>
  `${season[0]}${season.slice(1).toLowerCase()} ${year}`

export const isSeason = (s: string): s is Season => (SEASONS as readonly string[]).includes(s)

/** Local-midnight unix seconds of the season's first day. */
export function seasonStartUnix(ref: SeasonRef) {
  const d = seasonStart(ref)
  return (
    new Date(Math.floor(d / 10000), Math.floor((d % 10000) / 100) - 1, d % 100).getTime() / 1000
  )
}
