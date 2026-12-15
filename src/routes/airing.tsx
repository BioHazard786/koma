import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { displayTitle, useTitleLang } from '@/lib/media'
import { airingWeek } from '@/lib/queries'
import { useWatchlist } from '@/lib/watchlist'
import { Countdown } from '@/components/app/countdown'
import { CardSkeletons } from '@/components/app/infinite-grid'
import { WatchButton } from '@/components/app/media-card'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import type { AiringSlot } from '@/lib/anilist'

export const Route = createFileRoute('/airing')({
  // Window + grouping depend on the visitor's timezone, so render on the client only.
  ssr: false,
  validateSearch: z.object({ mine: z.boolean().optional().catch(undefined) }),
  head: () => ({ meta: [{ title: 'Airing this week · Koma' }] }),
  component: Airing,
})

const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

function Airing() {
  const { mine } = Route.useSearch()
  const navigate = Route.useNavigate()
  const lang = useTitleLang()
  const { has } = useWatchlist()
  // Hour-aligned so the query key is stable across renders.
  const [from] = useState(() => Math.floor(Date.now() / 3600_000) * 3600)
  const to = from + 7 * 86400
  const q = useInfiniteQuery(airingWeek(from, to))

  // A week is a few hundred slots: pull every page so the calendar is complete.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const days = useMemo(() => {
    const groups = new Map<string, AiringSlot[]>()
    const seen = new Set<number>()
    for (const s of q.data?.pages.flatMap((p) => p.airingSchedules) ?? []) {
      if (s.media.isAdult || seen.has(s.id) || (mine && !has(s.media.id))) continue
      seen.add(s.id)
      const k = day.format(s.airingAt * 1000)
      groups.set(k, [...(groups.get(k) ?? []), s])
    }
    return [...groups]
  }, [q.data, mine, has])

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-7xl leading-[0.85] sm:text-8xl">Airing this week</h1>
        <Toggle
          variant="outline"
          pressed={!!mine}
          onPressedChange={(p) => navigate({ search: { mine: p || undefined }, replace: true })}
        >
          Watchlist only
        </Toggle>
      </header>

      {q.isPending ? (
        <CardSkeletons n={6} />
      ) : q.isError && !days.length ? (
        <Button variant="comic" className="self-start" onClick={() => q.refetch()}>
          Couldn't load. Try again
        </Button>
      ) : !days.length ? (
        <p className="text-muted-foreground">
          {mine ? 'Nothing from your watchlist airs this week.' : 'Nothing scheduled.'}
        </p>
      ) : (
        days.map(([d, slots]) => (
          <section key={d} aria-label={d}>
            <h2 className="border-b-2 border-foreground font-display text-4xl">{d}</h2>
            <ul className="divide-y divide-input">
              {slots.map((s) => {
                const t = displayTitle(s.media.title, lang)
                return (
                  <li key={s.id} className="flex items-center gap-3 px-1 py-2 hover:bg-accent">
                    <time
                      className="w-16 shrink-0 font-display text-2xl tabular-nums"
                      dateTime={new Date(s.airingAt * 1000).toISOString()}
                    >
                      {time.format(s.airingAt * 1000)}
                    </time>
                    <img
                      src={s.media.coverImage.large}
                      alt=""
                      loading="lazy"
                      className="h-14 w-10 border-2 border-foreground object-cover"
                    />
                    <Link
                      to="/anime/$id"
                      params={{ id: String(s.media.id) }}
                      className="min-w-0 flex-1 truncate hover:underline"
                    >
                      {t} <span className="text-muted-foreground">· EP {s.episode}</span>
                    </Link>
                    <Countdown
                      to={s.airingAt}
                      className="hidden font-meta text-xs text-muted-foreground tabular-nums sm:inline"
                    />
                    <WatchButton id={s.media.id} title={t} />
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
