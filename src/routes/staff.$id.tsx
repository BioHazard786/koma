import { createFileRoute } from '@tanstack/react-router'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { parseId } from '@/lib/media'
import { staffPage, type StaffRole } from '@/lib/queries'
import { InfiniteGrid } from '@/components/app/infinite-grid'
import { OwnerHeader } from '@/components/app/owner-header'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const TABS: Record<StaffRole, string> = { staff: 'Staff work', voice: 'Voice roles' }

export const Route = createFileRoute('/staff/$id')({
  validateSearch: z.object({ as: z.enum(['staff', 'voice']).optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ as: search.as ?? 'staff' }),
  loader: async ({ context, params, deps }) => {
    const opts = staffPage(parseId(params.id), deps.as)
    // retry:false so a rate-limited SSR pass doesn't block; the client retries.
    await context.queryClient.prefetchInfiniteQuery({ ...opts, retry: false })
    return context.queryClient.getQueryData(opts.queryKey)?.pages[0]?.owner?.name
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData ?? 'Staff'} · Koma` }] }),
  component: StaffPage,
})

function StaffPage() {
  const id = parseId(Route.useParams().id)
  const as = Route.useSearch().as ?? 'staff'
  const navigate = Route.useNavigate()
  const options = staffPage(id, as)
  // Same person on both tabs, so keep the header while the other tab loads.
  const q = useInfiniteQuery({ ...options, placeholderData: keepPreviousData })
  return (
    <div className="flex flex-col gap-8">
      <OwnerHeader eyebrow="Credits!" owner={q.data?.pages[0]?.owner} />
      <Tabs
        value={as}
        onValueChange={(t) =>
          navigate({ search: { as: t === 'staff' ? undefined : t }, replace: true })
        }
      >
        <TabsList variant="line" className="h-auto! flex-wrap justify-start gap-4 p-0">
          {Object.entries(TABS).map(([k, v]) => (
            <TabsTrigger
              key={k}
              value={k}
              className="flex-none px-0 pb-1 font-display text-2xl tracking-wide sm:text-3xl text-muted-foreground group-data-horizontal/tabs:after:h-1 data-active:text-foreground"
            >
              {v}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <InfiniteGrid options={options} />
    </div>
  )
}
