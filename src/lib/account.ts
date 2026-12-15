import { useSyncExternalStore } from 'react'
import { anilist } from './anilist'
import { importItems } from './watchlist'

/** AniList sign-in (OAuth implicit grant): token, profile, and the user's list entries, all in this browser. */
const KEY = 'koma:anilist'
export const CLIENT_ID: string | undefined = import.meta.env.VITE_ANILIST_CLIENT_ID

type Entry = { id: number; status: string }
export type Account = {
  token: string
  user: { id: number; name: string; avatar: string | null }
  /** mediaId → the user's AniList list entry for it. */
  entries: Record<number, Entry>
}

export const loginUrl = () =>
  `https://anilist.co/api/v2/oauth/authorize?client_id=${CLIENT_ID}&response_type=token`

/** `#access_token=…&token_type=Bearer&…` → token, or null if missing or malformed. */
export function parseAuthHash(hash: string): string | null {
  const t = new URLSearchParams(hash.replace(/^#/, '')).get('access_token')
  return t && /^[\w.-]+$/.test(t) ? t : null
}

function parse(raw: string | null): Account | null {
  if (!raw) return null
  try {
    const a = JSON.parse(raw) as Account
    return typeof a?.token === 'string' && typeof a.user?.id === 'number' && a.entries ? a : null
  } catch {
    return null
  }
}

// Cached by raw string so getSnapshot returns a stable reference.
let cache: { raw: string | null; account: Account | null } = { raw: null, account: null }
function read() {
  const raw = localStorage.getItem(KEY)
  if (raw !== cache.raw) cache = { raw, account: parse(raw) }
  return cache.account
}

const listeners = new Set<() => void>()
function write(a: Account | null) {
  if (a) localStorage.setItem(KEY, JSON.stringify(a))
  else localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}
function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb) // cross-tab sync
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

export const useAccount = () => useSyncExternalStore(subscribe, read, () => null)

/** Clears the token only; the local watchlist stays. */
export const logout = () => write(null)

const VIEWER = `query { Viewer { id name avatar { medium } } }`
// Statuses that mean "on my watchlist"; COMPLETED/DROPPED stay on AniList only.
const LIST = /* GraphQL */ `
  query ($userId: Int) {
    MediaListCollection(
      userId: $userId
      type: ANIME
      status_in: [CURRENT, PLANNING, REPEATING, PAUSED]
    ) {
      lists {
        entries {
          id
          mediaId
          status
        }
      }
    }
  }
`

/** Signs in with `token` (or re-syncs the current account) and merges the AniList list into the watchlist. */
export async function pullList(token = read()?.token): Promise<number> {
  if (!token) throw new Error('Not connected to AniList')
  const { Viewer } = await anilist<{
    Viewer: { id: number; name: string; avatar: { medium: string | null } }
  }>(VIEWER, {}, token)
  const { MediaListCollection } = await anilist<{
    MediaListCollection: { lists: { entries: { id: number; mediaId: number; status: string }[] }[] }
  }>(LIST, { userId: Viewer.id }, token)
  const entries = MediaListCollection.lists.flatMap((l) => l.entries)
  write({
    token,
    user: { id: Viewer.id, name: Viewer.name, avatar: Viewer.avatar.medium },
    entries: Object.fromEntries(entries.map((e) => [e.mediaId, { id: e.id, status: e.status }])),
  })
  const now = Date.now()
  return importItems(entries.map((e) => ({ id: e.mediaId, addedAt: now })))
}

const ENTRY = `query ($id: Int) { Media(id: $id) { mediaListEntry { id status } } }`
const SAVE = `mutation ($mediaId: Int) { SaveMediaListEntry(mediaId: $mediaId, status: PLANNING) { id status } }`
const DELETE = `mutation ($id: Int) { DeleteMediaListEntry(id: $id) { deleted } }`

function setEntry(mediaId: number, entry: Entry | undefined) {
  const a = read()
  if (!a) return
  const entries = { ...a.entries }
  if (entry) entries[mediaId] = entry
  else delete entries[mediaId]
  write({ ...a, entries })
}

/**
 * Mirrors a local bookmark toggle to AniList. Never overwrites an existing entry (it may be
 * COMPLETED, with a score) and only deletes PLANNING entries, so AniList progress is never lost.
 * Returns a note when AniList was deliberately left alone.
 */
export async function pushToggle(mediaId: number, added: boolean): Promise<string | undefined> {
  const a = read()
  if (!a) return
  if (added) {
    const { Media } = await anilist<{ Media: { mediaListEntry: Entry | null } }>(
      ENTRY,
      { id: mediaId },
      a.token,
    )
    if (Media.mediaListEntry) {
      setEntry(mediaId, Media.mediaListEntry)
      return
    }
    const { SaveMediaListEntry } = await anilist<{ SaveMediaListEntry: Entry }>(
      SAVE,
      { mediaId },
      a.token,
    )
    setEntry(mediaId, SaveMediaListEntry)
    return
  }
  const entry = a.entries[mediaId]
  if (!entry) return
  if (entry.status !== 'PLANNING')
    return `Still on your AniList list (${entry.status.toLowerCase()}). Next sync brings it back.`
  await anilist(DELETE, { id: entry.id }, a.token)
  setEntry(mediaId, undefined)
}
