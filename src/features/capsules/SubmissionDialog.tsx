import { useState, type FormEvent } from 'react'
import { supabase } from '../../supabaseClient'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { TextAreaField } from '../../components/Field'
import { toMessage } from '../../lib/errors'
import { formatTaipei } from '../../lib/stage'
import type { Submission } from '../../lib/types'

type Props = {
  capsuleId: number
  userId: string
  existing: Submission | null // null = new submission
  isGroup: boolean
  capsuleTitle: string
  onClose: () => void
  onSaved: () => void
}

/** US3 / US5 my submission — Figma: Overlay / writePersonal, writeGroup, editOwn,
 *  deletePost, deletePersonalPost. Only before deadline_at (RLS enforces it too). */
export default function SubmissionDialog({ capsuleId, userId, existing, isGroup, capsuleTitle, onClose, onSaved }: Props) {
  const [content, setContent] = useState(existing?.content ?? '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!content.trim()) return setError('投稿內容不能空白')
    setPending(true)
    if (existing) {
      // updated_at is set by a trigger only when the content really changes
      const { data, error } = await supabase
        .from('submission')
        .update({ content })
        .eq('capsule_id', capsuleId)
        .eq('user_id', userId)
        .select('capsule_id')
      setPending(false)
      if (error) return setError(toMessage(error))
      if (!data?.length) return setError('修改失敗：投稿可能已經截止了')
    } else {
      const { error } = await supabase.from('submission').insert({ capsule_id: capsuleId, user_id: userId, content })
      setPending(false)
      if (error) return setError(toMessage(error))
    }
    onSaved()
  }

  async function remove(): Promise<string | null> {
    const { data, error } = await supabase
      .from('submission')
      .delete()
      .eq('capsule_id', capsuleId)
      .eq('user_id', userId)
      .select('capsule_id')
    if (error) return toMessage(error)
    if (!data?.length) return '刪除失敗：投稿可能已經截止了'
    onSaved()
    return null
  }

  if (confirmDelete) {
    return (
      <ConfirmDialog
        title="刪除自己的投稿？"
        message={isGroup ? '刪除後，這顆星球上就不會有你的板塊。截止前你仍可以重新投稿。' : '刪除後無法復原。截止前你仍可以重新投稿。'}
        confirmLabel="刪除"
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    )
  }

  return (
    <Modal title={existing ? '修改我的投稿' : '新增我的投稿'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="form-note" style={{ marginBottom: 20 }}>{capsuleTitle}</p>
        <TextAreaField label="投稿內容" placeholder="寫下此刻想留給未來的話…" autoFocus
          value={content} onChange={(e) => { setContent(e.target.value); setError('') }} error={error} />
        <p className="form-note">
          {existing ? `最新更新：${formatTaipei(existing.updated_at)}` : '截止前都可以修改或刪除；解鎖後才會被看到。'}
        </p>
        {existing ? (
          <div className="dialog__stack">
            <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? '儲存中…' : '儲存修改'}</button>
            <button type="button" className="btn btn--warning" onClick={() => setConfirmDelete(true)}>刪除自己的投稿</button>
          </div>
        ) : (
          <div className="dialog__actions">
            <button type="button" className="btn btn--secondary" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? '送出中…' : '送出投稿'}</button>
          </div>
        )}
      </form>
    </Modal>
  )
}
