import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import Breadcrumb from '../components/Breadcrumb'
import MembersDrawer from '../features/groups/MembersDrawer'
import CapsuleList from '../features/capsules/CapsuleList'
import { toMessage } from '../lib/errors'
import type { Group } from '../lib/types'

/** US4 / US5 — Figma: Page / group / 朋友圈, groupMember / 旅行夥伴 */
export default function GroupPage() {
  const { groupId } = useParams()
  const id = Number(groupId)
  const [params, setParams] = useSearchParams()
  const [group, setGroup] = useState<Group | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const membersOpen = params.get('members') === '1'

  useEffect(() => {
    let cancelled = false
    // RLS: only current members can read the group row
    supabase
      .from('app_group')
      .select('group_id, group_name, invite_code')
      .eq('group_id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error) return setError(toMessage(error))
        if (!data) return setError('找不到這個群組，或你已經不是成員了。')
        setGroup(data as Group)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <p className="muted" style={{ marginTop: 48 }}>載入中…</p>
  if (!group) {
    return (
      <>
        <Breadcrumb back="/overview" items={[{ label: '星群總覽', to: '/overview' }]} />
        <p className="field__error" style={{ marginTop: 32 }}>{error}</p>
      </>
    )
  }

  return (
    <>
      <Breadcrumb back="/overview" items={[{ label: '星群總覽', to: '/overview' }, { label: group.group_name }]} />
      <div className="page-header">
        <h1 className="page-title">{group.group_name}</h1>
        <button className="btn btn--secondary" onClick={() => setParams({ members: '1' })}>成員與邀請碼</button>
      </div>

      <CapsuleList groupId={group.group_id} groupName={group.group_name} />

      <AnimatePresence>
      {membersOpen && <MembersDrawer key="members" group={group} onClose={() => setParams({})} />}
      </AnimatePresence>
    </>
  )
}
