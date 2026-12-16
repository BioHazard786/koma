import { useEffect, useMemo, useRef } from 'react'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { SearchXIcon } from 'lucide-react'
import type { MediaCard as Media } from '@/lib/anilist'
import type { pagedMedia } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { MediaCard } from './media-card'
import { Sfx } from './sfx'

export const gridClass = (view: 'grid' | 'list') =>
  cn(
    'grid gap-5',
    view === 'list'
      ? 'grid-cols-1 xl:grid-cols-2'
      : // auto-fill tracks the canvas width, which already excludes the rail.
        'grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]',
  )

export function CardSkeletons({ view = 'grid', n = 10 }: { view?: 'grid' | 'list'; n?: number }) {
  return (
    <div className={gridClass(view)} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} className={view === 'list' ? 'h-44' : 'aspect-[2/3.4]'} />
      ))}
    </div>
  )
}

/** Cards grid + IntersectionObserver sentinel + "Load more" button (keyboard/a11y fallback). */
export function InfiniteGrid({
  options,
  view = 'grid',
  filter,
}: {
  options: ReturnType<typeof pagedMedia>
  view?: 'grid' | 'list'
  filter?: (m: Media) => boolean
}) {
  const q = useInfiniteQuery({ ...options, placeholderData: keepPreviousData })
  const items = useMemo(() => {
    const seen = new Set<number>()
    return (q.data?.pages ?? [])
      .flatMap((p) => p.media)
      .filter((m) => !m.isAdult && !seen.has(m.id) && seen.add(m.id) && (!filter || filter(m)))
  }, [q.data, filter])

  const sentinel = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q
  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasNextPage) return
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && !isFetchingNextPage && fetchNextPage(),
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, items.length])

  if (q.isPending) return <CardSkeletons view={view} />
  if (q.isError && !items.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <Sfx word="gigigi" className="text-6xl" />
          </EmptyMedia>
          <EmptyTitle>Couldn't reach AniList</EmptyTitle>
          <EmptyDescription>{q.error.message}</EmptyDescription>
        </EmptyHeader>
        <Button variant="comic" onClick={() => q.refetch()}>
          Try again
        </Button>
      </Empty>
    )
  if (!items.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>Nothing here</EmptyTitle>
          <EmptyDescription>No shows match these filters.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )

  return (
    <>
      <ul className={gridClass(view)}>
        {items.map((m) => (
          <li key={m.id} className="flex">
            <MediaCard media={m} view={view} />
          </li>
        ))}
      </ul>
      <div ref={sentinel} className="flex justify-center py-8">
        {hasNextPage && (
          <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? <Spinner /> : null} Load more
          </Button>
        )}
      </div>
    </>
  )
}
