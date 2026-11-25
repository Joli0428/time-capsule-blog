import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import Modal from '../../components/Modal'
import { Field } from '../../components/Field'
import { toMessage } from '../../lib/errors'

/** US4 Create a group — Figma: Overlay / createGroup. Writes two tables, so it uses rpc(). */
export default function CreateGroupDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('群組名稱不能空白')
    if (name.trim().length > 50) return setError('群組名稱最多 50 個字')
    setPending(true)
    // create_group inserts app_group + group_member(role = creator) in ONE transaction
    const { data: groupId, error } = await supabase.rpc('create_group', { p_group_name: name.trim() })
    setPending(false)
    if (error) return setError(toMessage(error))
    navigate(`/groups/${groupId}?members=1`) // open the drawer so the new invite code is visible
  }

  return (
    <Modal title="建立群組" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <Field label="群組名稱" placeholder="例如：朋友圈" maxLength={50} autoFocus
          value={name} onChange={(e) => { setName(e.target.value); setError('') }} error={error} />
        <p className="form-note">建立後會產生邀請碼，分享給朋友就能加入。</p>
        <div className="dialog__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>取消</button>
          <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? '建立中…' : '建立群組'}</button>
        </div>
      </form>
    </Modal>
  )
}
