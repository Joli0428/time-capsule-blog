import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import arrowLeft from '../assets/figma/arrow-left.svg'
import arrowRight from '../assets/figma/arrow-right.svg'
import { motion } from 'motion/react'
import { useMotionSettings } from '../lib/motion'

/** Figma: Viewport / 橫向星球瀏覽 with Control / Back & Forward arrow. */
export default function Carousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const { pageDuration, distance, stagger, ease } = useMotionSettings()
  const [edges, setEdges] = useState({ start: true, end: true })
  const count = Children.count(children)
  useEffect(() => {
    const el = track.current!
    const update = () => setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    Array.from(el.children).forEach((child) => observer.observe(child))
    el.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); el.removeEventListener('scroll', update) }
  }, [count])
  const scroll = (dir: number) => {
    const el = track.current
    if (!el) return
    const items = Array.from(el.children) as HTMLElement[]
    const offsets = items.map((item) => item.offsetLeft - items[0].offsetLeft)
    const next = dir > 0 ? offsets.find((offset) => offset > el.scrollLeft + 2)
      : offsets.findLast((offset) => offset < el.scrollLeft - 2)
    if (next !== undefined) el.scrollTo({ left: next, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return (
    <div className="carousel">
      <button className="icon-btn icon-btn--back" onClick={() => scroll(-1)} aria-label="上一個" disabled={edges.start}>
        <img src={arrowLeft} alt="" width={24} height={24} />
      </button>
      <div className="carousel__track" ref={track} tabIndex={0} role="region" aria-label="橫向星球瀏覽"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); scroll(e.key === 'ArrowLeft' ? -1 : 1) }
        }}>
        {Children.map(children, (child, index) => <motion.div className="carousel__item"
          initial={{ opacity: 0, y: distance }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: .15 }} transition={{ duration: pageDuration, delay: Math.min(index, 4) * stagger, ease }}>
          {child}
        </motion.div>)}
      </div>
      <button className="icon-btn icon-btn--forward" onClick={() => scroll(1)} aria-label="下一個" disabled={edges.end}>
        <img src={arrowRight} alt="" width={24} height={24} />
      </button>
    </div>
  )
}
