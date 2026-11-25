import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

/** Logged-in pages only; everyone else goes back to the landing page. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="center-screen muted">載入中…</div>
  if (!session) return <Navigate to="/" replace />
  return <>{children}</>
}
