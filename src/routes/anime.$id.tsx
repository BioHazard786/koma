import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ExternalLinkIcon, PlayIcon } from 'lucide-react'
import type { MediaDetail } from '@/lib/anilist'
import {
  displayTitle,
  fullNumber,
  fuzzyDate,
  label,
  parseId,
  plainText,
  rankingLabel,
  sfx,
  useTitleLang,
} from '@/lib/media'
import { mediaDetail } from '@/lib/queries'
import { Countdown } from '@/components/app/countdown'
import {
  Cast,
  Chapter,
  Crew,
  Episodes,
  MoreOnAniList,
  PosterTile,
  posterGrid,
  Tags,
} from '@/components/app/detail-sections'
import { WatchButton } from '@/components/app/media-card'
import { ScoreChart, StatusChart, total } from '@/components/app/media-stats'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const regionName = new Intl.DisplayNames('en', { type: 'region' })

/** Hero type stays huge, but a 60-character romaji title would wrap into a wall at 9xl. */
const heroSize = (t: string) =>
  t.length > 40
    ? 'text-6xl sm:text-7xl'
    : t.length > 18
      ? 'text-7xl sm:text-8xl'
      : 'text-8xl sm:text-9xl'

/** Unaired shows come back with every bucket at 0; an all-zero chart says nothing. */
const nonEmpty = <T extends { amount: number }>(d: T[] | null | undefined) =>
  d?.some((x) => x.amount > 0) ? d : []

