# 拾光星群 Starlight Memories

寫給未來的共享時空膠囊。資料庫應用期末專題，組名「懶得想了」（馮妍嘉、周湧秝）。

React + Vite + TypeScript 前端，資料庫、登入與權限都用 Supabase（PostgreSQL、Supabase Auth、RLS）。

## 在自己的電腦跑起來

1. 安裝 Node.js，然後在專案資料夾執行：
   ```bash
   npm install
   ```
2. 複製 `.env.example` 成 `.env`，填上 Supabase 的 Project URL 和 publishable key（Supabase 後台 → Project Settings → API）。
   `.env` 不會被上傳到 GitHub。
3. 啟動：
   ```bash
   npm run dev
   ```
   打開 http://localhost:5173

## 資料夾

| 路徑 | 內容 |
|---|---|
| `src/pages/` | 各頁面：首頁、星群總覽、我的星群、群組、星球頁、專案介紹 |
| `src/features/` | 依功能分的元件：auth（註冊登入）、groups（群組）、capsules（星球與投稿） |
| `src/components/` | 共用元件：導覽列、彈窗、欄位、星球、輪播 |
| `src/lib/` | 時間階段與台灣時間、錯誤訊息翻譯、資料型別 |
| `src/styles/tokens.css` | Figma 的顏色、字體、尺寸 |
| `supabase/schema.sql` | 完整資料庫綱要（資料表、trigger、函數、RLS），可在新專案重建 |
| `docs/資料庫程式碼導讀.md` | 每個功能呼叫了哪些資料庫操作、為什麼這樣設計 |
| `CLAUDE.md` | 給 Claude Code 的專案規則：綱要、使用者故事、注意事項 |

## 尚未完成

- three.js 可旋轉的 3D 星球（目前是平面 SVG，元件在 `src/components/Planet.tsx`）
- 自訂日期選擇器（目前用瀏覽器內建的日期時間欄位）
