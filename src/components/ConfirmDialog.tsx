import { useState } from 'react'
import Modal from './Modal'

type Props = {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => Promise<string | null> // returns an error message, or null on success
  onClose: () => void
}

/** Figma: Overlay / deleteCapsule, deleteGroup, leaveGroup, deletePost … */
export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleConfirm() {
    setPending(true)
    setError('')
    const err = await onConfirm()
    setPending(false)
    if (err) setError(err)
  }

  return (
    <Modal title={title} onClose={onClose} className="dialog--confirm">
      <p className="form-note" style={{ whiteSpace: 'pre-line' }}>{message}</p>
      {error && <p className="field__error">{error}</p>}
      <div className="dialog__actions">
        <button className="btn btn--secondary" onClick={onClose} disabled={pending}>取消</button>
        <button className="btn btn--warning" onClick={handleConfirm} disabled={pending}>
          {pending ? '處理中…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
