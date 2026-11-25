import { motion } from 'motion/react'
import { useMotionSettings } from '../lib/motion'
/** Figma: Page / about, aboutPublic — 專案介紹與使用說明 (readable without logging in). */
const STEPS = [
  { no: '01', title: '選擇記錄空間', text: '進入我的星群，或建立群組、分享邀請碼和朋友一起記錄。' },
  { no: '02', title: '建立時空星球', text: '設定星球名稱、投稿截止時間與解鎖時間；截止時間須早於解鎖時間。' },
  { no: '03', title: '留下文字投稿', text: '每人每顆星球保留一則投稿。截止前可修改或刪除；每則投稿會以六角形顯示在星球上。' },
  { no: '04', title: '在未來開啟閱讀', text: '等待解鎖時不顯示內容。解鎖後點選星球上的投稿即可閱讀；群組星球僅目前成員可讀。' },
]

export default function AboutPage() {
  const { pageDuration, distance, stagger, ease } = useMotionSettings()
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">專案介紹與使用說明</h1>
      </div>
      <p className="about-intro">
        把當下的想法、期待與心情留給未來。<br />
        透過個人或群組星球，在約定的時間重新看見自己，也和朋友回顧共同記憶。
      </p>
      <div className="about-steps">
        {STEPS.map((s, i) => (
          <motion.section className="about-step" key={s.no} initial={{ opacity: 0, y: distance }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: .15 }} transition={{ duration: pageDuration, delay: i * stagger, ease }}>
            <span className="about-step__no">{s.no}</span>
            <h2 className="about-step__title">{s.title}</h2>
            <p className="about-step__text">{s.text}</p>
          </motion.section>
        ))}
      </div>
      <p className="form-note" style={{ lineHeight: 1.7 }}>
        星球名稱與時程僅能由符合資格的建立者在解鎖前修改，時間只能延後。<br />
        個人星球僅本人閱讀；群組成員退出後，投稿保留，但不能再查看該群組。
      </p>
    </>
  )
}
