import { useParams } from 'react-router-dom'

export default function GroupPage() {
  const { groupId } = useParams()
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">群組星群 #{groupId}</h1>
      </div>
      <p className="muted">US4／US5 群組星球、成員與邀請碼：待實作</p>
    </>
  )
}
