# Koma

**コマ · a seasonal anime chart.** Browse what's airing this season, see when the next episode drops, and keep a watchlist that can sync with AniList.

Data comes from the [AniList GraphQL API](https://docs.anilist.co).

## Features

- **Season charts.** TV, movies, OVA/ONA, and leftovers carried over from last season. Filter by genre, sort, search, and switch between grid and list views.
- **Airing this week.** A day-by-day schedule in your local timezone with live countdowns. Filter it to your watchlist.
- **Detail pages.** Synopsis, score and status charts, cast and crew, tags, related shows, recommendations, trailer, and streaming links.
- **Studio and staff pages.** Every studio, staff member, and voice actor links to the rest of their work.
- **Watchlist.** Bookmark any show. Sequels of shows you've saved are flagged automatically. Export and import the list as JSON.
- **AniList sync (optional).** Sign in to import your list, and new bookmarks are written back to AniList as Planning. Koma never overwrites or deletes an entry that has progress or a score.
- **⌘K / Ctrl+K** command menu, and romaji, English, or native titles.

## Getting started

Requires [Bun](https://bun.sh).

```bash
bun install
bun --bun run dev   # http://localhost:3000
```

### AniList sign-in (optional)

1. Create a client at [anilist.co/settings/developer](https://anilist.co/settings/developer). Set the redirect URL to `http://localhost:3000/auth/anilist`, plus your production URL if you deploy.
2. Add the client id to `.env`:

   ```bash
   VITE_ANILIST_CLIENT_ID=12345
   ```

Without it, the Connect button stays hidden and the watchlist works locally. The token and watchlist are stored only in your browser's localStorage.

## Scripts

| Command             | What it does                         |
| ------------------- | ------------------------------------ |
| `bun --bun run dev` | Dev server on port 3000              |
| `bun run build`     | Production build (Nitro, `.output/`) |
| `bun run test`      | Unit tests (Vitest)                  |
| `bun run check`     | Lint, format check, and typecheck    |

The production build is a self-contained Node server: run `node .output/server/index.mjs`.

## Stack

[TanStack Start](https://tanstack.com/start) (SSR, file-based routing), TanStack Query, React 19 with the React Compiler, Tailwind CSS v4, shadcn/ui on Base UI, Recharts, and Zod. Linting and formatting use oxlint and oxfmt.

## Project layout

```
src/
  routes/           pages: season, airing, search, watchlist, anime, studio, staff, auth callback
  lib/              AniList client and queries, watchlist and account stores, season math
  components/app/   Koma components (cards, grid, rail, filters, command menu)
  components/ui/    shadcn/ui primitives
```

Notes on the visual language are in [DESIGN.md](DESIGN.md).

## Credits

Anime data and images belong to [AniList](https://anilist.co) and the respective rights holders. Koma is not affiliated with AniList.
