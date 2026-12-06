-- 拾光星群的 RLS 設定
-- private 輔助函數由 schema.sql 建立

-------------------------------------------------------------------------------
-- 啟用 RLS 並設定資料列存取規則
-------------------------------------------------------------------------------
alter table public.app_user     enable row level security;
alter table public.app_group    enable row level security;
alter table public.group_member enable row level security;
alter table public.capsule      enable row level security;
alter table public.submission   enable row level security;

-- app_user：可讀取自己和同群組使用者的資料。
create policy "app_user: read self or groupmates" on public.app_user
  for select to authenticated
  using (user_id = (select auth.uid()) or private.shares_group_with(user_id));

-- app_group：成員可讀，只有建立者可刪除。透過 create_group() 新增。
create policy "app_group: members read" on public.app_group
  for select to authenticated
  using (private.is_group_member(group_id));
create policy "app_group: creator deletes" on public.app_group
  for delete to authenticated
  using (private.is_group_creator(group_id));

-- group_member：可讀取所屬群組的成員，一般成員可刪除自己的紀錄以退出。
-- 成員紀錄由 create_group() 或 join_group() 新增。
create policy "group_member: read my groups" on public.group_member
  for select to authenticated
  using (private.is_group_member(group_id));
create policy "group_member: member leaves" on public.group_member
  for delete to authenticated
  using (user_id = (select auth.uid()) and role = 'member');

-- capsule：個人膠囊限建立者讀取，群組膠囊限目前成員讀取。
-- 只有膠囊建立者可編輯或刪除，群組膠囊另要求建立者仍是成員。
create policy "capsule: read" on public.capsule
  for select to authenticated
  using (
    (group_id is null and user_id = (select auth.uid()))
    or (group_id is not null and private.is_group_member(group_id))
  );
create policy "capsule: create" on public.capsule
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (group_id is null or private.is_group_member(group_id))
  );
create policy "capsule: creator edits" on public.capsule
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and (group_id is null or private.is_group_member(group_id))
  )
  with check (
    user_id = (select auth.uid())
    and (group_id is null or private.is_group_member(group_id))
  );
create policy "capsule: creator deletes" on public.capsule
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and (group_id is null or private.is_group_member(group_id))
  );

-- submission：子查詢也受 capsule 的 RLS 限制，須先有權查看膠囊。
create policy "submission: read own before deadline or all after unlock" on public.submission
  for select to authenticated
  using (
    exists (
      select 1 from public.capsule c
      where c.capsule_id = submission.capsule_id
        and (
          (submission.user_id = (select auth.uid()) and now() < c.deadline_at)
          or now() >= c.unlock_at
        )
    )
  );
create policy "submission: write own before deadline" on public.submission
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.capsule c
                where c.capsule_id = submission.capsule_id and now() < c.deadline_at)
  );
create policy "submission: edit own before deadline" on public.submission
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.capsule c
                where c.capsule_id = submission.capsule_id and now() < c.deadline_at)
  )
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.capsule c
                where c.capsule_id = submission.capsule_id and now() < c.deadline_at)
  );
create policy "submission: delete own before deadline" on public.submission
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.capsule c
                where c.capsule_id = submission.capsule_id and now() < c.deadline_at)
  );
