import { Outlet, useLocation } from 'react-router-dom'
import AuthDialogs from '../features/auth/AuthDialogs'

export default function AppLayout() {
  const { pathname } = useLocation()
  const browsing = pathname === '/overview' || pathname === '/personal' || pathname.startsWith('/groups/')
  return (
    <>
      <main className={`page${browsing ? ' page--browse' : pathname.startsWith('/capsules/') ? ' page--capsule' : ''}`}>
        <Outlet />
      </main>
      <AuthDialogs />
    </>
  )
}
