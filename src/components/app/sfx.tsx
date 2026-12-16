import { WORDS, type SfxWord } from '@/lib/sfx-words'
import { cn } from '@/lib/utils'

/**
 * Static katakana lettering, inline SVG (renders on the server, no script). Height follows the
 * font size (1em). `teal` is the comic-badge look: teal fill, black outline.
 */
export function Sfx({
  word,
  tone = 'ink',
  className,
}: {
  word: SfxWord
  tone?: 'ink' | 'teal'
  className?: string
}) {
  const [w, h, d] = WORDS[word]
  const e = w * 0.036 // outline half-width, as the engine paints it
  return (
    <svg
      aria-hidden
      viewBox={`${-e} ${-e} ${w + 2 * e} ${h + 2 * e}`}
      className={cn(
        'inline-block h-[1em] w-auto',
        tone === 'teal' ? 'fill-primary stroke-foreground' : 'fill-foreground stroke-background',
        className,
      )}
    >
      <path d={d} strokeWidth={2 * e} strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  )
}

/** Pops a word over `el` on the Sakuga canvas. No-op until a Sakuga script has loaded, and under reduced motion. */
export function pop(word: SfxWord, el: Element, teal = false) {
  const fx = window.SakugaFX
  if (!fx) return
  fx.registerWords({ [word]: WORDS[word] })
  const { x, y } = fx.at(el, 1, 0) // top-right corner, in the engine's page coordinates
  fx.sfx(word, x, y, teal ? { col: '#63c8c1', edge: '#000000' } : {})
}
