import { createFileRoute, redirect } from '@tanstack/react-router'
import { parseAuthHash, pullList } from '@/lib/account'
import { toast } from '@/components/ui/toast'

/** AniList's OAuth redirect lands here with `#access_token=…`; sign in, import, go to the watchlist. */
export const Route = createFileRoute('/auth/anilist')({
  ssr: false, // the token is in the hash, which never reaches the server
  loader: async () => {
    const token = parseAuthHash(window.location.hash)
    history.replaceState(null, '', window.location.pathname) // keep the token out of history
    if (!token) {
      toast.add({
        type: 'error',
        title: "Couldn't connect AniList",
        description: 'No token came back.',
      })
      throw redirect({ to: '/watchlist' })
    }
    try {
      const added = await pullList(token)
      toast.add({
        type: 'success',
        title: 'AniList connected',
        description: `Imported ${added} new show${added === 1 ? '' : 's'}.`,
      })
    } catch (e) {
      toast.add({
        type: 'error',
        title: "Couldn't connect AniList",
        description: e instanceof Error ? e.message : String(e),
      })
    }
    throw redirect({ to: '/watchlist' })
  },
  pendingComponent: () => <p className="text-muted-foreground">Connecting to AniList…</p>,
})
