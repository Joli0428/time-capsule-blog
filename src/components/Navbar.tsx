import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { useMotionSettings } from '../lib/motion'
import { nextNavbarScroll, type NavbarScrollState } from '../lib/navbarScroll'
import '../styles/navbar.css'

/** Figma: Navigation / Shared header — 星群總覽 | 專案介紹 | 登出 | username */
export default function Navbar({ landing = false }: { landing?: boolean }) {
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const header = useRef<HTMLElement>(null)
  const spacer = useRef<HTMLDivElement>(null)
  const tracker = useRef<NavbarScrollState>({ position: 0, direction: 0, travel: 0, hidden: false })
  const [visibility, setVisibility] = useState({ path: location.pathname, hidden: false })
  const hidden = visibility.path === location.pathname && visibility.hidden
  const { scrollY } = useScroll()
  const { duration, ease } = useMotionSettings()

  useEffect(() => {
    const el = header.current!
    const resize = new ResizeObserver(() => {
      if (spacer.current) spacer.current.style.height = `${el.getBoundingClientRect().height}px`
    })
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (document.body.style.overflow === 'hidden' || header.current?.querySelector(':focus-visible')) return
    // Clamp elastic overscroll so bouncing at the bottom doesn't count as reversing.
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const position = Math.max(0, Math.min(max, latest))
    tracker.current = nextNavbarScroll(tracker.current, position)
    setVisibility((current) => current.path === location.pathname && current.hidden === tracker.current.hidden
      ? current : { path: location.pathname, hidden: tracker.current.hidden })
  })
  const authLink = (auth: string) => {
    const params = new URLSearchParams(location.search)
    params.set('auth', auth)
    return `${location.pathname}?${params}`
  }
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleLogout() {
    setPending(true)
    const { error } = await supabase.auth.signOut()
    setPending(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <>
    <div className="navbar-spacer" ref={spacer} aria-hidden="true" />
    <motion.header ref={header} className={`navbar${landing ? ' navbar--landing' : ''}`}
      initial={false} animate={{ y: hidden ? '-100%' : 0 }} transition={{ duration, ease }} data-hidden={hidden}
      onFocusCapture={() => {
        tracker.current = { ...tracker.current, hidden: false, travel: 0 }
        setVisibility({ path: location.pathname, hidden: false })
      }}>
      <div className="navbar__content">
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo">拾光星群</Link>
        <nav className="navbar__links" aria-label="主要導覽">
          <NavLink to={session ? '/overview' : authLink('login')} className="navbar__link">星群總覽</NavLink>
          <NavLink to="/about" className="navbar__link">專案介紹</NavLink>
        </nav>
        <div className="navbar__right">
          {!landing && session ? (
            <>
              <button className="btn btn--secondary" onClick={handleLogout} disabled={pending}>
                {pending ? '登出中…' : '登出'}
              </button>
              <span>{profile?.username ?? ''}</span>
            </>
          ) : !landing ? <>
            <Link className="btn btn--ghost" to={authLink('login')}>登入</Link>
            <Link className="btn btn--ghost" to={authLink('register')}>註冊</Link>
          </> : null}
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      </div>
    </motion.header>
    </>
  )
}
