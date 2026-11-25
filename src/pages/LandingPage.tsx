import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

/** Figma: Page / landing / 未登入首頁 — login & register open as overlays (US1, US2). */
export default function LandingPage() {
  const { session, loading } = useAuth()
  if (loading) return <div className="center-screen muted">載入中…</div>
  if (session) return <Navigate to="/overview" replace />
  return (
    <main className="page">
      <div className="center-screen">
        <div style={{ textAlign: 'center' }}>
          <h1 className="page-title">拾光星群</h1>
          <p className="muted">寫給未來的共享時空膠囊</p>
          <p className="muted">US1 註冊／US2 登入：待實作</p>
        </div>
      </div>
    </main>
  )
}
