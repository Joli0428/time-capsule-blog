import { AnimatePresence } from 'motion/react'
import { useSearchParams } from 'react-router-dom'
import LoginDialog from './LoginDialog'
import RegisterDialog from './RegisterDialog'

/** Auth stays an overlay on the page from which it was opened. */
export default function AuthDialogs() {
  const [params, setParams] = useSearchParams()
  const show = (which: 'login' | 'register' | null, notice?: string) => {
    const next = new URLSearchParams(params)
    next.delete('auth')
    next.delete('notice')
    if (which) next.set('auth', which)
    if (notice) next.set('notice', notice)
    setParams(next, { replace: true })
  }
  return <AnimatePresence mode="wait">
  {params.get('auth') === 'login' && <LoginDialog key="login" notice={params.get('notice') ?? undefined}
    onClose={() => show(null)} onSwitch={() => show('register')} />}
  {params.get('auth') === 'register' && <RegisterDialog key="register"
    onClose={() => show(null)} onSwitch={(notice) => show('login', notice)} />}
  </AnimatePresence>
}
