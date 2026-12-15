import { Link } from '@tanstack/react-router'
import { BookmarkIcon, BookmarkCheckIcon, StarIcon } from 'lucide-react'
import type { MediaCard as Media } from '@/lib/anilist'
import { displayTitle, label, plainText, sfx, useTitleLang } from '@/lib/media'
import { pushToggle } from '@/lib/account'
import { toggleWatch, useWatchlist } from '@/lib/watchlist'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { toast } from '@/components/ui/toast'
import { Countdown } from './countdown'

/** Icon toggle on cards; `cta` renders the hero's labelled primary action (teal = primary path). */
export function WatchButton({ id, title, cta }: { id: number; title: string; cta?: boolean }) {
  const { has } = useWatchlist()
  const on = has(id)
  return (
    <Button
      variant={cta ? (on ? 'outline' : 'default') : on ? 'secondary' : 'outline'}
      size={cta ? 'lg' : 'icon-sm'}
      className={cn(cta && 'h-11 rounded-sm border-2 border-foreground px-5 text-base')}
      aria-pressed={on}
      aria-label={
        cta ? undefined : on ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`
      }
      onClick={() => {
        toggleWatch(id)
        toast.add({
          title: on ? 'Removed from watchlist' : 'Added to watchlist',
          description: title,
        })
        // Local list stays authoritative: an AniList failure is reported, never rolled back.
        pushToggle(id, !on).then(
          (note) => note && toast.add({ type: 'info', title: 'AniList', description: note }),
          () =>
            toast.add({
              type: 'error',
              title: 'Saved locally, AniList sync failed',
              description: title,
            }),
        )
      }}
    >
      {on ? <BookmarkCheckIcon /> : <BookmarkIcon />}
      {cta && (on ? 'On your watchlist' : 'Add to watchlist')}
    </Button>
  )
}

export function MediaCard({ media: m, view = 'grid' }: { media: Media; view?: 'grid' | 'list' }) {
  const lang = useTitleLang()
  const title = displayTitle(m.title, lang)
  const synopsis = plainText(m.description)
  const list = view === 'list'
  const link = <Link to="/anime/$id" params={{ id: String(m.id) }} />
  const badge = sfx(m)

  return (
    // w-full: the grid cell is flex, so without it each card shrinks to its cover's natural width.
    <Card variant="panel" size="sm" className={cn('w-full gap-0 py-0', list && 'flex-row')}>
      <Link
        to="/anime/$id"
        params={{ id: String(m.id) }}
        tabIndex={-1}
        aria-hidden
        className={cn('relative shrink-0', list ? 'w-28' : 'w-full')}
      >
        <AspectRatio ratio={2 / 3} className="bg-muted">
          <img
            src={m.coverImage.large}
            alt={`Cover of ${title}`}
            loading="lazy"
            className="size-full object-cover"
          />
        </AspectRatio>
        {badge && (
          <Badge variant="comic" className="absolute top-2 left-2">
            {badge}
          </Badge>
        )}
      </Link>

      <div
        className="flex min-w-0 flex-1 flex-col gap-2 border-t-2 border-foreground p-3 data-[list=true]:border-t-0 data-[list=true]:border-l-2"
        data-list={list}
      >
        <div className="flex items-start justify-between gap-2">
          <HoverCard>
            <HoverCardTrigger
              render={link}
              className="line-clamp-2 font-display text-xl leading-[0.95] tracking-wide hover:underline"
            >
              {title}
            </HoverCardTrigger>
            {synopsis && (
              <HoverCardContent className="hidden max-h-64 w-72 overflow-y-auto font-meta text-xs whitespace-pre-line md:block">
                {synopsis}
              </HoverCardContent>
            )}
          </HoverCard>
          <WatchButton id={m.id} title={title} />
        </div>

        <p className="truncate font-meta text-xs text-muted-foreground">
          {m.studios.nodes[0]?.name ?? 'Studio TBA'}
        </p>

        <div className="flex flex-wrap items-center gap-1">
          {m.format && <Badge variant="outline">{label(m.format)}</Badge>}
          {m.episodes && <Badge variant="outline">{m.episodes} eps</Badge>}
          {m.averageScore && (
            <Badge variant="secondary">
              <StarIcon /> {(m.averageScore / 10).toFixed(1)}
            </Badge>
          )}
        </div>

        {m.nextAiringEpisode && (
          <p className="text-xs">
            EP {m.nextAiringEpisode.episode} in{' '}
            <Countdown to={m.nextAiringEpisode.airingAt} className="font-bold tabular-nums" />
          </p>
        )}

        <p className="mt-auto truncate font-meta text-xs text-muted-foreground">
          {m.genres.slice(0, 3).join(' · ')}
        </p>

        {synopsis && (
          <details className="font-meta text-xs md:hidden">
            <summary className="cursor-pointer">Synopsis</summary>
            <p className="mt-1 whitespace-pre-line">{synopsis}</p>
          </details>
        )}
      </div>
    </Card>
  )
}
