import { createFileRoute } from '@tanstack/react-router'
import { filterSearch } from '@/lib/filters'
import { mediaPage } from '@/lib/queries'
import { FilterBar } from '@/components/app/filter-bar'
import { InfiniteGrid } from '@/components/app/infinite-grid'
import { Sfx } from '@/components/app/sfx'

const options = (s: ReturnType<typeof filterSearch.parse>) =>
  mediaPage({ search: s.q, genre_in: s.genre ? [s.genre] : undefined, sort: s.sort })

export const Route = createFileRoute('/search')({
  validateSearch: filterSearch,
  // `view` is layout only; keeping it out stops a grid/list toggle from re-running the loader.
  loaderDeps: ({ search: { view: _view, ...data } }) => data,
  loader: ({ context, deps }) =>
    deps.q || deps.genre
      ? context.queryClient.prefetchInfiniteQuery({ ...options(deps), retry: false })
      : undefined,
  head: () => ({ meta: [{ title: 'Search · Koma' }] }),
  component: SearchPage,
})

function SearchPage() {
  const s = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-7xl leading-[0.85] sm:text-8xl">
        Search <Sfx word="hyun" tone="teal" className="ml-1 h-[0.5em] -rotate-6 align-top" />
      </h1>
      <FilterBar
        value={s}
        onChange={(p) => navigate({ search: (prev) => ({ ...prev, ...p }), replace: true })}
      />
      {s.q || s.genre ? (
        <InfiniteGrid options={options(s)} view={s.view} />
      ) : (
        <p className="text-muted-foreground">
          Type a title or pick a genre to search all of AniList.
        </p>
      )}
    </div>
  )
}
