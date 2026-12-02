-- 拾光星群 Starlight Memories — RLS settings
-- NEW/EMPTY project: schema.sql -> this file (or equivalent GUI policies).
-- GUI alternative: enable RLS and enter these policies in the policy editor.
-- The SQL below is the exact reference for each role, operation and condition.
-- schema.sql creates the private helper functions used by these policies.
-- Existing projects with these policies already installed do not need to rerun this file.

-------------------------------------------------------------------------------
-- Row-level security policies
-------------------------------------------------------------------------------
alter table public.app_user     enable row level security;
alter table public.app_group    enable row level security;
alter table public.group_member enable row level security;
alter table public.capsule      enable row level security;
alter table public.submission   enable row level security;

-- app_user: yourself, and people who share a group with you (for author usernames)
create policy "app_user: read self or groupmates" on public.app_user
  for select to authenticated
  using (user_id = (select auth.uid()) or private.shares_group_with(user_id));

-- app_group: members read; only the creator deletes.
-- No INSERT policy: groups can only be created through create_group().
create policy "app_group: members read" on public.app_group
  for select to authenticated
  using (private.is_group_member(group_id));
create policy "app_group: creator deletes" on public.app_group
  for delete to authenticated
  using (private.is_group_creator(group_id));

-- group_member: see memberships of your groups; a member may leave (delete own row).
-- No INSERT/UPDATE policy: joining goes through create_group()/join_group().
create policy "group_member: read my groups" on public.group_member
  for select to authenticated
  using (private.is_group_member(group_id));
create policy "group_member: member leaves" on public.group_member
  for delete to authenticated
  using (user_id = (select auth.uid()) and role = 'member');

-- capsule: personal = only the creator; group = only current members.
-- Edit/delete: only the creator, who must still be a member for a group capsule.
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

-- submission: the capsule subquery is itself filtered by capsule RLS,
-- so "the capsule is visible" already means owner (personal) or current member (group).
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
