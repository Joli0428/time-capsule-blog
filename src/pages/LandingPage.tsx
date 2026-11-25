import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Navbar from '../components/Navbar'
import LoginDialog from '../features/auth/LoginDialog'
import RegisterDialog from '../features/auth/RegisterDialog'
import heroPlanet from '../assets/figma/planet-hero.svg'

/** Figma: Page / landing / 未登入首頁 — register & login open as overlays (US1, US2). */
export default function LandingPage() {
  const { session, loading } = useAuth()
  const [params, setParams] = useSearchParams()
  const open = params.get('auth') // 'login' | 'register' | null
  const notice = params.get('notice') ?? undefined

  if (loading) return <div className="center-screen muted">載入中…</div>
  if (session) return <Navigate to="/overview" replace />

  const show = (which: 'login' | 'register' | null, msg?: string) => {
    const next = new URLSearchParams()
    if (which) next.set('auth', which)
    if (msg) next.set('notice', msg)
    setParams(next)
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <section className="landing">
          <div>
            <h1 className="landing__title">把此刻的碎片，<br />拼成未來的星群。</h1>
            <p style={{ marginTop: 32 }}>寫給未來的共享時空膠囊</p>
            <div className="landing__actions">
              <button className="btn btn--primary" onClick={() => show('register')}>註冊</button>
              <button className="btn btn--secondary" onClick={() => show('login')}>登入</button>
            </div>
          </div>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <img src={heroPlanet} alt="拾光星群的星球插畫" width={394} height={283} style={{ maxWidth: '100%', height: 'auto' }} />
          </div>
        </section>
      </main>
      {open === 'login' && (
        <LoginDialog notice={notice} onClose={() => show(null)} onSwitch={() => show('register')} />
      )}
      {open === 'register' && (
        <RegisterDialog onClose={() => show(null)} onSwitch={(msg) => show('login', msg)} />
      )}
    </>
  )
}
