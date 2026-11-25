import { useReducedMotion } from 'motion/react'

/**
 * Read a CSS time token (e.g. --motion-duration) as milliseconds.
 * The production CSS minifier rewrites "36000ms" as "36s", so the unit must be honoured.
 */
export function cssTimeMs(name: string, fallback: number): number {
  if (typeof document === 'undefined') return fallback
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const value = parseFloat(raw)
  if (!Number.isFinite(value)) return fallback
  return raw.endsWith('ms') ? value : raw.endsWith('s') ? value * 1000 : value
}

/** Keep JS animations tied to the same tokens as the CSS interaction states. */
export function useMotionSettings() {
  const reduced = useReducedMotion() === true
  const styles = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const number = (name: string, fallback: number) => parseFloat(styles?.getPropertyValue(name) ?? '') || fallback
  return {
    reduced,
    duration: reduced ? 0 : cssTimeMs('--motion-duration', 200) / 1000,
    pageDuration: reduced ? 0 : cssTimeMs('--motion-duration-page', 420) / 1000,
    stagger: reduced ? 0 : cssTimeMs('--motion-stagger', 60) / 1000,
    distance: reduced ? 0 : number('--motion-distance', 20),
    tapScale: reduced ? 1 : number('--motion-tap-scale', .97),
    hoverScale: reduced ? 1 : number('--motion-hover-scale', 1.02),
    ease: 'easeOut' as const,
  }
}
