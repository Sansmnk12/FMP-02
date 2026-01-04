-- ==========================================================
-- SUPABASE SETUP (NO EDGE FUNCTIONS)
-- Copy/paste this in Supabase SQL Editor and run.
-- ==========================================================

-- 1) Tables
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  day text not null,
  workshop text not null,
  time_slot text not null,
  created_at timestamptz not null default now(),
  unique(day, workshop, time_slot)
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  team_name text not null,
  track_name text not null,
  created_at timestamptz not null default now()
);

-- Optional: prevent the same email from registering twice for the same session
create unique index if not exists registrations_unique_email_per_session
on public.registrations (session_id, email);

-- 2) Admins table (for admin-only viewing/export)
create table if not exists public.admins (
  email text primary key,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3) A VIEW for admin panel (joins the session info)
create or replace view public.registrations_view as
select
  r.id,
  r.created_at,
  r.full_name,
  r.email,
  r.phone,
  r.team_name,
  r.track_name,
  s.workshop,
  s.day,
  s.time_slot
from public.registrations r
join public.sessions s on s.id = r.session_id;

-- 4) Seed sessions (3 days × 3 workshops × 4 time slots)
-- Edit labels if you need different names.
insert into public.sessions (day, workshop, time_slot)
select d.day, w.workshop, t.time_slot
from (values ('Day 1'),('Day 2'),('Day 3')) as d(day)
cross join (values ('Workshop 1'),('Workshop 2'),('Workshop 3')) as w(workshop)
cross join (values ('10:00–11:00'),('12:00–13:00'),('14:00–15:00'),('16:00–17:00')) as t(time_slot)
on conflict do nothing;

-- 5) RLS (Row Level Security)
alter table public.sessions enable row level security;
alter table public.registrations enable row level security;
alter table public.admins enable row level security;

-- Sessions are readable by everyone (needed to show slots)
drop policy if exists "sessions_read_all" on public.sessions;
create policy "sessions_read_all"
on public.sessions for select
to anon, authenticated
using (true);

-- Registrations:
-- Anyone can insert (but only via the RPC below is "safe" against overbooking)
drop policy if exists "registrations_insert_all" on public.registrations;
create policy "registrations_insert_all"
on public.registrations for insert
to anon, authenticated
with check (true);

-- Nobody can read registrations unless they are an approved admin.
-- (Admin panel reads registrations_view, which depends on this.)
drop policy if exists "registrations_select_admins" on public.registrations;
create policy "registrations_select_admins"
on public.registrations for select
to authenticated
using (
  exists (
    select 1 from public.admins a
    where a.email = lower(auth.jwt() ->> 'email')
      and a.approved = true
  )
);

-- Admins table policies:
-- Allow a signed-in user to insert THEIR OWN email with approved=false (request access)
drop policy if exists "admins_self_request" on public.admins;
create policy "admins_self_request"
on public.admins for insert
to authenticated
with check (
  lower(email) = lower(auth.jwt() ->> 'email') and approved = false
);

-- Allow approved admins to read admins list
drop policy if exists "admins_read_approved" on public.admins;
create policy "admins_read_approved"
on public.admins for select
to authenticated
using (
  exists (
    select 1 from public.admins a
    where a.email = lower(auth.jwt() ->> 'email')
      and a.approved = true
  )
);

-- Allow approved admins to update admins table (approve others)
drop policy if exists "admins_update_approved" on public.admins;
create policy "admins_update_approved"
on public.admins for update
to authenticated
using (
  exists (
    select 1 from public.admins a
    where a.email = lower(auth.jwt() ->> 'email')
      and a.approved = true
  )
)
with check (true);

-- 6) The IMPORTANT part: an RPC that prevents overbooking (capacity = 20)
--    This runs inside Postgres (still "no Edge Functions").
create or replace function public.register_for_session(
  p_session_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_team_name text,
  p_track_name text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count int;
  new_id uuid;
begin
  -- Lock the session row so two people can't steal the last seat at the same time
  perform 1 from public.sessions where id = p_session_id for update;

  select count(*) into current_count
  from public.registrations
  where session_id = p_session_id;

  if current_count >= 20 then
    raise exception 'This session is FULL. Please choose another time.';
  end if;

  insert into public.registrations(session_id, full_name, email, phone, team_name, track_name)
  values (p_session_id, p_full_name, lower(p_email), p_phone, p_team_name, p_track_name)
  returning id into new_id;

  return new_id;
end;
$$;

-- Allow anon/authenticated users to call the function
grant execute on function public.register_for_session(uuid, text, text, text, text, text) to anon, authenticated;

-- 7) Seed your FIRST approved admin email (CHANGE THIS)
-- IMPORTANT: put YOUR admin email here, run once, then you can approve others in UI.
insert into public.admins(email, approved)
values ('YOUR_ADMIN_EMAIL_HERE', true)
on conflict (email) do update set approved = true;
