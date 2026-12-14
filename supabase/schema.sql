-- One2One English: database for many students.
-- Run once in Supabase → SQL Editor → New query → paste all → Run. Safe to run again.

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_url text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- each student's whole progress (the same object the app used to keep in localStorage)
create table if not exists public.user_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- teacher's marks per lesson; lesson_key = "levelId:unitId:lessonId"
create table if not exists public.marks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_key text not null,
  main smallint check (main between 0 and 20),
  bonus smallint check (bonus between 0 and 4),
  comment text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_key)
);

-- emails that become admin when they sign in (only readable here, in the SQL Editor)
create table if not exists public.admin_emails (email text primary key);

alter table public.profiles enable row level security;
alter table public.user_state enable row level security;
alter table public.marks enable row level security;
alter table public.admin_emails enable row level security;

-- ---------- helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not blocked);
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not blocked);
$$;

-- a new sign-in gets a profile; emails in admin_emails become admin
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', ''),
    case when exists (select 1 from admin_emails a where lower(a.email) = lower(new.email)) then 'admin' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- students can change their name, but not their role, block or email
-- (changes made here in the SQL Editor have no signed-in user and are allowed)
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.blocked := old.blocked;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- admin removes a student completely (their account, progress and marks)
create or replace function public.admin_delete_user(uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can delete users'; end if;
  if uid = auth.uid() then raise exception 'You cannot delete yourself'; end if;
  delete from auth.users where id = uid;
end $$;

revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ---------- who can do what ----------
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: update own or admin" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

drop policy if exists "state: read own or admin" on public.user_state;
create policy "state: read own or admin" on public.user_state
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "state: insert own" on public.user_state;
create policy "state: insert own" on public.user_state
  for insert with check (user_id = auth.uid() and public.is_active());
drop policy if exists "state: update own" on public.user_state;
create policy "state: update own" on public.user_state
  for update using (user_id = auth.uid() and public.is_active()) with check (user_id = auth.uid());

drop policy if exists "marks: read own or admin" on public.marks;
create policy "marks: read own or admin" on public.marks
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "marks: admin writes" on public.marks;
create policy "marks: admin writes" on public.marks
  for all using (public.is_admin()) with check (public.is_admin());

revoke all on public.profiles, public.user_state, public.marks, public.admin_emails from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.user_state to authenticated;
grant select, insert, update, delete on public.marks to authenticated;

-- people who signed in before this script ran get a profile too
insert into public.profiles (id, email, full_name, avatar_url)
select id, email,
  coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''),
  coalesce(raw_user_meta_data ->> 'avatar_url', raw_user_meta_data ->> 'picture', '')
from auth.users
on conflict (id) do nothing;

-- ---------- leaderboard (Stats page) ----------
-- Everyone signed in sees the ranking by coins: name, picture, coins and streak only
-- (no emails, no answers). since = 'YYYY-MM-DD' counts coins earned from that day; null = all time.
create or replace function public.leaderboard(since text default null)
returns table (user_id uuid, name text, avatar_url text, coins integer, streak integer, streak_last text, is_me boolean)
language sql stable security definer set search_path = public as $$
  select
    p.id,
    coalesce(nullif(p.full_name, ''), nullif(s.state ->> 'name', ''), 'Student'),
    p.avatar_url,
    case
      when since is null then coalesce((s.state ->> 'coins')::int, 0)
      else coalesce((
        select sum(coalesce((d.value ->> 'c')::int, 0))
        from jsonb_each(coalesce(s.state -> 'daily', '{}'::jsonb)) as d
        where d.key >= since
      ), 0)::int
    end as coins,
    coalesce((s.state -> 'streak' ->> 'count')::int, 0),
    coalesce(s.state -> 'streak' ->> 'last', ''),
    p.id = auth.uid()
  from profiles p
  left join user_state s on s.user_id = p.id
  where not p.blocked and public.is_active()
  order by 4 desc, 2
  limit 200;
$$;

revoke execute on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;
