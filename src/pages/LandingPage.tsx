import AuthDialogs from '../features/auth/AuthDialogs'
import { useSearchParams } from 'react-router-dom'
import heroPlanet from '../assets/figma/planet-hero.svg'
import { motion } from 'motion/react'
import { useMotionSettings } from '../lib/motion'
import { lazy, Suspense } from 'react'

const HeroPlanet3D = lazy(() => import('../components/HeroPlanet3D'))

/** Figma: Page / landing / 未登入首頁 — register & login open as overlays (US1, US2). */
export default function LandingPage() {
  const [params, setParams] = useSearchParams()
  const { reduced, pageDuration, distance, stagger, ease } = useMotionSettings()
  const styles = getComputedStyle(document.documentElement)
  const floatDistance = parseFloat(styles.getPropertyValue('--motion-float-distance'))
  const floatDuration = parseFloat(styles.getPropertyValue('--motion-float-duration')) / 1000
  const show = (which: 'login' | 'register') => {
    const next = new URLSearchParams(params)
    next.set('auth', which)
    setParams(next)
  }

  return (
    <>
      <main className="page page--landing">
        <section className="landing">
          <div className="landing__copy">
            <motion.h1 className="landing__title" initial={{ opacity: 0, y: distance }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: pageDuration, ease }}>把此刻的碎片，<br />拼成未來的星群。</motion.h1>
            <motion.p className="landing__subtitle" initial={{ opacity: 0, y: distance }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: pageDuration, delay: stagger, ease }}>寫給未來的共享時空星球</motion.p>
            <motion.div className="landing__actions" initial={{ opacity: 0, y: distance }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: pageDuration, delay: stagger * 2, ease }}>
              <button className="btn btn--primary" onClick={() => show('register')}>註冊</button>
              <button className="btn btn--secondary" onClick={() => show('login')}>登入</button>
            </motion.div>
          </div>
          <motion.div className="landing__art" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: pageDuration, ease }}>
            <motion.div className="landing__float" animate={{ y: reduced ? 0 : [0, -floatDistance, 0, floatDistance, 0] }}
              transition={reduced ? { duration: 0 } : { duration: floatDuration, repeat: Infinity, ease: 'easeInOut' }}>
              <Suspense fallback={<img src={heroPlanet} alt="拾光星群的星球插畫" />}>
                <HeroPlanet3D />
              </Suspense>
            </motion.div>
          </motion.div>
        </section>
      </main>
      <AuthDialogs />
    </>
  )
}
