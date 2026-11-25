import { useEffect, type ReactNode } from 'react'
import closeIcon from '../assets/figma/close.svg'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: 'dialog' | 'drawer' | 'side'
}

/** Figma: Overlay dimmer + Dialog (centered) or the right-side drawer (成員與邀請碼). */
export default function Modal({ title, onClose, children, variant = 'dialog' }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className={variant === 'drawer' ? 'dimmer dimmer--right' : variant === 'side' ? 'dimmer dimmer--side' : 'dimmer'}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={variant === 'side' ? 'dialog dialog--side' : variant} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className="dialog__title">{title}</h2>
        <button className="dialog__close" onClick={onClose} aria-label="關閉">
          <img src={closeIcon} alt="" width={24} height={24} />
        </button>
        {children}
      </div>
    </div>
  )
}
