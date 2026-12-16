import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import type { MediaCard as Media } from '@/lib/anilist'
import { sequelIds } from '@/lib/media'
import { mediaByIds } from '@/lib/queries'
import { currentSeason } from '@/lib/season'
import { exportWatchlist, importItems, parseWatchlist, useWatchlist } from '@/lib/watchlist'
import { CardSkeletons, gridClass } from '@/components/app/infinite-grid'
import { MediaCard } from '@/components/app/media-card'
import { Sfx } from '@/components/app/sfx'
import { Button, buttonVariants } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/watchlist')({
  ssr: false, // localStorage-backed
  head: () => ({ meta: [{ title: 'Watchlist · Koma' }] }),
  component: Watchlist,
})

function Section({ title, items }: { title: string; items: Media[] }) {
  if (!items.length) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="border-b-2 border-foreground font-display text-4xl">{title}</h2>
      <ul className={gridClass('grid')}>
        {items.map((m) => (
          <li key={m.id} className="flex">
            <MediaCard media={m} />
          </li>
        ))}
      </ul>
    </section>
  )
}

async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0]
  e.target.value = '' // let the same file be picked again
  if (!file) return
  const items = parseWatchlist(await file.text())
  if (!items.length) {
    toast.add({
      type: 'error',
      title: 'Nothing to import',
      description: 'No shows found in that file.',
    })
    return
  }
  const added = importItems(items)
  toast.add({ type: 'success', title: `Imported ${added} new show${added === 1 ? '' : 's'}` })
}

function Watchlist() {
  const { items } = useWatchlist()
  const ids = [...items].sort((a, b) => b.addedAt - a.addedAt).map((i) => i.id)
  const mine = useQuery(mediaByIds(ids))
  const watched = new Set(ids)
  // Sequel tracker: sequels of watched shows that are airing or upcoming.
  const sequelCandidates = [...new Set((mine.data ?? []).flatMap(sequelIds))].filter(
    (i) => !watched.has(i),
  )
  const sequels = useQuery(mediaByIds(sequelCandidates))
  const sequelList = (sequels.data ?? []).filter(
    (m) => m.status === 'RELEASING' || m.status === 'NOT_YET_RELEASED',
  )
  const { season, year } = currentSeason()
  const list = mine.data ?? []

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-7xl leading-[0.85] sm:text-8xl">
          Watchlist <Sfx word="kira" tone="teal" className="ml-1 h-[0.5em] -rotate-6 align-top" />
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" disabled={!ids.length} onClick={exportWatchlist}>
            <DownloadIcon /> Export
          </Button>
          <label className={cn(buttonVariants({ variant: 'outline' }), 'cursor-pointer')}>
            <UploadIcon /> Import
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={onImport}
            />
          </label>
        </div>
      </header>
      {!ids.length ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <Sfx word="fuwa" className="text-6xl" />
            </EmptyMedia>
            <EmptyTitle>Nothing saved yet</EmptyTitle>
            <EmptyDescription>
              Bookmark shows to track them here. Saved in this browser only.
            </EmptyDescription>
          </EmptyHeader>
          <Link
            to="/season/$year/$season"
            params={{ year: String(year), season: season.toLowerCase() }}
            className={cn(buttonVariants({ variant: 'comic' }), 'px-4')}
          >
            Browse this season
          </Link>
        </Empty>
      ) : mine.isPending ? (
        <CardSkeletons n={4} />
      ) : (
        <>
          <Section title="Sequel tracker" items={sequelList} />
          <Section title="Airing now" items={list.filter((m) => m.status === 'RELEASING')} />
          <Section title="Coming up" items={list.filter((m) => m.status === 'NOT_YET_RELEASED')} />
          <Section
            title="Finished"
            items={list.filter((m) => m.status !== 'RELEASING' && m.status !== 'NOT_YET_RELEASED')}
          />
        </>
      )}
    </div>
  )
}
