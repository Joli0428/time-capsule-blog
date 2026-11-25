import { useParams } from 'react-router-dom'

export default function CapsulePage() {
  const { capsuleId } = useParams()
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">星球 #{capsuleId}</h1>
      </div>
      <p className="muted">US3／US5 星球頁（投稿中・等待解鎖・已解鎖）：待實作</p>
    </>
  )
}
