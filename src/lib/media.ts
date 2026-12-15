import { notFound } from '@tanstack/react-router'
import { useSyncExternalStore } from 'react'
import type { MediaCard } from './anilist'

export type TitleLang = 'romaji' | 'english' | 'native'
export const TITLE_LANGS: TitleLang[] = ['romaji', 'english', 'native']

const KEY = 'koma:title-lang'
const listeners = new Set<() => void>()

function read(): TitleLang {
  const v = localStorage.getItem(KEY)
  return TITLE_LANGS.includes(v as TitleLang) ? (v as TitleLang) : 'romaji'
}
export function setTitleLang(lang: TitleLang) {
  localStorage.setItem(KEY, lang)
  listeners.forEach((l) => l())
}
export function useTitleLang() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      window.addEventListener('storage', cb)
      return () => {
        listeners.delete(cb)
        window.removeEventListener('storage', cb)
      }
    },
    read,
    () => 'romaji' as TitleLang,
  )
}

export function displayTitle(t: MediaCard['title'], lang: TitleLang) {
  return t[lang] || t.romaji || t.english || t.native || 'Untitled'
}

/** AniList descriptions carry HTML; show plain text only (no innerHTML anywhere). */
export function plainText(html: string | null) {
  return (html ?? '')
    .replace(/<br\s*\/?>\n?/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export const hasPrequel = (m: Pick<MediaCard, 'relations'>) =>
  m.relations.edges.some((e) => e.relationType === 'PREQUEL' && e.node.type === 'ANIME')

/** Comic SFX badge: SEQUEL! / AIRING / NEW!, nothing for finished one-offs. */
export const sfx = (m: Pick<MediaCard, 'relations' | 'status'>) =>
  hasPrequel(m)
    ? 'SEQUEL!'
    : m.status === 'RELEASING'
      ? 'AIRING'
      : m.status === 'NOT_YET_RELEASED'
        ? 'NEW!'
        : null

export const sequelIds = (m: Pick<MediaCard, 'relations'>) =>
  m.relations.edges
    .filter((e) => e.relationType === 'SEQUEL' && e.node.type === 'ANIME')
    .map((e) => e.node.id)

export const label = (s: string | null) =>
  s
    ? s
        .replace(/_/g, ' ')
        .replace(/\b(\w)(\w*)/g, (_, a, b) => a + b.toLowerCase())
        .replace(/^Tv/, 'TV')
        .replace(/^Ova$/, 'OVA')
        .replace(/^Ona$/, 'ONA')
    : ''

// Fixed locale + UTC: the server and the browser must print the same text or hydration breaks.
const dateFmt = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const monthFmt = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', timeZone: 'UTC' })

/** AniList dates are partial: "Sep 29, 2023", "Sep 2023", "2023" or null. */
export function fuzzyDate(d: { year: number | null; month: number | null; day: number | null }) {
  if (!d.year) return null
  if (!d.month) return String(d.year)
  const t = Date.UTC(d.year, d.month - 1, d.day ?? 1)
  return (d.day ? dateFmt : monthFmt).format(t)
}

export const fullNumber = (n: number) => n.toLocaleString('en')
export const compactNumber = (n: number) =>
  Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

/** "#1 Highest rated 2023", "#3 Most popular Fall 2023", "#50 Most popular all time". */
export function rankingLabel(r: {
  rank: number
  context: string
  year: number | null
  season: string | null
}) {
  const when = [r.season && label(r.season), r.year].filter(Boolean).join(' ')
  const ctx = r.context[0].toUpperCase() + r.context.slice(1)
  return `#${r.rank} ${ctx}${when ? ` ${when}` : ''}`
}

/** `$id` route param → positive integer, or the router's 404. */
export const parseId = (id: string) => {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0) throw notFound()
  return n
}
