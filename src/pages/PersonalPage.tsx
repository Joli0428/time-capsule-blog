import Breadcrumb from '../components/Breadcrumb'
import CapsuleList from '../features/capsules/CapsuleList'

/** US3 — Figma: Page / personal / 我的星群 */
export default function PersonalPage() {
  return (
    <>
      <Breadcrumb back="/overview" items={[{ label: '星群總覽', to: '/overview' }, { label: '我的星群' }]} />
      <div className="page-header" style={{ marginTop: 16 }}>
        <h1 className="page-title">我的星群</h1>
      </div>
      <CapsuleList groupId={null} />
    </>
  )
}
