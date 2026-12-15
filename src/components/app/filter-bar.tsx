import { useRef } from 'react'
import { LayoutGridIcon, ListIcon, SearchIcon } from 'lucide-react'
import { GENRES, type FilterSearch } from '@/lib/filters'
import { effectiveSort, type Sort } from '@/lib/queries'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const SORT_LABELS: Record<Sort, string> = {
  SEARCH_MATCH: 'Relevance',
  POPULARITY_DESC: 'Popular',
  SCORE_DESC: 'Score',
  TITLE_ROMAJI: 'Title',
  START_DATE_DESC: 'Start date',
}

/** Controlled by URL search params; `onChange` should write them back (replace). */
export function FilterBar({
  value,
  onChange,
}: {
  value: FilterSearch
  onChange: (patch: Partial<FilterSearch>) => void
}) {
  // shortcut: text box is uncontrolled, so back/forward won't repaint `q`; fine until it bites.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const sort = effectiveSort(value.sort, value.q)
  const view = value.view ?? 'grid'

  return (
    <div className="flex flex-wrap items-center gap-3 border-y-2 border-foreground py-3">
      <InputGroup className="w-full border-foreground sm:w-60">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label="Search titles"
          placeholder="Search titles"
          defaultValue={value.q ?? ''}
          onChange={(e) => {
            clearTimeout(timer.current)
            const q = e.target.value || undefined
            timer.current = setTimeout(() => onChange({ q }), 300)
          }}
        />
      </InputGroup>

      <ToggleGroup
        variant="outline"
        spacing={0}
        aria-label="Sort"
        value={[sort]}
        onValueChange={([s]) => s && onChange({ sort: s as Sort })}
      >
        {(Object.keys(SORT_LABELS) as Sort[])
          .filter((s) => s !== 'SEARCH_MATCH' || value.q)
          .map((s) => (
            <ToggleGroupItem key={s} value={s}>
              {SORT_LABELS[s]}
            </ToggleGroupItem>
          ))}
      </ToggleGroup>

      <Combobox
        items={GENRES}
        value={value.genre ?? null}
        onValueChange={(g) => onChange({ genre: g ?? undefined })}
      >
        <ComboboxInput
          placeholder="Genre"
          aria-label="Genre"
          showClear
          className="w-44 border-foreground"
        />
        <ComboboxContent>
          <ComboboxEmpty>No genre found</ComboboxEmpty>
          <ComboboxList>
            {(g: string) => (
              <ComboboxItem key={g} value={g}>
                {g}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      <ToggleGroup
        variant="outline"
        aria-label="Layout"
        spacing={0}
        className="ml-auto"
        value={[view]}
        onValueChange={([v]) => v && onChange({ view: v as 'grid' | 'list' })}
      >
        <ToggleGroupItem value="grid" aria-label="Grid view">
          <LayoutGridIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label="List view">
          <ListIcon />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
