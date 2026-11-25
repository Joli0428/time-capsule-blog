-- 拾光星群 Starlight Memories — database schema (Supabase project: time-capsule-final)
-- The 6 migrations applied to the project, in order. Run in the Supabase SQL Editor of an
-- EMPTY project to rebuild the same database. Requires Supabase Auth (auth.users).

-------------------------------------------------------------------------------
-- 01_create_tables
-------------------------------------------------------------------------------
-- 1. app_user: profile row for each Supabase Auth user (password lives in auth.users)
create table public.app_user (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  email    varchar(255) not null unique,
  username varchar(50)  not null unique check (trim(username) <> '')
);

-- 2. app_group
create table public.app_group (
  group_id    int generated always as identity primary key,
  group_name  varchar(50) not null check (trim(group_name) <> ''),
  invite_code varchar(10) not null unique
);

-- 3. group_member
create table public.group_member (
  group_id int  not null references public.app_group(group_id) on delete cascade,
  user_id  uuid not null references public.app_user(user_id) on delete cascade,
  role     varchar(7) not null default 'member' check (role in ('creator', 'member')),
  primary key (group_id, user_id)
);
-- at most one creator per group
create unique index group_member_one_creator
  on public.group_member (group_id) where role = 'creator';
create index group_member_user_idx on public.group_member (user_id);

-- 4. capsule  (group_id NULL = personal capsule)
create table public.capsule (
  capsule_id  int generated always as identity primary key,
  group_id    int  null references public.app_group(group_id) on delete cascade,
  user_id     uuid not null references public.app_user(user_id) on delete cascade,
  title       text not null check (trim(title) <> ''),
  deadline_at timestamptz not null,
  unlock_at   timestamptz not null,
  check (deadline_at < unlock_at)
);
create index capsule_group_idx on public.capsule (group_id);
create index capsule_user_idx  on public.capsule (user_id);

-- 5. submission
create table public.submission (
  capsule_id int  not null references public.capsule(capsule_id) on delete cascade,
  user_id    uuid not null references public.app_user(user_id) on delete cascade,
  content    text not null check (trim(content) <> ''),
  updated_at timestamptz not null default current_timestamp,
  primary key (capsule_id, user_id)
);
create index submission_user_idx on public.submission (user_id);

-------------------------------------------------------------------------------
-- 02_triggers
-------------------------------------------------------------------------------
-- T1. Sign-up: create the app_user row automatically
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.app_user (user_id, email, username)
  values (new.id, new.email, trim(new.raw_user_meta_data ->> 'username'));
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- T2. submission.updated_at: set on insert and only when content really changes;
--     also forbid moving a submission to another capsule or author
create or replace function public.submission_set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
  else
    if new.capsule_id <> old.capsule_id or new.user_id <> old.user_id then
      raise exception 'A submission cannot be moved to another capsule or author';
    end if;
    if new.content is distinct from old.content then
      new.updated_at := now();
    else
      new.updated_at := old.updated_at;
    end if;
  end if;
  return new;
end;
$$;
create trigger submission_updated_at
  before insert or update on public.submission
  for each row execute function public.submission_set_updated_at();

-- T3. A personal capsule only accepts a submission from its creator
create or replace function public.submission_check_personal_author()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_group_id int;
  v_creator  uuid;
begin
  select c.group_id, c.user_id into v_group_id, v_creator
  from public.capsule c where c.capsule_id = new.capsule_id;
  if v_group_id is null and v_creator <> new.user_id then
    raise exception 'Only the creator can write in a personal capsule';
  end if;
  return new;
end;
$$;
create trigger submission_personal_author
  before insert or update on public.submission
  for each row execute function public.submission_check_personal_author();

-- T4. Capsule edits: title/times only before the existing unlock_at,
--     times may only stay the same or move later; owner/group cannot change
create or replace function public.capsule_check_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.group_id is distinct from old.group_id or new.user_id <> old.user_id then
    raise exception 'A capsule cannot be moved to another group or creator';
  end if;
  if new.title is distinct from old.title
     or new.deadline_at is distinct from old.deadline_at
     or new.unlock_at is distinct from old.unlock_at then
    if now() >= old.unlock_at then
      raise exception 'This capsule is already unlocked and can no longer be edited';
    end if;
    if new.deadline_at < old.deadline_at or new.unlock_at < old.unlock_at then
      raise exception 'Deadline and unlock time can only stay the same or move later';
    end if;
  end if;
  return new;
