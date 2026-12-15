import { useSyncExternalStore } from 'react'

// One shared 1s ticker for every countdown on the page.
let now = Math.floor(Date.now() / 1000)
let timer: ReturnType<typeof setInterval> | undefined
const subs = new Set<() => void>()

function subscribe(cb: () => void) {
  subs.add(cb)
  if (subs.size === 1) {
    now = Math.floor(Date.now() / 1000)
    timer = setInterval(() => {
      now = Math.floor(Date.now() / 1000)
      subs.forEach((s) => s())
    }, 1000)
  }
  return () => {
    subs.delete(cb)
    if (!subs.size) clearInterval(timer)
  }
}

export const useNow = () =>
  useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  )

export function formatCountdown(sec: number) {
  if (sec <= 0) return 'aired'
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const p = (n: number) => String(n).padStart(2, '0')
  return d ? `${d}d ${p(h)}h ${p(m)}m` : `${p(h)}h ${p(m)}m ${p(s)}s`
}

/** Renders after mount only (server snapshot is null) so SSR and hydration agree. */
export function Countdown({ to, className }: { to: number; className?: string }) {
  const t = useNow()
  return (
    <time dateTime={new Date(to * 1000).toISOString()} className={className}>
      {t === null ? '--' : formatCountdown(to - t)}
    </time>
  )
}
