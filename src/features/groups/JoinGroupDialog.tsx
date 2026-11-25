import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import Modal from '../../components/Modal'
import { Field } from '../../components/Field'
import { toMessage } from '../../lib/errors'

/** US4 Join with an invite code — Figma: Overlay / joinGroup, joinError.
 *  Not a member yet = cannot read app_group, so the lookup happens inside join_group(). */
export default function JoinGroupDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!code.trim()) return setError('請輸入邀請碼')
    setPending(true)
    const { data: groupId, error } = await supabase.rpc('join_group', { p_invite_code: code.trim() })
    setPending(false)
    if (error) return setError(toMessage(error))
    navigate(`/groups/${groupId}`)
  }

  return (
    <Modal title="透過邀請碼加入" onClose={onClose} className="dialog--group-form">
      <form onSubmit={handleSubmit} noValidate>
        <Field label="邀請碼" placeholder="例如：LUNA26" maxLength={10} autoFocus autoCapitalize="characters"
          style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}
          value={code} onChange={(e) => { setCode(e.target.value); setError('') }} error={error} />
        <div className="dialog__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>取消</button>
          <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? '加入中…' : '加入'}</button>
        </div>
      </form>
    </Modal>
  )
}