end;
$$;
create trigger capsule_update_check
  before update on public.capsule
  for each row execute function public.capsule_check_update();

-- T5. Protect the creator: no leaving, demoting or moving;
--     cascaded removal when the whole group is deleted is allowed
create or replace function public.group_member_protect_creator()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.role = 'creator' then
    if tg_op = 'DELETE' then
      if exists (select 1 from public.app_group g where g.group_id = old.group_id) then
        raise exception 'The group creator cannot leave; delete the group instead';
      end if;
      return old;
    else
      if new.role <> 'creator' or new.group_id <> old.group_id or new.user_id <> old.user_id then
        raise exception 'The group creator cannot be demoted or moved';
      end if;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger group_member_creator_guard
  before update or delete on public.group_member
  for each row execute function public.group_member_protect_creator();

-------------------------------------------------------------------------------
-- 03_functions  (helpers are moved to schema "private" in 05;
--                create_group is replaced by the 6-character version in 06)
-------------------------------------------------------------------------------
-- Helper functions used by RLS (security definer avoids RLS recursion)
create or replace function public.is_group_member(p_group_id int)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_member m
    where m.group_id = p_group_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_group_creator(p_group_id int)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_member m
    where m.group_id = p_group_id and m.user_id = (select auth.uid()) and m.role = 'creator'
  );
$$;

create or replace function public.shares_group_with(p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.group_member me
    join public.group_member other on other.group_id = me.group_id
    where me.user_id = (select auth.uid()) and other.user_id = p_user_id
  );
$$;

-- Sign-up page: check a username before calling signUp
create or replace function public.is_username_available(p_username varchar)
returns boolean language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.app_user u where u.username = trim(p_username)
  );
$$;

-- create_group: app_group + creator membership in ONE transaction
create or replace function public.create_group(p_group_name varchar)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_code     varchar(10);
  v_group_id int;
begin
  if v_uid is null then
    raise exception 'Please log in first';
  end if;
  if p_group_name is null or trim(p_group_name) = '' then
    raise exception 'Group name cannot be blank';
  end if;
  loop
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 8));
    exit when not exists (select 1 from public.app_group g where g.invite_code = v_code);
  end loop;
  insert into public.app_group (group_name, invite_code)
  values (trim(p_group_name), v_code)
  returning group_id into v_group_id;
  insert into public.group_member (group_id, user_id, role)
  values (v_group_id, v_uid, 'creator');
  return v_group_id;
end;
$$;

-- join_group: find the group by invite code, then add the caller as a member
create or replace function public.join_group(p_invite_code varchar)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_group_id int;
begin
  if v_uid is null then
    raise exception 'Please log in first';
  end if;
  select g.group_id into v_group_id
  from public.app_group g
  where g.invite_code = upper(trim(p_invite_code));
  if v_group_id is null then
    raise exception 'Invalid invite code';
  end if;
  if exists (select 1 from public.group_member m
             where m.group_id = v_group_id and m.user_id = v_uid) then
    raise exception 'You have already joined this group';
  end if;
  insert into public.group_member (group_id, user_id, role)
  values (v_group_id, v_uid, 'member');
  return v_group_id;
end;
$$;

-- Who may call what
revoke execute on function public.create_group(varchar), public.join_group(varchar),
  public.is_group_member(int), public.is_group_creator(int), public.shares_group_with(uuid),
  public.is_username_available(varchar)
  from public, anon;
grant execute on function public.create_group(varchar), public.join_group(varchar),
  public.is_group_member(int), public.is_group_creator(int), public.shares_group_with(uuid)
  to authenticated;
