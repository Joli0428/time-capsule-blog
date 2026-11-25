import Modal from '../../components/Modal'
import { formatTaipei } from '../../lib/stage'

/** Figma: Overlay / readA, readB, readSelf, readPersonal — the reading card after unlock. */
export default function ReadDialog({ author, content, updatedAt, onClose }: {
  author: string
  content: string
  updatedAt: string
  onClose: () => void
}) {
  return (
    <Modal title={author === '我' ? '我的投稿' : `${author} 的投稿`} onClose={onClose} className="dialog--submission dialog--read">
      <p className="form-note">最新更新：{formatTaipei(updatedAt)}</p>
      <p className="read-content">{content}</p>
    </Modal>
  )
}
