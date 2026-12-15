import { createFileRoute } from '@tanstack/react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { parseId } from '@/lib/media'
import { studioPage } from '@/lib/queries'
import { InfiniteGrid } from '@/components/app/infinite-grid'
import { OwnerHeader } from '@/components/app/owner-header'

export const Route = createFileRoute('/studio/$id')({
  loader: async ({ context, params }) => {
    const opts = studioPage(parseId(params.id))
    // retry:false so a rate-limited SSR pass doesn't block; the client retries.
    await context.queryClient.prefetchInfiniteQuery({ ...opts, retry: false })
    return context.queryClient.getQueryData(opts.queryKey)?.pages[0]?.owner?.name
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData ?? 'Studio'} · Koma` }] }),
  component: StudioPage,
})

function StudioPage() {
  const options = studioPage(parseId(Route.useParams().id))
  const q = useInfiniteQuery(options)
  return (
    <div className="flex flex-col gap-8">
      <OwnerHeader eyebrow="Studio!" owner={q.data?.pages[0]?.owner} />
      <InfiniteGrid options={options} />
    </div>
  )
}
