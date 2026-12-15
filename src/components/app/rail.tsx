import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  BookmarkIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  LogOutIcon,
  RefreshCwIcon,
  SearchIcon,
} from 'lucide-react'
import { CLIENT_ID, loginUrl, logout, pullList, useAccount } from '@/lib/account'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { currentSeason, nextSeason, prevSeason, seasonLabel, seasonStartUnix } from '@/lib/season'
import { TITLE_LANGS, setTitleLang, useTitleLang, type TitleLang } from '@/lib/media'
import { useWatchlist } from '@/lib/watchlist'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Countdown } from './countdown'

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Connect button, or the signed-in user with Sync / Log out. Hidden when no client id is set. */
function AniListAccount() {
  const account = useAccount()
  const [syncing, setSyncing] = useState(false)
  if (!account) {
    if (!CLIENT_ID) return null
    return (
      <a href={loginUrl()} className={cn(buttonVariants({ size: 'sm' }), 'w-full rounded-sm')}>
        Connect AniList
      </a>
    )
  }
  const sync = async () => {
    setSyncing(true)
    try {
      const added = await pullList()
      toast.add({
        type: 'success',
        title: 'Synced with AniList',
        description: `${added} new shows.`,
      })
    } catch (e) {
      toast.add({
        type: 'error',
        title: 'AniList sync failed',
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setSyncing(false)
    }
  }
  return (
    <div className="flex items-center gap-2 text-sidebar-foreground">
      {account.user.avatar && (
        <img src={account.user.avatar} alt="" className="size-7 rounded-sm object-cover" />
      )}
      <span className="min-w-0 flex-1 truncate text-sm">{account.user.name}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Sync with AniList"
        disabled={syncing}
        onClick={sync}
      >
        {syncing ? <Spinner /> : <RefreshCwIcon />}
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Disconnect AniList" onClick={logout}>
        <LogOutIcon />
      </Button>
    </div>
  )
}

export function AnnouncementStrip() {
  const next = nextSeason(currentSeason())
  return (
    <div className="halftone relative bg-primary px-4 py-1.5 text-center font-meta text-xs text-primary-foreground">
      <span className="relative bg-primary px-2">
        {seasonLabel(next)} starts in{' '}
        <Countdown to={seasonStartUnix(next)} className="font-bold tabular-nums" />
      </span>
    </div>
  )
}

export function Rail() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const { setOpenMobile } = useSidebar()
  const { items } = useWatchlist()
  const lang = useTitleLang()
  const cur = currentSeason()
  const seasons = [prevSeason(cur), cur, nextSeason(cur)]
  const seasonPath = (s: typeof cur) => `/season/${s.year}/${s.season.toLowerCase()}`

  const nav = [
    { to: '/airing', label: 'Airing', icon: CalendarClockIcon },
    { to: '/search', label: 'Search', icon: SearchIcon },
    { to: '/watchlist', label: 'Watchlist', icon: BookmarkIcon, count: items.length },
  ] as const

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="relative overflow-hidden p-4">
        <div className="halftone pointer-events-none absolute inset-0 text-white/15" aria-hidden />
        <Link
          to="/"
          className="relative rounded-sm font-display text-6xl leading-none tracking-tight focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          KOMA<span className="text-sidebar-primary">.</span>
          <span className="block font-comic text-sm tracking-wide text-sidebar-primary">
            コマ · seasonal anime
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Seasons</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {seasons.map((s) => (
                <SidebarMenuItem key={seasonPath(s)}>
                  <SidebarMenuButton
                    isActive={path === seasonPath(s)}
                    render={
                      <Link
                        to="/season/$year/$season"
                        params={{ year: String(s.year), season: s.season.toLowerCase() }}
                        onClick={() => setOpenMobile(false)}
                      />
                    }
                  >
                    <CalendarDaysIcon /> {seasonLabel(s)}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Browse</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((n) => (
                <SidebarMenuItem key={n.to}>
                  <SidebarMenuButton
                    isActive={path === n.to}
                    render={<Link to={n.to} onClick={() => setOpenMobile(false)} />}
                  >
                    <n.icon /> {n.label}
                  </SidebarMenuButton>
                  {'count' in n && n.count > 0 && <SidebarMenuBadge>{n.count}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <AniListAccount />
        <label className="font-meta text-xs text-sidebar-foreground/70" htmlFor="title-lang">
          Titles
        </label>
        <Select
          items={TITLE_LANGS.map((l) => ({ value: l, label: cap(l) }))}
          value={lang}
          onValueChange={(v) => setTitleLang(v as TitleLang)}
        >
          <SelectTrigger
            id="title-lang"
            className="w-full rounded-sm border-sidebar-border text-sidebar-foreground"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TITLE_LANGS.map((l) => (
              <SelectItem key={l} value={l}>
                {cap(l)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SidebarFooter>
    </Sidebar>
  )
}
