# 拾光星群 Starlight Memories

寫給未來的共享時空星球。資料庫應用期末專題，組名「懶得想了」（馮妍嘉、周湧秝）。

前端使用 React、Vite、TypeScript、Motion 與 Three.js；資料庫、登入與權限使用 Supabase（PostgreSQL、Supabase Auth、RLS）。

## 功能與使用方式

- 首頁提供註冊、登入與專案介紹；密碼欄可切換顯示或隱藏。
- 「星群總覽」可進入「我的星群」，也可建立群組或透過邀請碼加入群組。
- 個人與群組星群使用橫向列表，可滑動或使用左右箭頭瀏覽星球。
- 建立星球時設定名稱、投稿截止時間與解鎖時間，日期時間由自訂選擇器輸入。
- 每人每顆星球保留一則投稿，截止前可新增、修改或刪除自己的投稿。投稿以六角形顯示在星球上，解鎖後可點選閱讀。
- 星球分為「投稿中」「等待解鎖」「已解鎖」。列表與詳細頁會在時間邊界更新；列表切回分頁時也會重新校正狀態。
- 群組成員面板提供成員名單、邀請碼複製，以及依角色顯示的退出或刪除操作。

首頁星球沿垂直 Y 軸自轉並上下浮動；詳細頁星球可拖曳旋轉，無法使用 WebGL 時顯示 SVG。球面目前最多呈現 19 則投稿。

## 在自己的電腦跑起來

本專案目前在 Node.js 24 驗證。以下指令可在 PowerShell 執行。

1. 在專案資料夾安裝套件：

   ```powershell
   npm install
   ```

2. 建立本機環境設定：

   ```powershell
   Copy-Item .env.example .env
   ```

   在 `.env` 填入 `VITE_SUPABASE_URL` 與 `VITE_SUPABASE_ANON_KEY`。後者可使用 Supabase publishable key 或 anon key，不能使用 secret／service_role key。這些前端變數會包含在建置結果中；`.env` 本身由 Git 忽略。

3. 新建空的 Supabase 資料庫時，在 SQL Editor 執行 `supabase/schema.sql`，建立資料表、限制條件、索引、函數、trigger 與權限。接著依 `supabase/rls.sql` 在 GUI 設定 RLS，或直接在 SQL Editor 執行該檔案，兩種方式擇一。完成 [Supabase 設定](docs/Supabase設定.md) 的 Authentication 設定後再使用網站。純 SQL 重建順序為 **schema.sql → rls.sql**；現有專案不需要因檔案整理而重跑。

4. 啟動前端：

   ```powershell
   npm run dev
   ```

   開啟終端機顯示的網址，預設為 [http://localhost:5173](http://localhost:5173)。

註冊後若 Supabase 直接回傳登入狀態，會進入星群總覽；若需要電子郵件驗證，畫面會提示先確認信箱，再登入。

## 檢查與建置

```powershell
npm run lint
node --experimental-strip-types --test tests/*.test.mjs
npm run build
```

測試涵蓋 Navbar 收合門檻、星球階段計時與分頁恢復、完整 username 換行。這些測試不代表完整瀏覽器流程或線上 Supabase 權限驗證。

建置輸出位於 `dist/`，可用 `npm run preview` 預覽。專案附有 Vercel 設定：建置指令使用 `npm run build`、輸出目錄為 `dist`，並在部署環境設定相同的兩個 Supabase 變數。

## 資料夾

| 路徑 | 說明 |
| --- | --- |
| `src/pages/` | 首頁、星群總覽、我的星群、群組、星球詳細頁與專案介紹。 |
| `src/features/` | 註冊登入、群組、星球與投稿表單。 |
| `src/components/` | 共用版型、Navbar、彈窗、欄位、日期選擇器、輪播與星球元件。 |
| `src/lib/` | 時間與階段計時、動態設定、username 排版、錯誤訊息與型別。 |
| `src/styles/tokens.css` | 顏色、字體、尺寸、間距與動態變數。 |
| `src/styles/navbar.css` | 導覽列樣式。 |
| `src/index.css` | 其餘共用樣式。 |
| `tests/` | 可透過 Node.js 執行的單元測試。 |
| `supabase/schema.sql` | 在 SQL Editor 建立資料表、限制條件、索引、函數、trigger 與權限；新建資料庫時先執行。 |
| `supabase/rls.sql` | RLS 啟用與 policies 的 SQL 對照；在 schema.sql 完成後，用 GUI 或 SQL 設定。 |
| `docs/Supabase設定.md` | GUI 操作、SQL 執行順序、Authentication 與測試帳號設定。 |
| `docs/資料庫程式碼導讀.md` | 功能與資料庫呼叫的對照說明。 |
| `CLAUDE.md` | 開發時需遵守的介面、資料庫與權限規則。 |
