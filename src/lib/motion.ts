import { useReducedMotion } from 'motion/react'

/** Keep JS animations tied to the same tokens as the CSS interaction states. */
export function useMotionSettings() {
  const reduced = useReducedMotion() === true
  const styles = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const number = (name: string, fallback: number) => parseFloat(styles?.getPropertyValue(name) ?? '') || fallback
  return {
    reduced,
    duration: reduced ? 0 : number('--motion-duration', 200) / 1000,
    pageDuration: reduced ? 0 : number('--motion-duration-page', 420) / 1000,
    stagger: reduced ? 0 : number('--motion-stagger', 60) / 1000,
    distance: reduced ? 0 : number('--motion-distance', 20),
    tapScale: reduced ? 1 : number('--motion-tap-scale', .97),
    hoverScale: reduced ? 1 : number('--motion-hover-scale', 1.02),
    ease: 'easeOut' as const,
  }
}
