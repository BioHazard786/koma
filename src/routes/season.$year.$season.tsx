import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { z } from 'zod'
import { filterSearch, type FilterSearch } from '@/lib/filters'
import { leftoverFilters, mediaPage, TABS } from '@/lib/queries'
import { isSeason, nextSeason, prevSeason, seasonLabel, type SeasonRef } from '@/lib/season'
import { FilterBar } from '@/components/app/filter-bar'
import { Sfx } from '@/components/app/sfx'
import { InfiniteGrid } from '@/components/app/infinite-grid'
import { buttonVariants } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const search = filterSearch.extend({
  tab: z.enum(['tv', 'movies', 'other', 'leftovers']).optional().catch(undefined),
})
type Search = z.infer<typeof search>

const TAB_LABELS = {
  tv: 'TV',
  movies: 'Movies',
  other: 'OVA / ONA / Special',
  leftovers: 'Leftovers',
}

function parseRef(p: { year: string; season: string }): SeasonRef {
  const season = p.season.toUpperCase()
  const year = Number(p.year)
  if (!isSeason(season) || !Number.isInteger(year)) throw notFound()
  return { season, year }
}

function options(p: { year: string; season: string }, s: Search) {
  const ref = parseRef(p)
  const common = { sort: s.sort, search: s.q, genre_in: s.genre ? [s.genre] : undefined }
  const tab = s.tab ?? 'tv'
  return mediaPage(
    tab === 'leftovers'
      ? { ...leftoverFilters(ref), ...common }
      : { season: ref.season, seasonYear: ref.year, format_in: TABS[tab], ...common },
  )
}

export const Route = createFileRoute('/season/$year/$season')({
  validateSearch: search,
  // `view` is layout only; keeping it out stops a grid/list toggle from re-running the loader.
  loaderDeps: ({ search: { view: _view, ...data } }) => data,
  loader: ({ context, params, deps }) =>
    // retry:false so a rate-limited SSR pass doesn't block; the client retries.
    context.queryClient.prefetchInfiniteQuery({ ...options(params, deps), retry: false }),
  head: ({ params }) => ({ meta: [{ title: `${seasonLabel(parseRef(params))} anime · Koma` }] }),
  component: SeasonPage,
})

function SeasonPage() {
  const params = Route.useParams()
  const s = Route.useSearch()
  const navigate = Route.useNavigate()
  const ref = parseRef(params)
  const link = (r: SeasonRef) => ({
    year: String(r.year),
    season: r.season.toLowerCase(),
  })
  const patch = (p: Partial<FilterSearch & Search>) =>
    navigate({ search: (prev) => ({ ...prev, ...p }), replace: true })

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="font-comic text-xl tracking-wide text-primary-foreground">
          <span className="inline-block -rotate-2 border-2 border-foreground bg-primary px-2">
            Seasonal chart!
          </span>
        </p>
        <h1 className="mt-2 font-display text-8xl leading-[0.85] sm:text-[10rem]">
          {ref.season} {ref.year}
          <Sfx word="gogo" tone="teal" className="ml-1 h-[0.5em] -rotate-6 align-top" />
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Every show airing this season, with live episode countdowns. Bookmark what you watch and
          Koma flags the sequels.
        </p>
        <nav aria-label="Season" className="mt-5 flex flex-wrap gap-2">
          <Link
            to="/season/$year/$season"
            params={link(prevSeason(ref))}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ChevronLeftIcon /> {seasonLabel(prevSeason(ref))}
          </Link>
          <Link
            to="/season/$year/$season"
            params={link(nextSeason(ref))}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            {seasonLabel(nextSeason(ref))} <ChevronRightIcon />
          </Link>
        </nav>
      </header>

      <Tabs value={s.tab ?? 'tv'} onValueChange={(t) => patch({ tab: t as Search['tab'] })}>
        <TabsList variant="line" className="h-auto! flex-wrap justify-start gap-4 p-0">
          {Object.entries(TAB_LABELS).map(([k, v]) => (
            <TabsTrigger
              key={k}
              value={k}
              className="flex-none px-0 pb-1 font-display text-2xl tracking-wide sm:text-3xl text-muted-foreground group-data-horizontal/tabs:after:h-1 data-active:text-foreground"
            >
              {v}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <FilterBar value={s} onChange={patch} />
      <InfiniteGrid options={options(params, s)} view={s.view} />
    </div>
  )
}
