import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth/AuthContext'

/** Figma: Navigation / Shared header — 星群總覽 | 專案介紹 | 登出 | username */
export default function Navbar() {
  const { session, profile } = useAuth()
  const navigate = useNavigate()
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
    <header className="navbar">
      <div className="navbar__inner">
        <Link to={session ? '/overview' : '/'} className="navbar__logo">拾光星群</Link>
        <nav className="navbar__links">
          <NavLink to={session ? '/overview' : '/?auth=login'} className="navbar__link">星群總覽</NavLink>
          <NavLink to="/about" className="navbar__link">專案介紹</NavLink>
        </nav>
        <div className="navbar__right">
          {session ? (
            <>
              <button className="btn btn--secondary" onClick={handleLogout} disabled={pending}>
                {pending ? '登出中…' : '登出'}
              </button>
              <span>{profile?.username ?? ''}</span>
            </>
          ) : null}
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
    </header>
  )
}
