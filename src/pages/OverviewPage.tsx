import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth/AuthContext'
import Carousel from '../components/Carousel'
import CreateGroupDialog from '../features/groups/CreateGroupDialog'
import JoinGroupDialog from '../features/groups/JoinGroupDialog'
import { toMessage } from '../lib/errors'
import type { MyGroup } from '../lib/types'
import personalArt from '../assets/figma/cluster-personal.svg'
import friendsArt from '../assets/figma/cluster-friends.svg'
import travelArt from '../assets/figma/cluster-travel.svg'

const GROUP_ART = [friendsArt, travelArt]

/** US4 — Figma: Page / overview / 星群總覽 (and overviewEmpty). First card is 我的星群. */
export default function OverviewPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [groups, setGroups] = useState<MyGroup[] | null>(null)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<'create' | 'join' | null>(null)
  const uid = session?.user.id

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    // nested select: my group_member rows -> app_group (follows the FK)
    supabase
      .from('group_member')
      .select('role, app_group(group_id, group_name, invite_code)')
      .eq('user_id', uid)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) return setError(toMessage(error))
        const rows = (data ?? []) as unknown as MyGroup[]
        rows.sort((a, b) => a.app_group.group_id - b.app_group.group_id)
        setGroups(rows)
      })
    return () => {
      cancelled = true
    }
  }, [uid])

  return (
    <>
      <div className="page-header page-header--overview">
        <h1 className="page-title">星群總覽</h1>
        <div className="page-header__actions">
          <button className="btn btn--secondary" onClick={() => setDialog('create')}>建立群組</button>
          <button className="btn btn--secondary" onClick={() => setDialog('join')}>邀請碼加入</button>
        </div>
      </div>

      {error && <p className="field__error">{error}</p>}
      {groups === null && !error && <p className="muted">載入中…</p>}

      {groups !== null && (
        <>
          <Carousel>
            <button className="object-card object-card--cluster" onClick={() => navigate('/personal')}>
              <span className="object-card__art cluster-art cluster-art--personal">
                <img src={personalArt} alt="" />
              </span>
              <span className="object-card__name">我的星群</span>
            </button>
            {groups.map((g, i) => (
              <button key={g.app_group.group_id} className="object-card object-card--cluster"
                onClick={() => navigate(`/groups/${g.app_group.group_id}`)}>
                <span className={`object-card__art cluster-art cluster-art--${i % GROUP_ART.length === 0 ? 'friends' : 'travel'}`}>
                  <img src={GROUP_ART[i % GROUP_ART.length]} alt="" />
                </span>
                <span className="object-card__name">{g.app_group.group_name}</span>
              </button>
            ))}
          </Carousel>
          {groups.length === 0 && (
            <p className="muted" style={{ textAlign: 'center' }}>
              還沒有群組。建立一個群組，或輸入朋友給你的邀請碼加入吧！
            </p>
          )}
        </>
      )}

      <AnimatePresence mode="wait">
      {dialog === 'create' && <CreateGroupDialog key="create" onClose={() => setDialog(null)} />}
      {dialog === 'join' && <JoinGroupDialog key="join" onClose={() => setDialog(null)} />}
      </AnimatePresence>
    </>
  )
}
