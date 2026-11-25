import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion, useIsPresent } from 'motion/react'
import { useMotionSettings } from '../lib/motion'
import closeIcon from '../assets/figma/close.svg'
import closeHoverIcon from '../assets/figma/close-hover.svg'

const modalStack: HTMLElement[] = []
let previousOverflow = ''
let previousRootInert = false

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: 'dialog' | 'drawer' | 'side'
  className?: string
}

/** Figma: Overlay dimmer + Dialog (centered) or the right-side drawer (成員與邀請碼). */
export default function Modal({ title, onClose, children, variant = 'dialog', className = '' }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const returnFocus = useRef(document.activeElement as HTMLElement | null)
  const close = useRef(onClose)
  const titleId = useId()
  const present = useIsPresent()
  const { duration, distance, reduced, ease } = useMotionSettings()
  const offset = variant === 'drawer' ? { x: reduced ? 0 : '100%', y: 0, scale: 1 }
    : variant === 'side' ? { x: distance, y: 0, scale: 1 } : { x: 0, y: distance, scale: reduced ? 1 : .98 }
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    const el = panel.current!
    const previousFocus = returnFocus.current
    if (!modalStack.length) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      const root = document.getElementById('root')
      previousRootInert = root?.inert ?? false
      if (root) root.inert = true
    }
    modalStack.push(el)
    const underlay = modalStack.at(-2)
    if (underlay) underlay.inert = true
    const focusable = () => Array.from(el.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'))
      .filter((node) => node.getClientRects().length > 0)
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[autofocus]') ?? focusable()[0] ?? el).focus()
    const onKey = (e: KeyboardEvent) => {
      if (modalStack.at(-1) !== el) return
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close.current() }
      if (e.key !== 'Tab') return
      const nodes = focusable()
      const first = nodes[0] ?? el
      const last = nodes.at(-1) ?? el
      if (e.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (document.activeElement === last || !el.contains(document.activeElement))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      modalStack.splice(modalStack.indexOf(el), 1)
      const active = modalStack.at(-1)
      if (active) active.inert = false
      if (!modalStack.length) {
        document.body.style.overflow = previousOverflow
        const root = document.getElementById('root')
        if (root) root.inert = previousRootInert
      }
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration, ease }}
      style={{ pointerEvents: present ? 'auto' : 'none' }}
      className={variant === 'drawer' ? 'dimmer dimmer--right' : variant === 'side' ? 'dimmer dimmer--side' : 'dimmer'}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div ref={panel} tabIndex={-1} initial={{ opacity: 0, ...offset }} animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        exit={{ opacity: 0, ...offset }} transition={{ duration, ease }}
        className={`${variant === 'side' ? 'dialog dialog--side' : variant} ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className="dialog__title">{title}</h2>
        <button type="button" className="dialog__close" onClick={onClose} aria-label="關閉">
          <img className="dialog__close-default" src={closeIcon} alt="" />
          <img className="dialog__close-hover" src={closeHoverIcon} alt="" />
        </button>
        {children}
      </motion.div>
    </motion.div>, document.body
  )
}
