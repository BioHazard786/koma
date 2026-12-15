import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import {
  anilist,
  AniListError,
  type AiringSlot,
  type MediaCard,
  type MediaDetail,
  type PageResult,
} from './anilist'
import { seasonStart, type Season } from './season'

const PER_PAGE = 50

const CARD = /* GraphQL */ `
  fragment Card on Media {
    id
    title {
      romaji
      english
      native
    }
    coverImage {
      large
      color
    }
    format
    status
    episodes
    averageScore
    genres
    isAdult
    description(asHtml: false)
    season
    seasonYear
    startDate {
      year
      month
      day
    }
    studios(isMain: true) {
      nodes {
        name
      }
    }
    nextAiringEpisode {
      episode
      airingAt
    }
    relations {
      edges {
        relationType(version: 2)
        node {
          id
          type
        }
      }
    }
  }
`

export const SORTS = [
  'SEARCH_MATCH',
  'POPULARITY_DESC',
  'SCORE_DESC',
  'TITLE_ROMAJI',
  'START_DATE_DESC',
] as const
export type Sort = (typeof SORTS)[number]
/**
 * The sort the filter bar shows and the query sends: Relevance by default while searching,
 * Popular otherwise. Relevance needs search text, so without it it falls back to Popular.
 */
export const effectiveSort = (sort: Sort | undefined, search: string | undefined): Sort =>
  search ? (sort ?? 'SEARCH_MATCH') : sort && sort !== 'SEARCH_MATCH' ? sort : 'POPULARITY_DESC'

export const TABS = {
  tv: ['TV', 'TV_SHORT'],
  movies: ['MOVIE'],
  other: ['OVA', 'ONA', 'SPECIAL'],
} as const
export type Tab = keyof typeof TABS | 'leftovers'

export type MediaFilters = {
  season?: Season
  seasonYear?: number
  format_in?: readonly string[]
  sort?: Sort
  genre_in?: string[]
  search?: string
  status?: 'RELEASING'
  startDate_lesser?: number
}

const MEDIA_PAGE = /* GraphQL */ `
  ${CARD}
  query ($page: Int, $season: MediaSeason, $seasonYear: Int, $format_in: [MediaFormat],
         $sort: [MediaSort], $genre_in: [String], $search: String, $status: MediaStatus,
         $startDate_lesser: FuzzyDateInt) {
    Page(page: $page, perPage: ${PER_PAGE}) {
      pageInfo { hasNextPage }
      media(type: ANIME, isAdult: false, season: $season, seasonYear: $seasonYear,
            format_in: $format_in, sort: $sort, genre_in: $genre_in, search: $search,
            status: $status, startDate_lesser: $startDate_lesser) { ...Card }
    }
  }
`

/** One page of cards for InfiniteGrid; `owner` names the studio/person the list belongs to. */
export type MediaPage = {
  pageInfo: { hasNextPage: boolean }
  media: MediaCard[]
  owner?: { name: string; native?: string | null; image?: string | null; siteUrl: string }
}

/** Shared infinite-query shape behind every card grid. */
export const pagedMedia = (
  queryKey: readonly unknown[],
  fetchPage: (page: number) => Promise<MediaPage>,
) =>
  infiniteQueryOptions({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last: MediaPage, all: MediaPage[]) =>
      last.pageInfo.hasNextPage ? all.length + 1 : undefined,
    retry: retryUnlessFatal,
    retryDelay,
  })

/** Season grid, leftovers and all-time search all share this one infinite query. */
export const mediaPage = (input: MediaFilters) => {
  // Without a sort AniList returns id order; resolve it here so key and request agree.
  const filters = { ...input, sort: effectiveSort(input.sort, input.search) }
  return pagedMedia(['media', filters], async (page) => {
    const { Page } = await anilist<PageResult<'media', MediaCard>>(MEDIA_PAGE, {
      ...filters,
      page,
      // AniList rejects empty search/genre lists.
      search: filters.search || undefined,
      genre_in: filters.genre_in?.length ? filters.genre_in : undefined,
    })
    return Page
  })
}

const PAGE_ARGS = `page: $page, perPage: ${PER_PAGE}, sort: START_DATE_DESC`

const STUDIO = /* GraphQL */ `
  ${CARD}
  query ($id: Int, $page: Int) {
    Studio(id: $id) {
      name
      siteUrl
      media(${PAGE_ARGS}, isMain: true) {
        pageInfo { hasNextPage }
        nodes { type ...Card }
      }
    }
  }
`

type Connection = { pageInfo: { hasNextPage: boolean }; nodes: (MediaCard & { type: string })[] }
const anime = (c: Connection) => c.nodes.filter((n) => n.type === 'ANIME')

export const studioPage = (id: number) =>
  pagedMedia(['studio', id], async (page) => {
    const { Studio } = await anilist<{
      Studio: { name: string; siteUrl: string; media: Connection }
    }>(STUDIO, { id, page })
    return {
      pageInfo: Studio.media.pageInfo,
      media: anime(Studio.media),
      owner: { name: Studio.name, siteUrl: Studio.siteUrl },
    }
  })