export const Route = createFileRoute('/anime/$id')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(mediaDetail(parseId(params.id))),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title.romaji ?? 'Anime'} · Koma` },
      { name: 'description', content: plainText(loaderData?.description ?? null).slice(0, 160) },
    ],
  }),
  component: Detail,
})

function Detail() {
  const { id } = Route.useParams()
  const { data: m } = useSuspenseQuery(mediaDetail(parseId(id)))
  const lang = useTitleLang()
  const title = displayTitle(m.title, lang)
  const synopsis = plainText(m.description)
  const recs = m.recommendations.nodes.flatMap((r) =>
    r.mediaRecommendation ? [{ id: r.id, media: r.mediaRecommendation }] : [],
  )

  // Chapters number themselves, so a show without (say) episodes doesn't skip "04".
  const chapters = [
    {
      title: 'The story',
      show: true,
      body: <Story m={m} synopsis={synopsis} />,
    },
    {
      title: 'Reception',
      show: m.averageScore != null || !!m.popularity || m.rankings.length > 0,
      body: <Reception m={m} />,
    },
    {
      title: 'Cast',
      show: m.characters.edges.length > 0,
      aside: (
        <MoreOnAniList href={`${m.siteUrl}/characters`} show={m.characters.pageInfo.hasNextPage} />
      ),
      body: <Cast edges={m.characters.edges} />,
    },
    {
      title: 'Crew',
      show: m.staff.edges.length > 0,
      aside: <MoreOnAniList href={`${m.siteUrl}/staff`} show={m.staff.pageInfo.hasNextPage} />,
      body: <Crew edges={m.staff.edges} />,
    },
    {
      title: 'Episodes',
      show: m.streamingEpisodes.length > 0,
      body: <Episodes episodes={m.streamingEpisodes} />,
    },
    {
      title: 'Related',
      show: m.relations.edges.length > 0,
      body: (
        <ul className={posterGrid}>
          {m.relations.edges.map((e) => (
            <li key={e.node.id}>
              <PosterTile
                media={e.node}
                isAnime={e.node.type === 'ANIME'}
                meta={[label(e.relationType), label(e.node.format)].filter(Boolean).join(' · ')}
              />
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: 'If you liked this',
      show: recs.length > 0,
      body: (
        <ul className={posterGrid}>
          {recs.map(({ id, media }) => (
            <li key={id}>
              <PosterTile
                media={media}
                meta={[label(media.format), media.seasonYear].filter(Boolean).join(' · ')}
              />
            </li>
          ))}
        </ul>
      ),
    },
  ].filter((c) => c.show)

  return (
    <article className="flex flex-col gap-16 md:gap-24">
      <Hero m={m} title={title} synopsis={synopsis} />
      <Board m={m} title={title} />
      {chapters.map((c, i) => (
        <Chapter key={c.title} index={i + 1} title={c.title} aside={c.aside}>
          {c.body}
        </Chapter>
      ))}
    </article>
  )
}

/** Eyebrow, giant headline, short mono paragraph, CTA pair; the cover is the companion image. */
function Hero({ m, title, synopsis }: { m: MediaDetail; title: string; synopsis: string }) {
  const watch = m.externalLinks.find((l) => l.type === 'STREAMING')
  const eyebrow = sfx(m) ?? (m.status ? `${label(m.status)}!` : null)
  const facts = [
    m.season && m.seasonYear ? `${label(m.season)} ${m.seasonYear}` : m.seasonYear,
    m.format && label(m.format),
    m.episodes && `${m.episodes} eps`,
    m.duration && `${m.duration} min`,
    m.allStudios.edges.find((e) => e.isMain)?.node.name,
  ].filter(Boolean)

  return (
    <header className="flex flex-col">
      {/* Cover photo: a framed key-visual strip the poster overlaps on desktop. */}
      {m.bannerImage && (
        <img
          src={m.bannerImage}
          alt=""
          className="h-44 w-full border-2 border-foreground object-cover sm:h-64 lg:h-80"
        />
      )}
      <div className="grid items-start gap-12 pt-10 lg:grid-cols-[1fr_auto]">
        <div className="flex min-w-0 flex-col items-start gap-5">
          {eyebrow && (
            <p className="font-comic text-xl tracking-wide text-primary-foreground">
              <span className="inline-block -rotate-2 border-2 border-foreground bg-primary px-2">
                {eyebrow}
              </span>
            </p>
          )}
          <div>
            <h1 className={cn('font-display leading-[0.85] break-words', heroSize(title))}>
              {title}
            </h1>
            <p className="mt-3 font-meta text-sm text-muted-foreground">
              {[m.title.native, m.title.english, m.title.romaji]
                .filter((t, i, a) => t && t !== title && a.indexOf(t) === i)
                .join(' · ')}
            </p>
          </div>

          {synopsis && <p className="line-clamp-3 max-w-xl text-muted-foreground">{synopsis}</p>}

          {m.nextAiringEpisode && (
            <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-medium">
              <span className="size-2 rounded-full bg-action-strong" aria-hidden />
              Episode {m.nextAiringEpisode.episode} in{' '}
              <Countdown to={m.nextAiringEpisode.airingAt} className="tabular-nums" />
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <WatchButton id={m.id} title={title} cta />
            {watch ? (
              <a
                href={watch.url}
                target="_blank"
                rel="noreferrer noopener"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'h-11 rounded-sm border-2 px-5 text-base',
                )}
              >
                <PlayIcon /> Watch on {watch.site}
              </a>
            ) : (
              m.trailer?.site === 'youtube' && (
                <a
                  href="#trailer"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    'h-11 rounded-sm border-2 px-5 text-base',
                  )}
                >
                  <PlayIcon /> Watch the trailer
                </a>
              )
            )}
          </div>

          {facts.length > 0 && (
            <p className="font-meta text-xs text-muted-foreground">{facts.join('  ·  ')}</p>
          )}
        </div>

        {/* Companion image, like the mascot: framed, slightly off-axis, a sticker on the corner. */}
        <div
          className={cn(
            'relative z-10 mx-auto w-56 sm:w-64 lg:mx-0 lg:w-72',
            m.bannerImage && 'lg:-mt-48',
          )}
        >
          <img
            src={m.coverImage.large}
            alt={`Cover of ${title}`}
            className="w-full rotate-1 border-2 border-foreground bg-background shadow-[-6px_6px_0_var(--foreground)]"
          />
          {m.averageScore != null && (
            <Badge variant="comic" className="absolute -top-3 -left-4 h-auto px-2 py-0.5 text-lg">
              ★ {m.averageScore}%
            </Badge>
          )}
        </div>
      </div>
    </header>
  )
}

/** The "product board": a quiet bordered stage that uses space as the frame. */
function Board({ m, title }: { m: MediaDetail; title: string }) {
  if (m.trailer?.site !== 'youtube') return null
  return (
    <section
      id="trailer"
      aria-label="Trailer"
      className="scroll-mt-20 border border-foreground bg-muted p-4 sm:p-10 lg:p-16"
    >
      <iframe
        title={`${title} trailer`}
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.trailer.id)}`}
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
        loading="lazy"
        className="mx-auto aspect-video w-full max-w-4xl border border-foreground bg-foreground"
      />
    </section>
  )
}

