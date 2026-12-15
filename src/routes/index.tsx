import { createFileRoute, redirect } from '@tanstack/react-router'
import { currentSeason } from '@/lib/season'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    const { season, year } = currentSeason()
    throw redirect({
      to: '/season/$year/$season',
      params: { year: String(year), season: season.toLowerCase() },
    })
  },
})
