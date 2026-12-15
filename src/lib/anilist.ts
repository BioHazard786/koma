const ENDPOINT = 'https://graphql.anilist.co'

export class AniListError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly retryAfter?: number,
  ) {
    super(message)
  }
}

/**
 * One GraphQL call. Throws on HTTP/GraphQL errors; 429s carry `retryAfter` (seconds) for Query's retryDelay.
 * Pass `token` only for the signed-in user's own list calls, never for shared public queries.
 */
export async function anilist<T>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ query, variables }),
  })
  if (res.status === 429) {
    throw new AniListError(
      'AniList rate limit hit',
      429,
      Number(res.headers.get('Retry-After')) || 60,
    )
  }
  const json = (await res.json()) as {
    data?: T
    errors?: { message: string }[]
  }
  if (!res.ok || json.errors?.length || !json.data) {
    throw new AniListError(
      json.errors?.map((e) => e.message).join('; ') || res.statusText,
      res.status,
    )
  }
  return json.data
}

// shortcut: hand-typed responses, move to graphql-codegen if queries grow past ~10.
export type FuzzyDate = { year: number | null; month: number | null; day: number | null }

export type MediaCard = {
  id: number
  title: { romaji: string | null; english: string | null; native: string | null }
  coverImage: { large: string; color: string | null }
  format: string | null
  status: string | null
  episodes: number | null
  averageScore: number | null
  genres: string[]
  description: string | null
  isAdult: boolean
  season: string | null
  seasonYear: number | null
  startDate: FuzzyDate
  studios: { nodes: { name: string }[] }
  nextAiringEpisode: { episode: number; airingAt: number } | null
  relations: { edges: { relationType: string; node: { id: number; type: string } }[] }
}

type Person = { id: number; name: { full: string }; image: { medium: string | null } }
type MediaLite = {
  id: number
  title: MediaCard['title']
  coverImage: { large: string }
  format: string | null
}

export type MediaDetail = Omit<MediaCard, 'relations'> & {
  bannerImage: string | null
  duration: number | null
  trailer: { id: string; site: string } | null
  siteUrl: string
  source: string | null
  hashtag: string | null
  synonyms: string[]
  countryOfOrigin: string | null
  meanScore: number | null
  popularity: number | null
  favourites: number | null
  endDate: FuzzyDate
  tags: {
    id: number
    name: string
    rank: number
    category: string
    description: string | null
    isMediaSpoiler: boolean
    isGeneralSpoiler: boolean
  }[]
  rankings: {
    id: number
    rank: number
    type: 'RATED' | 'POPULAR'
    context: string
    year: number | null
    season: string | null
    allTime: boolean | null
  }[]
  stats: {
    scoreDistribution: { score: number; amount: number }[] | null
    statusDistribution: { status: string; amount: number }[] | null
  } | null
  allStudios: { edges: { isMain: boolean; node: { id: number; name: string } }[] }
  characters: {
    pageInfo: { hasNextPage: boolean }
    edges: { role: string; node: Person; voiceActors: Person[] }[]
  }
  staff: { pageInfo: { hasNextPage: boolean }; edges: { role: string; node: Person }[] }
  externalLinks: {
    id: number
    site: string
    url: string
    type: string
    icon: string | null
    color: string | null
  }[]
  streamingEpisodes: { title: string; thumbnail: string; url: string; site: string }[]
  recommendations: {
    nodes: {
      id: number
      rating: number
      mediaRecommendation: (MediaLite & { seasonYear: number | null }) | null
    }[]
  }
  relations: { edges: { relationType: string; node: MediaLite & { type: string } }[] }
}

export type AiringSlot = {
  id: number
  episode: number
  airingAt: number
  media: MediaCard
}

export type PageResult<K extends string, T> = {
  Page: { pageInfo: { hasNextPage: boolean } } & Record<K, T[]>
}
