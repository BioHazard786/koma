import { z } from 'zod'
import { SORTS } from './queries'

export const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mahou Shoujo',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
]

/** Shared by season + search routes; `.catch` keeps a hand-edited URL from erroring. */
export const filterSearch = z.object({
  q: z.string().optional().catch(undefined),
  sort: z.enum(SORTS).optional().catch(undefined),
  genre: z.string().optional().catch(undefined),
  view: z.enum(['grid', 'list']).optional().catch(undefined),
})
export type FilterSearch = z.infer<typeof filterSearch>
