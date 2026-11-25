/** Figma: Page / about, aboutPublic — 專案介紹與使用說明 (readable without logging in). */
export default function AboutPage() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">專案介紹</h1>
      </div>
      <section style={{ maxWidth: 900, lineHeight: 1.7 }}>
        <p>
          <strong style={{ fontWeight: 400, fontSize: 'var(--font-size-subheading)' }}>拾光星群 Starlight Memories</strong>
          ：寫給未來的共享時空膠囊。
        </p>
        <p>
          我們常常忘記自己在某個時間點的想法與心情，而社群平台上的內容又會立刻公開。拾光星群讓你把此刻寫下的文字封存成一顆「星球」，
          設定解鎖時間，時間到了才打開，重新看見過去的自己；也可以和朋友組成「星群」，在約定的日子一起回顧。
        </p>
        <h2 style={{ fontWeight: 400, fontSize: 'var(--font-size-subheading)', marginTop: 40 }}>使用方式</h2>
        <ol>
          <li>註冊並登入後，進入「星群總覽」。</li>
          <li>在「我的星群」建立個人星球，或建立群組、用邀請碼加入朋友的群組。</li>
          <li>建立星球時設定「投稿截止時間」與「解鎖時間」。</li>
          <li>截止前，每個人可以投一則稿，並隨時修改或刪除；星球上會出現代表投稿者的六角形板塊。</li>
          <li>截止後等待解鎖；解鎖後點選板塊，就能閱讀每一則投稿。</li>
        </ol>
        <p className="muted" style={{ marginTop: 40 }}>資料庫應用期末專題｜懶得想了：馮妍嘉、周湧秝</p>
      </section>
    </>
  )
}