export type StaffRole = 'staff' | 'voice'
// characterMedia (voice roles) takes no `type` argument, so it gets filtered client-side.
const staffQuery = (connection: string) => /* GraphQL */ `
  ${CARD}
  query ($id: Int, $page: Int) {
    Staff(id: $id) {
      name { full native }
      image { large }
      siteUrl
      list: ${connection} {
        pageInfo { hasNextPage }
        nodes { type ...Card }
      }
    }
  }
`
const STAFF = {
  staff: staffQuery(`staffMedia(type: ANIME, ${PAGE_ARGS})`),
  voice: staffQuery(`characterMedia(${PAGE_ARGS})`),
}

export const staffPage = (id: number, as: StaffRole) =>
  pagedMedia(['staff', id, as], async (page) => {
    const { Staff } = await anilist<{
      Staff: {
        name: { full: string; native: string | null }
        image: { large: string | null }
        siteUrl: string
        list: Connection
      }
    }>(STAFF[as], { id, page })
    return {
      pageInfo: Staff.list.pageInfo,
      media: anime(Staff.list),
      owner: {
        name: Staff.name.full,
        native: Staff.name.native,
        image: Staff.image.large,
        siteUrl: Staff.siteUrl,
      },
    }
  })

export const leftoverFilters = (ref: { season: Season; year: number }): MediaFilters => ({
  status: 'RELEASING',
  startDate_lesser: seasonStart(ref),
  format_in: TABS.tv,
})

const AIRING = /* GraphQL */ `
  ${CARD}
  query ($page: Int, $from: Int, $to: Int) {
    Page(page: $page, perPage: ${PER_PAGE}) {
      pageInfo { hasNextPage }
      airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
        id episode airingAt media { ...Card }
      }
    }
  }
`

export const airingWeek = (from: number, to: number) =>
  infiniteQueryOptions({
    queryKey: ['airing', from, to],
    queryFn: async ({ pageParam }) => {
      const { Page } = await anilist<PageResult<'airingSchedules', AiringSlot>>(AIRING, {
        page: pageParam,
        from,
        to,
      })
      return Page
    },
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.pageInfo.hasNextPage ? all.length + 1 : undefined),
    retry: retryUnlessFatal,
    retryDelay,
  })

const PERSON = 'id name { full } image { medium }'
const DETAIL = /* GraphQL */ `
  ${CARD}
  query ($id: Int) {
    Media(id: $id, type: ANIME) {
      ...Card
      bannerImage
      duration
      siteUrl
      source(version: 3)
      hashtag
      synonyms
      countryOfOrigin
      meanScore
      popularity
      favourites
      endDate { year month day }
      trailer { id site }
      tags { id name rank category description isMediaSpoiler isGeneralSpoiler }
      rankings { id rank type context year season allTime }
      stats {
        scoreDistribution { score amount }
        statusDistribution { status amount }
      }
      allStudios: studios { edges { isMain node { id name } } }
      characters(sort: [ROLE, RELEVANCE, ID], perPage: 24) {
        pageInfo { hasNextPage }
        edges {
          role
          node { ${PERSON} }
          voiceActors(language: JAPANESE, sort: [RELEVANCE, ID]) { ${PERSON} }
        }
      }
      staff(perPage: 24, sort: [RELEVANCE, ID]) {
        pageInfo { hasNextPage }
        edges { role node { ${PERSON} } }
      }
      externalLinks { id site url type icon color }
      streamingEpisodes { title thumbnail url site }
      recommendations(sort: [RATING_DESC, ID], perPage: 12) {
        nodes {
          id
          rating
          mediaRecommendation {
            id title { romaji english native } coverImage { large } format seasonYear
          }
        }
      }
      relations {
        edges {
          node { format title { romaji english native } coverImage { large } }
        }
      }
    }
  }
`

export const mediaDetail = (id: number) =>
  queryOptions({
    queryKey: ['media', 'detail', id],
    queryFn: async () => (await anilist<{ Media: MediaDetail }>(DETAIL, { id })).Media,
    retry: retryUnlessFatal,
    retryDelay,
  })

const BY_IDS = /* GraphQL */ `
  ${CARD}
  query ($ids: [Int]) {
    Page(perPage: ${PER_PAGE}) { media(id_in: $ids, type: ANIME) { ...Card } }
  }
`

// AniList caps id_in at one page, so fetch in chunks of PER_PAGE.
export const mediaByIds = (ids: number[]) =>
  queryOptions({
    queryKey: ['media', 'ids', ids],
    queryFn: async () => {
      const chunks = Array.from({ length: Math.ceil(ids.length / PER_PAGE) }, (_, i) =>
        ids.slice(i * PER_PAGE, (i + 1) * PER_PAGE),
      )
      const pages = await Promise.all(
        chunks.map((c) => anilist<{ Page: { media: MediaCard[] } }>(BY_IDS, { ids: c })),
      )
      return pages.flatMap((p) => p.Page.media)
    },
    enabled: ids.length > 0,
    retry: retryUnlessFatal,
    retryDelay,
  })

// Don't retry 4xx other than 429 (bad query / not found); honour Retry-After on 429.
function retryUnlessFatal(count: number, err: Error) {
  if (count >= 3) return false
  return !(err instanceof AniListError && err.status && err.status < 500 && err.status !== 429)
}
function retryDelay(count: number, err: Error) {
  return err instanceof AniListError && err.retryAfter
    ? err.retryAfter * 1000
    : Math.min(1000 * 2 ** count, 10_000)
}
