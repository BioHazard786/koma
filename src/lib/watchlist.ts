import { useSyncExternalStore } from 'react'

const KEY = 'koma:watchlist'
export type WatchItem = { id: number; addedAt: number }

const EMPTY: WatchItem[] = []
let cache: { raw: string | null; items: WatchItem[] } = { raw: null, items: EMPTY }

export function parseWatchlist(raw: string | null): WatchItem[] {
  if (!raw) return EMPTY
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return EMPTY
    return data.filter(
      (x): x is WatchItem => typeof x?.id === 'number' && typeof x?.addedAt === 'number',
    )
  } catch {
    return EMPTY
  }
}

export function toggleItem(items: WatchItem[], id: number, now = Date.now()) {
  return items.some((i) => i.id === id)
    ? items.filter((i) => i.id !== id)
    : [...items, { id, addedAt: now }]
}

// Cached by raw string so getSnapshot returns a stable reference.
function read() {
  const raw = localStorage.getItem(KEY)
  if (raw !== cache.raw) cache = { raw, items: parseWatchlist(raw) }
  return cache.items
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb) // cross-tab sync
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function write(items: WatchItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items))
  emit()
}

/** Union by id; a show saved in both keeps the earlier `addedAt`. */
export function mergeItems(a: WatchItem[], b: WatchItem[]) {
  const byId = new Map(a.map((i) => [i.id, i]))
  for (const i of b) {
    const cur = byId.get(i.id)
    if (!cur || i.addedAt < cur.addedAt) byId.set(i.id, i)
  }
  return [...byId.values()]
}

/** Merges `items` in (never removes); returns how many shows were new. */
export function importItems(items: WatchItem[]) {
  const before = read()
  const merged = mergeItems(before, items)
  write(merged)
  return merged.length - before.length
}

export function exportWatchlist() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(read())], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: 'koma-watchlist.json',
  })
  a.click()
  URL.revokeObjectURL(url)
}

export function toggleWatch(id: number) {
  write(toggleItem(read(), id))
}

export function useWatchlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY)
  return { items, has: (id: number) => items.some((i) => i.id === id) }
}