/** Full synopsis in mono beside a spec sheet laid out like a plan's feature list. */
function Story({ m, synopsis }: { m: MediaDetail; synopsis: string }) {
  const studioLinks = (main: boolean) => {
    const edges = m.allStudios.edges.filter((e) => e.isMain === main)
    return (
      edges.length > 0 && (
        <span className="flex flex-wrap justify-end gap-x-2">
          {edges.map(({ node }) => (
            <Link
              key={node.id}
              to="/studio/$id"
              params={{ id: String(node.id) }}
              className="underline hover:no-underline"
            >
              {node.name}
            </Link>
          ))}
        </span>
      )
    )
  }
  const links = m.externalLinks.filter((l) => l.type !== 'STREAMING')
  const streaming = m.externalLinks.filter((l) => l.type === 'STREAMING')
  const specs: [string, React.ReactNode][] = [
    ['Format', m.format && label(m.format)],
    ['Episodes', m.episodes],
    ['Duration', m.duration && `${m.duration} min`],
    ['Status', m.status && label(m.status)],
    ['Aired', [fuzzyDate(m.startDate), fuzzyDate(m.endDate)].filter(Boolean).join(' → ')],
    [
      'Season',
      m.season && m.seasonYear && (
        <Link
          to="/season/$year/$season"
          params={{ year: String(m.seasonYear), season: m.season.toLowerCase() }}
          className="underline hover:no-underline"
        >
          {label(m.season)} {m.seasonYear}
        </Link>
      ),
    ],
    ['Source', m.source && label(m.source)],
    ['Studio', studioLinks(true)],
    ['Producers', studioLinks(false)],
    ['Country', m.countryOfOrigin && regionName.of(m.countryOfOrigin)],
    ['Hashtag', m.hashtag],
    [
      'Genres',
      m.genres.length > 0 && (
        <span className="flex flex-wrap justify-end gap-x-2">
          {m.genres.map((g) => (
            <Link
              key={g}
              to="/search"
              search={{ genre: g }}
              className="underline hover:no-underline"
            >
              {g}
            </Link>
          ))}
        </span>
      ),
    ],
  ]

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-10">
        <p className="max-w-prose leading-relaxed whitespace-pre-line">
          {synopsis || 'No synopsis yet.'}
        </p>
        {m.tags.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="font-display text-3xl leading-none">Tags</h3>
            <Tags tags={m.tags} />
          </div>
        )}
        {m.synonyms.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="font-display text-3xl leading-none">Also known as</h3>
            <p className="font-meta text-xs leading-relaxed text-muted-foreground">
              {m.synonyms.join('  ·  ')}
            </p>
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-6 self-start">
        <dl className="border border-foreground">
          <div className="border-b border-foreground bg-foreground px-4 py-2 font-display text-2xl text-background">
            Spec sheet
          </div>
          {specs
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div
                key={k}
                className="flex items-baseline justify-between gap-4 border-b border-input px-4 py-2.5 last:border-b-0"
              >
                <dt className="shrink-0 font-meta text-xs text-muted-foreground">{k}</dt>
                <dd className="text-right text-sm">{v}</dd>
              </div>
            ))}
        </dl>

        {[...streaming, ...links].length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {[...streaming, ...links].map((l) => (
              <li key={l.id}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-sm')}
                >
                  {l.site} <ExternalLinkIcon />
                </a>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  )
}

/**
 * The pricing-card pair: a black card and a white card, same shape, told apart by fill.
 * Black = how it scores, white = how many people follow it.
 */
function Reception({ m }: { m: MediaDetail }) {
  const score = nonEmpty(m.stats?.scoreDistribution)
  const status = nonEmpty(m.stats?.statusDistribution)
  const rated = m.rankings.filter((r) => r.type === 'RATED')
  const popular = m.rankings.filter((r) => r.type === 'POPULAR')

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-5 border border-foreground bg-foreground p-6 text-background sm:p-8">
        <CardHead title="Score" chip={rated[0] && rankingLabel(rated[0])} dark />
        <div>
          <p className="text-6xl font-bold">
            {m.averageScore != null ? `${m.averageScore}%` : '—'}
          </p>
          <p className="mt-1 font-meta text-xs text-background/70">
            {m.averageScore != null
              ? [
                  m.meanScore != null && `Mean ${m.meanScore}%`,
                  score.length > 0 && `from ${fullNumber(total(score))} ratings`,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : 'No ratings yet'}
          </p>
        </div>
        {score.length > 0 && <ScoreChart data={score} tone="dark" />}
        <RankList items={rated.slice(1)} />
      </div>

      <div className="flex flex-col gap-5 border border-foreground p-6 sm:p-8">
        <CardHead title="Audience" chip={popular[0] && rankingLabel(popular[0])} />
        <div>
          <p className="text-6xl font-bold">{m.popularity ? fullNumber(m.popularity) : '—'}</p>
          <p className="mt-1 font-meta text-xs text-muted-foreground">
            on users' lists{m.favourites ? ` · ${fullNumber(m.favourites)} favourites` : ''}
          </p>
        </div>
        {status.length > 0 && <StatusChart data={status} />}
        <RankList items={popular.slice(1)} />
      </div>
    </div>
  )
}

function CardHead({ title, chip, dark }: { title: string; chip?: string; dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-display text-4xl leading-none">{title}</h3>
      {chip && (
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-medium',
            dark ? 'bg-primary text-primary-foreground' : 'bg-accent',
          )}
        >
          {chip}
        </span>
      )}
    </div>
  )
}

/** The rest of a card's rankings, as a short feature list. */
function RankList({ items }: { items: MediaDetail['rankings'] }) {
  if (!items.length) return null
  return (
    <ul className="mt-auto flex flex-col border-t border-current/30 pt-3 font-meta text-xs">
      {items.map((r) => (
        <li key={r.id} className="py-1">
          {rankingLabel(r)}
        </li>
      ))}
    </ul>
  )
}
