import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, motion, MotionConfig, useAnimate } from 'motion/react'
import { useLocation, useOutlet } from 'react-router-dom'
import Navbar from './Navbar'
import { useMotionSettings } from '../lib/motion'

/** Event delegation includes controls rendered into modal portals. */
function InteractiveSurface({ children }: { children: ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const { reduced, duration, ease, tapScale, hoverScale } = useMotionSettings()
  const control = (target: EventTarget | null) => target instanceof Element
    ? target.closest<HTMLElement>('.btn, .icon-btn, .dialog__close, .calendar__day') : null
  const scale = (element: HTMLElement | null, value: number) => {
    if (!reduced && element && !element.matches(':disabled')) animate(element, { scale: value }, { duration, ease })
  }
  return <div ref={scope}
    onPointerOver={(e) => {
      const el = control(e.target)
      if (e.pointerType === 'mouse' && !el?.contains(e.relatedTarget as Node | null)) scale(el, hoverScale)
    }}
    onPointerOut={(e) => { const el = control(e.target); if (!el?.contains(e.relatedTarget as Node | null)) scale(el, 1) }}
    onPointerDown={(e) => scale(control(e.target), tapScale)}
    onPointerUp={(e) => scale(control(e.target), e.pointerType === 'mouse' ? hoverScale : 1)}
    onPointerCancel={(e) => scale(control(e.target), 1)}
    onFocus={(e) => scale(control(e.target), hoverScale)}
    onBlur={(e) => scale(control(e.target), 1)}>{children}</div>
}

/** Navbar lives outside route animation, so it stays fixed across every page. */
export default function SiteLayout() {
  const { pathname } = useLocation()
  const outlet = useOutlet()
  const { duration, pageDuration, distance, ease } = useMotionSettings()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  return <MotionConfig reducedMotion="user" transition={{ duration, ease }}>
    <InteractiveSurface>
      <Navbar landing={pathname === '/'} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={pathname} initial={{ opacity: 0, y: distance }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -distance / 2 }} transition={{ duration: pageDuration, ease }}>
          {outlet}
        </motion.div>
      </AnimatePresence>
    </InteractiveSurface>
  </MotionConfig>
}
