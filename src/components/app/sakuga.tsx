import { useEffect, type DetailedHTMLProps, type HTMLAttributes } from 'react'

/** Vendored Sakuga VFX custom elements (public/sakuga-vfx, MIT). */
type SakugaName = 'button' | 'toggle'

// Canvas FX colours: the engine's "Manga Ink" palette with Koma teal. CSS colours come from --sk-* in styles.css.
const PALETTE = {
  fill: '#ffffff',
  shade: '#abe4de',
  shadeDeep: '#63c8c1',
  line: '#000000',
  ink: '#000000',
  accent: '#267b7a',
  sfx: ['#000000', '#ffffff'],
}

declare global {
  interface Window {
    SakugaFX?: {
      P: typeof PALETTE
      at: (el: Element, fx?: number, fy?: number) => { x: number; y: number }
      registerWords: (words: Record<string, readonly [number, number, string]>) => void
      sfx: (
        word: string,
        x: number,
        y: number,
        opts?: { size?: number; rot?: number; col?: string; edge?: string },
      ) => void
    }
  }
}

const loaded = new Set<SakugaName>()

/** Loads a Sakuga element's script once per page (client only; SSR renders the bare tag). */
export function useSakuga(name: SakugaName) {
  useEffect(() => {
    if (loaded.has(name)) return
    loaded.add(name)
    const s = document.createElement('script')
    s.src = `/sakuga-vfx/${name}.js`
    // Mutate P directly: SakugaFX.applyTune() would write inline --sk-* on <html> and beat ours.
    s.onload = () => window.SakugaFX && Object.assign(window.SakugaFX.P, PALETTE)
    document.head.append(s)
  }, [name])
}

type El<P = object> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & P

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'sakuga-button': El<{ variant?: 'secondary' }>
      'sakuga-toggle': El<{ label: string }>
    }
  }
}
