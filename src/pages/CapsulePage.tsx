import { AnimatePresence } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth/AuthContext'
import Breadcrumb from '../components/Breadcrumb'
import Planet, { type Tile } from '../components/Planet'
import StageBadge from '../components/StageBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import CapsuleFormDialog from '../features/capsules/CapsuleFormDialog'
import SubmissionDialog from '../features/capsules/SubmissionDialog'
import ReadDialog from '../features/capsules/ReadDialog'
import { toMessage } from '../lib/errors'
import { formatTaipei, getStage, msUntilNextStage } from '../lib/stage'
import { toneFor } from '../lib/tiles'
import type { CapsuleWithMeta, Contributor, Submission } from '../lib/types'

const Planet3D = lazy(() => import('../components/Planet3D'))

type Dialog =
  | { kind: 'write' }
  | { kind: 'edit-capsule' }
  | { kind: 'delete-capsule' }
  | { kind: 'read'; author: string; submission: Submission }

/** US3 / US5 — one page for personal and group planets, three states by time.
 *  Figma: Page / personal* and group* (Submitting, Posted, Waiting, Unlocked). */
export default function CapsulePage() {
  const { capsuleId } = useParams()
  const id = Number(capsuleId)
  const { session } = useAuth()
  const me = session?.user.id
  const navigate = useNavigate()

  const [capsule, setCapsule] = useState<CapsuleWithMeta | null>(null)
  const [contributors, setContributors] = useState<Contributor[]>([])
  const [mine, setMine] = useState<Submission | null>(null) // my submission (readable before deadline)
  const [all, setAll] = useState<Submission[]>([]) // every submission (readable after unlock)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [tick, setTick] = useState(0) // bumps when a stage boundary passes

  const load = useCallback(async () => {
    if (!me) return
    // 1. the planet + creator + group name (nested select follows the FKs)
    const { data, error } = await supabase
      .from('capsule')
      .select('capsule_id, group_id, user_id, title, deadline_at, unlock_at, app_user!capsule_user_id_fkey(username), app_group(group_name)')
      .eq('capsule_id', id)
      .maybeSingle()
    if (error) {
      setLoading(false)
      return setError(toMessage(error))
    }
    if (!data) {
      setLoading(false)
      return setError('找不到這顆星球，或你沒有權限查看。')
    }
    const c = data as unknown as CapsuleWithMeta
    const stage = getStage(c.deadline_at, c.unlock_at)

    // 2. who has submitted (names only) -> hexagon tiles
    const contrib = await supabase.rpc('get_capsule_contributors', { p_capsule_id: id })
    // 3. my own submission, while I can still edit it
    const own = stage === 'submitting'
      ? await supabase.from('submission').select('capsule_id, user_id, content, updated_at')
        .eq('capsule_id', id).eq('user_id', me).maybeSingle()
      : { data: null, error: null }
    // 4. after unlock, only group capsules need to sort multiple submissions
    const readable = stage === 'unlocked'
      ? supabase.from('submission').select('capsule_id, user_id, content, updated_at').eq('capsule_id', id)
      : null
    const every = readable
      ? await (c.group_id === null ? readable : readable.order('updated_at'))
      : { data: [], error: null }

    const firstError = contrib.error ?? own.error ?? every.error
    if (firstError) setError(toMessage(firstError))
    setCapsule(c)
    setContributors((contrib.data ?? []) as Contributor[])
    setMine((own.data as Submission | null) ?? null)
    setAll((every.data ?? []) as Submission[])
    setLoading(false)
  }, [id, me])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load, tick])

  // Refresh when the next stage boundary (deadline / unlock) passes while the page is open.
  useEffect(() => {
    if (!capsule) return
    const ms = msUntilNextStage(capsule.deadline_at, capsule.unlock_at)
    if (ms === null) return
    const t = setTimeout(() => setTick((n) => n + 1), Math.min(ms + 500, 2 ** 31 - 1))
    return () => clearTimeout(t)
  }, [capsule, tick])

  if (loading) return <p className="muted" style={{ marginTop: 48 }}>載入中…</p>
  if (!capsule) {
    return (
      <>
        <Breadcrumb back="/overview" items={[{ label: '星群總覽', to: '/overview' }]} />
        <p className="field__error" style={{ marginTop: 32 }}>{error}</p>
      </>
    )
  }

  const stage = getStage(capsule.deadline_at, capsule.unlock_at)
  const isGroup = capsule.group_id !== null
  const isCreator = capsule.user_id === me
  const backTo = isGroup ? `/groups/${capsule.group_id}` : '/personal'
  const nameOf = (uid: string) =>
    uid === me ? '我' : contributors.find((c) => c.user_id === uid)?.username ?? '成員'

  let otherIndex = 0
  const tiles: Tile[] = contributors.map((c) => {
    const self = c.user_id === me
    const tile: Tile = { key: c.user_id, label: self ? '我' : c.username, tone: toneFor(self, self ? 0 : otherIndex++) }
    if (stage === 'unlocked') {
      const s = all.find((x) => x.user_id === c.user_id)
      if (s) tile.onClick = () => setDialog({ kind: 'read', author: tile.label, submission: s })
    } else if (stage === 'submitting' && self && mine) {
      tile.onClick = () => setDialog({ kind: 'write' })
    }
    return tile
  })

  async function deleteCapsule(): Promise<string | null> {
    // submissions are removed by ON DELETE CASCADE
    const { data, error } = await supabase.from('capsule').delete().eq('capsule_id', id).select('capsule_id')
    if (error) return toMessage(error)
    if (!data?.length) return '刪除失敗：只有仍是成員的建立者可以刪除這顆星球'
    navigate(backTo, { replace: true })
    return null
  }

  const after = () => {
    setDialog(null)
    load()
  }

  return (
    <div className="capsule-detail">
      <Breadcrumb
        back={backTo}
        items={[
          { label: '星群總覽', to: '/overview' },
          isGroup
            ? { label: capsule.app_group?.group_name ?? '群組', to: backTo }
            : { label: '我的星群', to: '/personal' },
        ]}
      />
      <div className="page-header">
        <h1 className="page-title">{capsule.title}</h1>
        <StageBadge stage={stage} />
      </div>

      <div className="capsule-stage">
        <Suspense fallback={<Planet tiles={tiles} size={360} />}>
          <Planet3D tiles={tiles} size={360} />
        </Suspense>
        <p className="sr-only">
          {stage === 'submitting' && (isGroup ? '可以拖曳轉動星球。截止前可以新增、修改或刪除自己的投稿；其他人的內容要等解鎖才看得到。' : '可以拖曳轉動星球。截止前可以新增、修改或刪除自己的投稿。')}
          {stage === 'waiting' && `投稿已截止；將於 ${formatTaipei(capsule.unlock_at)} 解鎖。`}
          {stage === 'unlocked' && (tiles.length ? '拖曳可以轉動星球；點選星球上的投稿即可閱讀。' : '這顆星球沒有任何投稿。')}
        </p>
        {error && <p className="field__error">{error}</p>}
      </div>

      <div className="capsule-footer">
        <div className="dates">
          <div><span className="dates__label">投稿截止</span>{formatTaipei(capsule.deadline_at)}</div>
          <div><span className="dates__label">解鎖時間</span>{formatTaipei(capsule.unlock_at)}</div>
        </div>
        {stage === 'submitting' && (
          <button className="btn btn--primary capsule-footer__write" onClick={() => setDialog({ kind: 'write' })}>
            {mine ? '修改我的投稿' : '新增我的投稿'}
          </button>
        )}
        <div className="capsule-footer__actions">
          {isCreator && stage !== 'unlocked' && (
            <button className="btn btn--secondary" onClick={() => setDialog({ kind: 'edit-capsule' })}>編輯星球</button>
          )}
          {isCreator && (
            <button className="btn btn--warning" onClick={() => setDialog({ kind: 'delete-capsule' })}>刪除星球</button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
      {dialog?.kind === 'write' && me && (
        <SubmissionDialog key="write" capsuleId={id} userId={me} existing={mine} isGroup={isGroup}
          onClose={() => setDialog(null)} onSaved={after} />
      )}
      {dialog?.kind === 'edit-capsule' && (
        <CapsuleFormDialog key="edit-capsule" mode="edit" capsule={capsule} groupName={capsule.app_group?.group_name}
          onClose={() => setDialog(null)} onSaved={after} />
      )}
      {dialog?.kind === 'delete-capsule' && (
        <ConfirmDialog key="delete-capsule"
          title="刪除這顆星球？"
          message="其中所有投稿也會一併刪除。"
          confirmLabel="刪除"
          onConfirm={deleteCapsule}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'read' && (
        <ReadDialog key="read" author={nameOf(dialog.submission.user_id)} content={dialog.submission.content}
          updatedAt={dialog.submission.updated_at} onClose={() => setDialog(null)} />
      )}
      </AnimatePresence>
    </div>
  )
}
