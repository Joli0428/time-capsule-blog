import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="center-screen">
      <div style={{ textAlign: 'center' }}>
        <h1 className="page-title">找不到這個頁面</h1>
        <Link to="/" className="btn btn--secondary">回首頁</Link>
      </div>
    </div>
  )
}
