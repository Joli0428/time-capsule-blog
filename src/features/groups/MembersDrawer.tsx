import { AnimatePresence } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../auth/AuthContext'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { toMessage } from '../../lib/errors'
import type { Group, Member } from '../../lib/types'

/** US4 Members, invite code, leave / delete — Figma: Overlay / membersCreator, membersMember,
 *  membersCopied, leaveGroup, deleteGroup. */
export default function MembersDrawer({ group, onClose }: { group: Group; onClose: () => void }) {
  const { session } = useAuth()
  const me = session?.user.id
  const navigate = useNavigate()
  const [members, setMembers] = useState<Member[]>([])
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState<'leave' | 'delete' | null>(null)

  const load = useCallback(async () => {
    // nested select: group_member -> app_user(username), follows the FK
    const { data, error } = await supabase
      .from('group_member')
      .select('user_id, role, app_user(username)')
      .eq('group_id', group.group_id)
    if (error) return setError(toMessage(error))
    const rows = (data ?? []) as unknown as Member[]
    rows.sort((a, b) => (a.role === b.role ? 0 : a.role === 'creator' ? -1 : 1))
    setMembers(rows)
  }, [group.group_id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const myRole = members.find((m) => m.user_id === me)?.role

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(group.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('無法複製，請手動選取邀請碼')
    }
  }

  async function leave(): Promise<string | null> {
    // delete only MY membership row; my submissions stay in the database
    const { data, error } = await supabase
      .from('group_member')
      .delete()
      .eq('group_id', group.group_id)
      .eq('user_id', me!)
      .select()
    if (error) return toMessage(error)
    if (!data?.length) return '退出失敗：你可能已不是成員，或建立者不能退出'
    navigate('/overview', { replace: true })
    return null
  }

  async function deleteGroup(): Promise<string | null> {
    // ON DELETE CASCADE removes group_member, capsule and submission rows too
    const { data, error } = await supabase.from('app_group').delete().eq('group_id', group.group_id).select()
    if (error) return toMessage(error)
    if (!data?.length) return '刪除失敗：只有建立者可以刪除群組'
    navigate('/overview', { replace: true })
    return null
  }

  return (
    <>
      <Modal title="成員與邀請碼" onClose={onClose} variant="drawer">
        <div>
          {members.map((m) => (
            <div className="member-row" key={m.user_id}>
              <span>{m.user_id === me ? '我' : m.app_user?.username ?? '成員'}</span>
              <span className="member-row__role">{m.role === 'creator' ? '建立者' : '成員'}</span>
            </div>
          ))}
        </div>

        <div className="members-drawer__invite">
          <span className="field__label">邀請碼</span>
          <div className="invite">
            <span className="invite__code">{group.invite_code}</span>
            <button className="btn btn--secondary" onClick={copyCode}>{copied ? '已複製' : '複製'}</button>
          </div>
        </div>

        {error && <p className="field__error" style={{ marginTop: 24 }}>{error}</p>}

        <div className="members-drawer__actions">
          {myRole === 'creator' && (
            <>
              <p className="form-note">建立者不能退出群組</p>
              <button className="btn btn--warning" style={{ width: '100%' }} onClick={() => setConfirm('delete')}>刪除群組</button>
            </>
          )}
          {myRole === 'member' && (
            <button className="btn btn--warning" style={{ width: '100%' }} onClick={() => setConfirm('leave')}>退出群組</button>
          )}
        </div>
      </Modal>

      <AnimatePresence mode="wait">
      {confirm === 'leave' && (
        <ConfirmDialog
          key="leave" title="退出群組？"
          message={"退出後無法再查看此群組；\n既有投稿會保留。"}
          confirmLabel="退出群組"
          onConfirm={leave}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm === 'delete' && (
        <ConfirmDialog
          key="delete" title="刪除群組？"
          message="群組內的星球與投稿將一併刪除。"
          confirmLabel="刪除群組"
          onConfirm={deleteGroup}
          onClose={() => setConfirm(null)}
        />
      )}
      </AnimatePresence>
    </>
  )
}
