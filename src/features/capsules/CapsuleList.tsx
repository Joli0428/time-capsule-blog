import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { useAuth } from '../../auth/AuthContext'
import Carousel from '../../components/Carousel'
import Planet, { type Tile } from '../../components/Planet'
import StageBadge from '../../components/StageBadge'
import CapsuleFormDialog from './CapsuleFormDialog'
import { toMessage } from '../../lib/errors'
import { getStage } from '../../lib/stage'
import { toneFor } from '../../lib/tiles'
import type { CapsuleWithMeta, Contributor } from '../../lib/types'

type Row = CapsuleWithMeta & { contributors: Contributor[] }

/** US3 我的星群 (groupId = null) and US5 group planets — Figma: Page / personal, Page / group,
 *  Interactive / List planet / create, empty, one, two, three. */
export default function CapsuleList({ groupId, groupName }: { groupId: number | null; groupName?: string }) {
  const { session } = useAuth()
  const me = session?.user.id
  const navigate = useNavigate()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!me) return
    let cancelled = false
    async function load() {
      let query = supabase
        .from('capsule')
        .select('capsule_id, group_id, user_id, title, deadline_at, unlock_at, app_user!capsule_user_id_fkey(username), app_group(group_name)')
        .order('unlock_at')
      query = groupId === null ? query.is('group_id', null).eq('user_id', me!) : query.eq('group_id', groupId)
      const { data, error } = await query
      if (cancelled) return
      if (error) return setError(toMessage(error))
      const capsules = (data ?? []) as unknown as CapsuleWithMeta[]
      // who has submitted to each planet (names only) -> hexagon tiles
      const lists = await Promise.all(
        capsules.map((c) => supabase.rpc('get_capsule_contributors', { p_capsule_id: c.capsule_id })),
      )
      if (cancelled) return
      setRows(capsules.map((c, i) => ({ ...c, contributors: (lists[i].data ?? []) as Contributor[] })))
    }
    load()
    return () => {
      cancelled = true
    }
  }, [groupId, me])

  function tilesFor(r: Row): Tile[] {
    let other = 0
    return r.contributors.map((c) => {
      const self = c.user_id === me
      return { key: c.user_id, label: self ? '我' : c.username, tone: toneFor(self, self ? 0 : other++) }
    })
  }

  if (error) return <p className="field__error">{error}</p>
  if (rows === null) return <p className="muted">載入中…</p>

  return (
    <>
      <Carousel>
        <button className="object-card" onClick={() => setCreating(true)}>
          <span className="object-card__art" style={{ height: 240 }}>
            <span className="create-planet" aria-hidden>＋</span>
          </span>
          <span className="object-card__name">建立星球</span>
        </button>
        {rows.map((r) => (
          <button key={r.capsule_id} className="object-card" onClick={() => navigate(`/capsules/${r.capsule_id}`)}>
            <span className="object-card__art" style={{ height: 240 }}>
              <Planet tiles={tilesFor(r)} size={226} />
            </span>
            <span className="object-card__name">{r.title}</span>
            <StageBadge stage={getStage(r.deadline_at, r.unlock_at)} />
            {groupId !== null && (
              <span className="object-card__meta">
                建立者：{r.user_id === me ? '我' : r.app_user?.username ?? '已退出的成員'}
              </span>
            )}
          </button>
        ))}
      </Carousel>
      {rows.length === 0 && (
        <p className="muted" style={{ textAlign: 'center' }}>還沒有星球，按「建立星球」寫下第一顆吧！</p>
      )}
      {creating && (
        <CapsuleFormDialog mode="create" groupId={groupId} groupName={groupName} onClose={() => setCreating(false)} />
      )}
    </>
  )
}
