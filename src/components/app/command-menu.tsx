import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useFormatForDisplay, useHotkey } from '@tanstack/react-hotkeys'
import {
  BookmarkIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  LanguagesIcon,
  SearchIcon,
} from 'lucide-react'
import { displayTitle, setTitleLang, TITLE_LANGS, useTitleLang } from '@/lib/media'
import { mediaPage } from '@/lib/queries'
import { currentSeason, nextSeason, prevSeason, seasonLabel } from '@/lib/season'
import {
  CommandDialog,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { Spinner } from '@/components/ui/spinner'

/** ⌘K / Ctrl+K (or "/") palette: jump to pages and search all of AniList. */
export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const navigate = useNavigate()
  const lang = useTitleLang()
  const fmt = useFormatForDisplay()

  useHotkey('Mod+K', () => setOpen((o) => !o), { ignoreInputs: false })
  useHotkey('/', () => setOpen(true))

  // Debounce the network search; the typed text itself updates instantly.
  useEffect(() => {
    const t = setTimeout(() => setTerm(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])
  const q = useInfiniteQuery({ ...mediaPage({ search: term }), enabled: term.length > 1 })
  const results = (q.data?.pages[0]?.media ?? []).filter((m) => !m.isAdult).slice(0, 8)

  const go = (fn: () => void) => {
    fn()
    setOpen(false)
    setSearch('')
  }
  const cur = currentSeason()

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full max-w-72 items-center gap-2 rounded-sm border border-foreground bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <SearchIcon className="size-4" />
        <span className="flex-1 text-left">Search anime…</span>
        <kbd className="hidden rounded-sm border border-foreground bg-muted px-1.5 font-meta text-[0.625rem] text-foreground sm:inline">
          {fmt('Mod+K')}
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search Koma"
        description="Jump to a page or search AniList"
      >
        {/* AniList ranks results itself, so cmdk must not re-filter them. */}
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search anime or jump to…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {q.isFetching ? <Spinner className="mx-auto" /> : 'No results.'}
            </CommandEmpty>

            {term.length > 1 && results.length > 0 && (
              <CommandGroup heading="Anime">
                {results.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={`anime-${m.id}`}
                    onSelect={() =>
                      go(() => navigate({ to: '/anime/$id', params: { id: String(m.id) } }))
                    }
                  >
                    <img
                      src={m.coverImage.large}
                      alt=""
                      className="h-10 w-7 shrink-0 border border-foreground object-cover"
                    />
                    <span className="truncate">{displayTitle(m.title, lang)}</span>
                    <CommandShortcut>{m.seasonYear ?? ''}</CommandShortcut>
                  </CommandItem>
                ))}
                <CommandItem
                  value="search-all"
                  onSelect={() => go(() => navigate({ to: '/search', search: { q: term } }))}
                >
                  <SearchIcon /> All results for “{term}”
                </CommandItem>
              </CommandGroup>
            )}

            <PageItems
              filter={search}
              go={go}
              items={[
                ...[prevSeason(cur), cur, nextSeason(cur)].map((s) => ({
                  label: seasonLabel(s),
                  icon: CalendarDaysIcon,
                  run: () =>
                    navigate({
                      to: '/season/$year/$season',
                      params: { year: String(s.year), season: s.season.toLowerCase() },
                    }),
                })),
                {
                  label: 'Airing this week',
                  icon: CalendarClockIcon,
                  run: () => navigate({ to: '/airing' }),
                },
                { label: 'Search', icon: SearchIcon, run: () => navigate({ to: '/search' }) },
                {
                  label: 'Watchlist',
                  icon: BookmarkIcon,
                  run: () => navigate({ to: '/watchlist' }),
                },
              ]}
            />
            <CommandSeparator />
            <PageItems
              heading="Title language"
              filter={search}
              go={go}
              items={TITLE_LANGS.map((l) => ({
                label: `Titles: ${l[0].toUpperCase()}${l.slice(1)}`,
                icon: LanguagesIcon,
                checked: l === lang,
                run: () => setTitleLang(l),
              }))}
            />
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

type PageItem = { label: string; icon: typeof SearchIcon; run: () => void; checked?: boolean }

/** Static commands, filtered by plain substring since cmdk filtering is off. */
function PageItems({
  heading = 'Go to',
  items,
  filter,
  go,
}: {
  heading?: string
  items: PageItem[]
  filter: string
  go: (fn: () => void) => void
}) {
  const shown = items.filter((i) => i.label.toLowerCase().includes(filter.trim().toLowerCase()))
  if (!shown.length) return null
  return (
    <CommandGroup heading={heading}>
      {shown.map((i) => (
        <CommandItem
          key={i.label}
          value={i.label}
          data-checked={i.checked}
          onSelect={() => go(i.run)}
        >
          <i.icon /> {i.label}
        </CommandItem>
      ))}
    </CommandGroup>
  )
}
