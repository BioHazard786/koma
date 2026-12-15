import { ExternalLinkIcon } from 'lucide-react'
import type { MediaPage } from '@/lib/queries'
import { Skeleton } from '@/components/ui/skeleton'

/** Studio/staff page head: comic eyebrow, giant name, AniList link. Name comes off the grid's first page. */
export function OwnerHeader({
  eyebrow,
  owner,
  children,
}: {
  eyebrow: string
  owner: MediaPage['owner']
  children?: React.ReactNode
}) {
  return (
    <header className="flex items-end gap-5">
      {owner?.image && (
        <img
          src={owner.image}
          alt=""
          className="hidden h-40 w-28 shrink-0 border-2 border-foreground object-cover sm:block"
        />
      )}
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="font-comic text-xl tracking-wide text-primary-foreground">
          <span className="inline-block -rotate-2 border-2 border-foreground bg-primary px-2">
            {eyebrow}
          </span>
        </p>
        {owner ? (
          <h1 className="font-display text-7xl leading-[0.85] sm:text-8xl">{owner.name}</h1>
        ) : (
          <Skeleton className="h-20 w-72" />
        )}
        {owner?.native && <p className="text-muted-foreground">{owner.native}</p>}
        {owner && (
          <a
            href={owner.siteUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 font-meta text-xs underline hover:no-underline"
          >
            On AniList <ExternalLinkIcon className="size-3" />
          </a>
        )}
        {children}
      </div>
    </header>
  )
}
