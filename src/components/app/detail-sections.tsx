import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ExternalLinkIcon } from 'lucide-react'
import type { MediaDetail } from '@/lib/anilist'
import { displayTitle, label, useTitleLang } from '@/lib/media'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** A page "chapter": small mono index, big Bebas head, thin black rule (DESIGN.md: big steps). */
export function Chapter({
  index,
  title,
  aside,
  children,
}: {
  index: number
  title: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  const id = `ch-${index}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-4 border-b border-foreground pb-2">
        <h2 id={id} className="flex items-center gap-3">
          <span className="rounded-full border border-foreground px-2 py-0.5 font-meta text-xs">
            {String(index).padStart(2, '0')}
          </span>
          <span className="font-display text-5xl leading-[0.9] sm:text-6xl">{title}</span>
        </h2>
        {aside}
      </header>
      {children}
    </section>
  )
}

/** "See all on AniList" for lists we only fetch the first page of. */
export function MoreOnAniList({ href, show }: { href: string; show: boolean }) {
  if (!show) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="mb-1 inline-flex shrink-0 items-center gap-1 font-meta text-xs underline hover:no-underline"
    >
      All on AniList <ExternalLinkIcon className="size-3" />
    </a>
  )
}

/** First `n` items, then an outline "Show all" button: long lists stay scannable. */
function useFold<T>(items: T[], n: number) {
  const [open, setOpen] = useState(false)
  const more =
    items.length > n ? (
      <Button
        variant="outline"
        className="self-start rounded-sm"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Show less' : `Show all ${items.length}`}
      </Button>
    ) : null
  return [open ? items : items.slice(0, n), more] as const
}

/** Small pills (chip-label), relevance % in muted ink, spoilers folded away. */
export function Tags({ tags }: { tags: MediaDetail['tags'] }) {
  const [spoilers, setSpoilers] = useState(false)
  const isSpoiler = (t: MediaDetail['tags'][number]) => t.isMediaSpoiler || t.isGeneralSpoiler
  const hidden = tags.filter(isSpoiler).length
  const shown = spoilers ? tags : tags.filter((t) => !isSpoiler(t))
  if (!tags.length) return null

  return (
    <div className="flex flex-col items-start gap-3">
      <ul className="flex flex-wrap gap-1.5">
        {shown.map((t) => (
          <li key={t.id}>
            <Tooltip>
              <TooltipTrigger
                render={<button type="button" />}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border border-foreground px-2.5 py-0.5 text-xs font-medium hover:bg-accent',
                  isSpoiler(t) && 'border-dashed',
                )}
              >
                {t.name}
                <span className="font-meta text-[0.625rem] text-muted-foreground">{t.rank}%</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                {isSpoiler(t) && <strong>Spoiler · </strong>}
                {t.category.replace(/-/g, ' · ')}
                {t.description && <span className="mt-1 block">{t.description}</span>}
              </TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setSpoilers((s) => !s)}
          className="font-meta text-xs underline hover:no-underline"
        >
          {spoilers ? 'Hide spoiler tags' : `Show ${hidden} spoiler tag${hidden > 1 ? 's' : ''}`}
        </button>
      )}
    </div>
  )
}

/** Boxed portrait tiles: Bebas name, role chip, voice actor as a mono credit line. */
export function Cast({ edges }: { edges: MediaDetail['characters']['edges'] }) {
  const [shown, more] = useFold(edges, 12)
  return (
    <div className="flex flex-col gap-6">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]">
        {shown.map((e) => (
          <li key={e.node.id} className="flex flex-col border border-foreground">
            {e.node.image.medium ? (
              <img
                src={e.node.image.medium}
                alt=""
                loading="lazy"
                className="aspect-[3/4] w-full border-b border-foreground object-cover"
              />
            ) : (
              <div className="aspect-[3/4] border-b border-foreground bg-muted" />
            )}
            <div className="flex flex-1 flex-col gap-1.5 p-2.5">
              <span className="font-display text-xl leading-none">{e.node.name.full}</span>
              <span
                className={cn(
                  'self-start rounded-full px-2 py-px text-[0.625rem] font-medium',
                  e.role === 'MAIN' ? 'bg-accent' : 'border border-input',
                )}
              >
                {label(e.role)}
              </span>
              {e.voiceActors[0] && (
                <span className="mt-auto font-meta text-xs text-muted-foreground">
                  CV ·{' '}
                  <Link
                    to="/staff/$id"
                    params={{ id: String(e.voiceActors[0].id) }}
                    search={{ as: 'voice' }}
                    className="underline hover:text-foreground"
                  >
                    {e.voiceActors[0].name.full}
                  </Link>
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {more}
    </div>
  )
}

/** Credits roll: role in muted mono, name in ink, thin rules between rows. */
export function Crew({ edges }: { edges: MediaDetail['staff']['edges'] }) {
  const [shown, more] = useFold(edges, 12)
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-x-12 md:grid-cols-2">
        {/* The same person can hold several roles, so the key needs both. */}
        {shown.map((e) => (
          <div
            key={`${e.node.id}-${e.role}`}
            className="flex items-baseline justify-between gap-4 border-b border-input py-2.5"
          >
            <dt className="font-meta text-xs text-muted-foreground">{e.role}</dt>
            <dd className="text-right text-sm font-bold">
              <Link to="/staff/$id" params={{ id: String(e.node.id) }} className="hover:underline">
                {e.node.name.full}
              </Link>
            </dd>
          </div>
        ))}
      </dl>
      {more}
    </div>
  )
}

/** Official streaming episodes, as a horizontal strip of framed thumbnails. */
export function Episodes({ episodes }: { episodes: MediaDetail['streamingEpisodes'] }) {
  return (
    <ul className="flex snap-x gap-4 overflow-x-auto pb-3">
      {episodes.map((ep) => (
        <li key={ep.url} className="w-60 shrink-0 snap-start">
          <a
            href={ep.url}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex flex-col gap-1.5"
          >
            <img
              src={ep.thumbnail}
              alt=""
              loading="lazy"
              className="aspect-video w-full border border-foreground object-cover"
            />
            <span className="line-clamp-2 text-xs group-hover:underline">{ep.title}</span>
            <span className="font-meta text-[0.625rem] text-muted-foreground">{ep.site}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

type Lite = Omit<MediaDetail['relations']['edges'][number]['node'], 'type'>

/** Flat bordered poster (outline and contrast, no drop shadow); only anime link inside Koma. */
export function PosterTile({
  media,
  meta,
  isAnime = true,
}: {
  media: Lite
  meta: string
  isAnime?: boolean
}) {
  const lang = useTitleLang()
  const body = (
    <>
      <img
        src={media.coverImage.large}
        alt=""
        loading="lazy"
        className="aspect-[2/3] w-full border border-foreground object-cover"
      />
      <span className="mt-1 font-meta text-[0.625rem] text-muted-foreground uppercase">{meta}</span>
      <span className="line-clamp-2 text-xs group-hover:underline">
        {displayTitle(media.title, lang)}
      </span>
    </>
  )
  return isAnime ? (
    <Link to="/anime/$id" params={{ id: String(media.id) }} className="group flex flex-col gap-1">
      {body}
    </Link>
  ) : (
    <div className="flex flex-col gap-1">{body}</div>
  )
}

export const posterGrid = 'grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-5'
