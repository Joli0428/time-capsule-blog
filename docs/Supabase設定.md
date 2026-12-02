# Supabase 設定

本專案依課堂方式，用 SQL Editor 建立資料表、index、function 與 trigger；RLS 和 Authentication 的 GUI 設定另外記錄。能不能用 GUI 建立，不影響課堂 SQL 統一放在 `schema.sql` 的安排。

## 新建空專案的順序

1. 在 **SQL Editor** 執行 [`schema.sql`](../supabase/schema.sql)，建立資料表、限制條件、索引、函數、trigger 與權限。
2. 在資料表的 **RLS policies／Policies** 介面設定 [`rls.sql`](../supabase/rls.sql) 的規則；也可以在 SQL Editor 執行該檔案，兩種方式擇一。
3. 完成下方 Authentication 設定，再從網站註冊兩個測試帳號。

純 SQL 重建順序為 **schema.sql → rls.sql**。

## 1. SQL Editor：schema.sql

以下內容全部在同一個檔案依相依順序建立，不需再用 Table Editor、Indexes 或 Triggers 表單重做：

- 五張資料表：app_user、app_group、group_member、capsule、submission。
- 欄位型別、長度、預設值、identity、NOT NULL、主鍵、唯一值、外鍵與 CASCADE。
- CHECK：名稱與內容不能只有空白、role 只能是 creator／member、投稿截止須早於解鎖。
- 四個一般索引，以及確保每個群組最多一位建立者的條件式唯一索引。
- 函數內容與所有 trigger 綁定，包括 auth.users 的註冊 trigger。
- private schema、輔助函數搬移與函數執行權限（GRANT／REVOKE）。

`capsule.user_id` 的外鍵名稱維持 `capsule_user_id_fkey`；前端的巢狀 select 用這個名稱選擇建立者關聯。帳號的個人資料由註冊 trigger 新增，密碼仍由 Supabase Auth 管理。

## 2. GUI：RLS policies

確認五張表均啟用 RLS。對照 `rls.sql`，逐一設定 policy 的名稱、資料表、operation、角色 `authenticated`、USING 與 WITH CHECK；不要只開啟 RLS 卻漏建 policies。

`private.is_group_member()` 等函數需先由 `schema.sql` 建立。policy 沒有開放的操作維持不開放，例如不能讓前端直接 INSERT group_member，加入群組應呼叫 `join_group()`。

## 3. GUI：Authentication 設定

1. **Sign In / Providers → Email**：開啟 Email provider；依課堂專題設定關閉 Confirm email，儲存後新註冊帳號不需驗證信箱即可登入。
2. **URL Configuration → Site URL**：填實際正式站完整網址；尚未部署時使用 `http://localhost:5173`。
3. **Redirect URLs**：加入需要的驗證／重設密碼返回位置。本機可用 `http://localhost:5173/**`；正式站使用實際返回網址。這不限制一般使用者開啟網站，也不會代替前端路由。
4. **Users**：查看註冊的帳號。測試帳號從網站註冊，必須提供不同的 email、username；接著到 Table Editor → app_user 確認 trigger 有建立個人資料。

目前 `handle_new_user()` 要求 metadata 中有 username；不要用只填 email／password 的 GUI 建立帳號，否則 trigger 會因 username 缺漏而失敗。

## 完成後檢查

- 未登入不能讀取專題資料；A、B 各自登入後，只能讀寫規則允許的資料。
- 註冊後 app_user 有一筆對應 user_id；建立群組後建立者成員資料同步新增。
- 截止前能投稿；截止後不能修改；解鎖前不能讀別人的內容。
- 這份拆檔未增加新的資料表層級 GRANT；新 Supabase 專案仍需確認 Data API 對 authenticated 的表權限。如果出現 `permission denied`，先檢查表權限，再檢查 RLS。不要用放寬 policies 解決缺少 GRANT 的問題。

## 參考

- [Supabase：資料表與外鍵](https://supabase.com/docs/guides/database/tables)
- [Supabase：RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase：Authentication 設定](https://supabase.com/docs/guides/auth/general-configuration)
- [Supabase：Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