grant execute on function public.is_username_available(varchar) to anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-------------------------------------------------------------------------------
-- 04_rls
-------------------------------------------------------------------------------
alter table public.app_user     enable row level security;
alter table public.app_group    enable row level security;
alter table public.group_member enable row level security;
alter table public.capsule      enable row level security;
alter table public.submission   enable row level security;

-- app_user: yourself, and people who share a group with you (for author usernames)
create policy "app_user: read self or groupmates" on public.app_user
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_group_with(user_id));

-- app_group: members read; only the creator deletes.
-- No INSERT policy: groups can only be created through create_group().
create policy "app_group: members read" on public.app_group
  for select to authenticated
  using (public.is_group_member(group_id));
create policy "app_group: creator deletes" on public.app_group
  for delete to authenticated
  using (public.is_group_creator(group_id));

-- group_member: see memberships of your groups; a member may leave (delete own row).
-- No INSERT/UPDATE policy: joining goes through create_group()/join_group().
create policy "group_member: read my groups" on public.group_member
  for select to authenticated
  using (public.is_group_member(group_id));
create policy "group_member: member leaves" on public.group_member
  for delete to authenticated
  using (user_id = (select auth.uid()) and role = 'member');

-- capsule: personal = only the creator; group = only current members.
-- Edit/delete: only the creator, who must still be a member for a group capsule.
create policy "capsule: read" on public.capsule
  for select to authenticated
  using (
    (group_id is null and user_id = (select auth.uid()))
    or (group_id is not null and public.is_group_member(group_id))
  );
create policy "capsule: create" on public.capsule
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (group_id is null or public.is_group_member(group_id))
  );
create policy "capsule: creator edits" on public.capsule
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and (group_id is null or public.is_group_member(group_id))
  )
  with check (
    user_id = (select auth.uid())
    and (group_id is null or public.is_group_member(group_id))
  );
create policy "capsule: creator deletes" on public.capsule
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and (group_id is null or public.is_group_member(group_id))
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

-------------------------------------------------------------------------------
-- 05_move_rls_helpers_private  (keep RLS helpers out of the public API)
-------------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.is_group_member(int)    set schema private;
alter function public.is_group_creator(int)   set schema private;
alter function public.shares_group_with(uuid) set schema private;

-------------------------------------------------------------------------------
-- 06_contributors_and_short_invite_code
-------------------------------------------------------------------------------
-- Who has submitted to a capsule (usernames only, never content).
-- Callable only by someone who can see the capsule (owner of a personal capsule / current member).
create or replace function public.get_capsule_contributors(p_capsule_id int)
returns table (user_id uuid, username varchar)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_group_id int;
  v_owner    uuid;
begin
  select c.group_id, c.user_id into v_group_id, v_owner
  from public.capsule c where c.capsule_id = p_capsule_id;
  if not found
     or (v_group_id is null and v_owner <> auth.uid())
     or (v_group_id is not null and not private.is_group_member(v_group_id)) then
    raise exception 'Capsule not found';
  end if;
  return query
    select s.user_id, u.username
    from public.submission s
    join public.app_user u on u.user_id = s.user_id
    where s.capsule_id = p_capsule_id
    order by s.updated_at;
end;
$$;
revoke execute on function public.get_capsule_contributors(int) from public, anon;
grant execute on function public.get_capsule_contributors(int) to authenticated;

-- Invite codes: 6 characters, no look-alikes (0/O, 1/I/L)
create or replace function public.create_group(p_group_name varchar)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_chars    text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code     varchar(10);
  v_group_id int;
begin
  if v_uid is null then
    raise exception 'Please log in first';
  end if;
  if p_group_name is null or trim(p_group_name) = '' then
    raise exception 'Group name cannot be blank';
  end if;
  loop
    select string_agg(substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1), '')
      into v_code from generate_series(1, 6);
    exit when not exists (select 1 from public.app_group g where g.invite_code = v_code);
  end loop;
  insert into public.app_group (group_name, invite_code)
  values (trim(p_group_name), v_code)
  returning group_id into v_group_id;
  insert into public.group_member (group_id, user_id, role)
  values (v_group_id, v_uid, 'creator');
  return v_group_id;
end;
$$;
