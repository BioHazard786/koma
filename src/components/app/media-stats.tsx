import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import type { MediaDetail } from '@/lib/anilist'
import { compactNumber, fullNumber } from '@/lib/media'
import { cn } from '@/lib/utils'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

// One series per chart: one hue, no legend. Validated for 3:1+ contrast:
// action #63C8C1 on the black card, action-strong #267B7A on the white card.
const TONES = {
  dark: {
    config: { amount: { label: 'Users', color: 'var(--chart-1)' } },
    grid: '#3D3D3D', // ink-soft from DESIGN.md: a recessive rule on black
    // shadcn paints ticks muted-foreground, which is too dim on black.
    className: '[&_.recharts-cartesian-axis-tick_text]:fill-white/70',
  },
  light: {
    config: { amount: { label: 'Users', color: 'var(--chart-2)' } },
    grid: 'var(--input)',
    className: '',
  },
} satisfies Record<string, { config: ChartConfig; grid: string; className: string }>
type Tone = keyof typeof TONES

const STATUS_LABELS: Record<string, string> = {
  CURRENT: 'Watching',
  PLANNING: 'Planning',
  COMPLETED: 'Completed',
  PAUSED: 'Paused',
  DROPPED: 'Dropped',
}

type Stats = NonNullable<MediaDetail['stats']>

export const total = (d: { amount: number }[]) => d.reduce((sum, x) => sum + x.amount, 0)

/** How AniList users scored it, 10–100 in steps of 10. */
export function ScoreChart({
  data,
  tone = 'light',
}: {
  data: NonNullable<Stats['scoreDistribution']>
  tone?: Tone
}) {
  const t = TONES[tone]
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="sr-only">Score distribution</figcaption>
      <ChartContainer config={t.config} className={cn('aspect-auto h-52 w-full', t.className)}>
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={t.grid} />
          <XAxis dataKey="score" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={40}
            allowDecimals={false}
            tickFormatter={(v: number) => compactNumber(v)}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent labelFormatter={(s) => `Score ${s}`} />}
          />
          <Bar dataKey="amount" fill="var(--color-amount)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ChartContainer>
      <TableView
        head={['Score', 'Users']}
        rows={data.map((d) => [String(d.score), fullNumber(d.amount)])}
      />
    </figure>
  )
}

/** How many users are watching, planning, finished or dropped it. */
export function StatusChart({
  data,
  tone = 'light',
}: {
  data: NonNullable<Stats['statusDistribution']>
  tone?: Tone
}) {
  const t = TONES[tone]
  const rows = data.map((d) => ({ ...d, label: STATUS_LABELS[d.status] ?? d.status }))
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="sr-only">Where users are</figcaption>
      <ChartContainer config={t.config} className={cn('aspect-auto h-52 w-full', t.className)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="label" tickLine={false} axisLine={false} width={84} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          <Bar dataKey="amount" fill="var(--color-amount)" radius={[0, 4, 4, 0]} maxBarSize={24}>
            <LabelList
              dataKey="amount"
              position="right"
              className="fill-current"
              fontSize={12}
              formatter={(v) => compactNumber(Number(v))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
      <TableView
        head={['Status', 'Users']}
        rows={rows.map((d) => [d.label, fullNumber(d.amount)])}
      />
    </figure>
  )
}

/** The chart's accessible twin: every value readable without hover or colour. Inherits ink. */
function TableView({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <details className="font-meta text-xs">
      <summary className="cursor-pointer opacity-70 hover:opacity-100">Show as table</summary>
      <table className="mt-2 w-full max-w-xs">
        <thead>
          <tr className="border-b border-current text-left">
            {head.map((h, i) => (
              <th key={h} className={i ? 'py-1 text-right' : 'py-1'}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-current/20">
              {r.map((c, i) => (
                <td key={i} className={i ? 'py-1 text-right tabular-nums' : 'py-1'}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
