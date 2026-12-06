-- 拾光星群 Database Schema

-------------------------------------------------------------------------------
-- 01 Table, Constraint, Index
-------------------------------------------------------------------------------
create table public.app_user (
  user_id  uuid primary key,
  email    varchar(255) not null unique,
  username varchar(50) not null unique
);

create table public.app_group (
  group_id    int generated always as identity primary key,
  group_name  varchar(50) not null,
  invite_code varchar(10) not null unique
);

create table public.group_member (
  group_id int not null references public.app_group(group_id) on delete cascade,
  user_id  uuid not null references public.app_user(user_id) on delete cascade,
  role     varchar(7) not null default 'member',
  primary key (group_id, user_id)
);

-- group_id 為 NULL 表示個人膠囊。
create table public.capsule (
  capsule_id  int generated always as identity primary key,
  group_id    int null references public.app_group(group_id) on delete cascade,
  user_id     uuid not null references public.app_user(user_id) on delete cascade,
  title       text not null,
  deadline_at timestamptz not null,
  unlock_at   timestamptz not null
);

create table public.submission (
  capsule_id int not null references public.capsule(capsule_id) on delete cascade,
  user_id    uuid not null references public.app_user(user_id) on delete cascade,
  content    text not null,
  updated_at timestamptz not null default current_timestamp,
  primary key (capsule_id, user_id)
);

-- 將使用者資料連到對應的 Supabase Auth 帳號。
alter table public.app_user
  add constraint app_user_user_id_fkey foreign key (user_id)
  references auth.users(id) on delete cascade;

alter table public.app_user
  add constraint app_user_username_check check (trim(username) <> '');
alter table public.app_group
  add constraint app_group_group_name_check check (trim(group_name) <> '');
alter table public.group_member
  add constraint group_member_role_check check (role in ('creator', 'member'));
alter table public.capsule
  add constraint capsule_title_check check (trim(title) <> ''),
  add constraint capsule_check check (deadline_at < unlock_at);
alter table public.submission
  add constraint submission_content_check check (trim(content) <> '');

-- 每個群組最多一位建立者。
create unique index group_member_one_creator
  on public.group_member (group_id) where role = 'creator';
create index group_member_user_idx on public.group_member (user_id);
create index capsule_group_idx on public.capsule (group_id);
create index capsule_user_idx on public.capsule (user_id);

-------------------------------------------------------------------------------
-- 02 Trigger
-------------------------------------------------------------------------------
-- T1：註冊後自動建立 app_user 紀錄。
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

-- T2：新增或變更內容時記錄投稿時間，禁止更換膠囊或投稿者。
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

-- T3：解鎖前才能改名稱或時程，時間只能維持或延後，禁止更換群組或建立者。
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

-- T4：保護建立者的成員紀錄，刪除整個群組時可連帶刪除。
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
-- 03 RLS 輔助函數（private，不對前端開放）
-------------------------------------------------------------------------------
create schema if not exists private;

-- 以擁有者權限查詢成員，避免 RLS 規則反覆呼叫自己。
create or replace function private.is_group_member(p_group_id int)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_member m
    where m.group_id = p_group_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_group_creator(p_group_id int)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_member m
    where m.group_id = p_group_id and m.user_id = (select auth.uid()) and m.role = 'creator'
  );
$$;

create or replace function private.shares_group_with(p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.group_member me
    join public.group_member other on other.group_id = me.group_id
    where me.user_id = (select auth.uid()) and other.user_id = p_user_id
  );
$$;

-------------------------------------------------------------------------------
-- 04 RPC Functions
-------------------------------------------------------------------------------
-- 註冊前檢查使用者名稱是否可用。
create or replace function public.is_username_available(p_username varchar)
returns boolean language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.app_user u where u.username = trim(p_username)
  );
$$;

-- 同一交易建立群組和建立者紀錄，邀請碼為 6 碼大寫英數。
create or replace function public.create_group(p_group_name varchar)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_chars    constant text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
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

-- 依邀請碼找群組，並將呼叫者加入為成員。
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

-- 確認膠囊的讀取權限後，只回傳投稿者的編號和名稱。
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

-------------------------------------------------------------------------------
-- 05 Grant / Revoke Privileges
-------------------------------------------------------------------------------
grant usage on schema private to authenticated;
revoke execute on function private.is_group_member(int), private.is_group_creator(int),
  private.shares_group_with(uuid) from public, anon;
grant execute on function private.is_group_member(int), private.is_group_creator(int),
  private.shares_group_with(uuid) to authenticated;

revoke execute on function public.create_group(varchar), public.join_group(varchar),
  public.get_capsule_contributors(int), public.is_username_available(varchar) from public, anon;
grant execute on function public.create_group(varchar), public.join_group(varchar),
  public.get_capsule_contributors(int) to authenticated;
grant execute on function public.is_username_available(varchar) to anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
