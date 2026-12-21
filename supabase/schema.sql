-- ============================================================================
-- THE GRAND AFFAIR — Elektron Best Dressed Voting Platform
-- Supabase / Postgres schema, Row Level Security and secure RPCs.
--
-- SETUP (5 minutes):
--   1. Create a project at supabase.com
--   2. SQL Editor → paste this entire file → Run
--   3. Authentication → Users → Add user (the organiser/admin email+password)
--   4. Run:  insert into public.admin_users (email)
--            values ('YOUR-ADMIN-EMAIL');   -- repeat per organiser
--   5. Copy Project URL + anon key into the app's .env.local (see README)
--
-- HOW VOTING WORKS
--   Guests vote with their FULL NAME (no codes to print or issue). The
--   normalised name (trimmed, whitespace-collapsed, lowercased) is unique
--   in the votes table, so once a name has voted it can never vote again —
--   enforced by a database unique index inside the atomic cast_vote()
--   transaction, safe even under simultaneous submissions.
--
-- SECURITY MODEL
--   * Public (anon) can: read ACTIVE nominees, read settings,
--     read aggregated results via public_results(), and vote ONLY via the
--     cast_vote() RPC (supplying a name + nominee).
--   * Public can NEVER: insert/update/delete votes, read voter names,
--     edit nominees, or change settings (RLS below). Voter names are
--     visible to administrators only (voter register).
--   * Admins (authenticated + present in admin_users) can manage nominees,
--     photos, settings, view the register and reset the competition.
--   * The service-role key is never used in frontend code.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── Tables ──────────────────────────────────────────────────────────────────
create table if not exists public.nominees (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  department     text,
  category       text not null default 'female' check (category in ('male', 'female')),
  photograph_url text,
  is_active      boolean not null default true,
  display_order  int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.votes (
  id          uuid primary key default gen_random_uuid(),
  nominee_id  uuid not null references public.nominees(id) on delete cascade,
  voter_name  text not null,               -- display form, as entered (trimmed)
  category    text not null default 'female' check (category in ('male', 'female')),
  created_at  timestamptz not null default now()
);

-- One vote per NAME per CATEGORY (male/female), enforced by the database
-- itself. Normalised: trimmed, internal whitespace collapsed, lowercased —
-- so 'Adaeze Okafor', 'adaeze okafor' and 'Adaeze  Okafor' collide.
drop index if exists public.idx_votes_voter_name_unique;
create unique index if not exists idx_votes_voter_category_unique
  on public.votes ((lower(regexp_replace(btrim(voter_name), '\s+', ' ', 'g'))), category);

create table if not exists public.settings (
  id              uuid primary key default gen_random_uuid(),
  event_name      text not null default 'The Grand Affair',
  event_tagline   text not null default 'An Evening of Excellence',
  event_date      text not null default '21 December 2026',
  event_venue     text not null default 'The Hall of Odin, Ikate, Elegushi',
  voting_status   text not null default 'closed' check (voting_status in ('open','closed')),
  voting_open_at  timestamptz,
  voting_close_at timestamptz,
  timezone        text not null default 'Africa/Lagos',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Administrators: Supabase Auth users whose email appears here.
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

create index if not exists idx_votes_nominee_id on public.votes (nominee_id);
create index if not exists idx_nominees_active_order on public.nominees (is_active, display_order);

-- Singleton settings row (safe to re-run)
insert into public.settings (event_name, event_tagline, event_date, event_venue, voting_status)
select 'The Grand Affair', 'An Evening of Excellence', '21 December 2026',
       'The Hall of Odin, Ikate, Elegushi', 'closed'
where not exists (select 1 from public.settings);

-- ── updated_at trigger ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_nominees_touch on public.nominees;
create trigger trg_nominees_touch before update on public.nominees
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_settings_touch on public.settings;
create trigger trg_settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ── Admin check ─────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.admin_users
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.nominees     enable row level security;
alter table public.votes        enable row level security;
alter table public.settings     enable row level security;
alter table public.admin_users  enable row level security;

-- nominees: public reads ACTIVE rows only; admins full access.
drop policy if exists nominees_public_read on public.nominees;
create policy nominees_public_read on public.nominees
  for select to anon, authenticated using (is_active = true or public.is_admin());

drop policy if exists nominees_admin_write on public.nominees;
create policy nominees_admin_write on public.nominees
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- settings: public read (status + event info); admins write.
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings
  for select to anon, authenticated using (true);

drop policy if exists settings_admin_write on public.settings;
create policy settings_admin_write on public.settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- votes: NO direct public access (voter names must never leak).
-- Admins may read the register; writes happen exclusively inside
-- cast_vote() / admin_reset_competition().
drop policy if exists votes_admin_read on public.votes;
create policy votes_admin_read on public.votes
  for select to authenticated using (public.is_admin());

-- admin_users: admins can read the list (self-management); no public access.
drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (public.is_admin());

-- ── API access grants ───────────────────────────────────────────────────────
-- RLS policies above decide WHICH rows each role can touch; these grants give
-- the anon/authenticated roles permission to use the tables at all via the API.
-- (Without them, requests fail with "permission denied for table ...".)
grant usage on schema public to anon, authenticated;
grant select on public.nominees to anon;
grant select, insert, update, delete on public.nominees to authenticated;
grant select on public.settings to anon;
grant select, insert, update, delete on public.settings to authenticated;
grant select on public.votes to authenticated;
grant select on public.admin_users to authenticated;

-- ── Storage bucket for nominee photographs ──────────────────────────────────
insert into storage.buckets (id, name, public)
values ('nominee-photos', 'nominee-photos', true)
on conflict (id) do nothing;

drop policy if exists nominee_photos_public_read on storage.objects;
create policy nominee_photos_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'nominee-photos');

drop policy if exists nominee_photos_admin_write on storage.objects;
create policy nominee_photos_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'nominee-photos' and public.is_admin())
  with check (bucket_id = 'nominee-photos' and public.is_admin());

-- ── cast_vote(): the ONLY way a vote is recorded. Fully atomic. ─────────────
-- Validates the name (full name: first + surname), checks voting is open
-- and the nominee is active, then inserts. The unique index on the
-- normalised name + category is the backstop: a name can never insert
-- a second vote in the same category, even concurrently.
create or replace function public.cast_vote(p_voter_name text, p_nominee_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_status  text;
  v_name    text := regexp_replace(btrim(coalesce(p_voter_name, '')), '\s+', ' ', 'g');
  v_nominee public.nominees%rowtype;
begin
  select voting_status into v_status from public.settings order by created_at limit 1;
  if v_status is distinct from 'open' then
    return jsonb_build_object('ok', false, 'error', 'VOTING_CLOSED');
  end if;

  if char_length(v_name) < 3 or char_length(v_name) > 80
     or position(' ' in v_name) = 0
     or v_name !~ '^[[:alpha:]][[:alpha:] ''.-]*$' then
    return jsonb_build_object('ok', false, 'error', 'INVALID_NAME');
  end if;

  select * into v_nominee from public.nominees where id = p_nominee_id;
  if not found or v_nominee.is_active is distinct from true then
    return jsonb_build_object('ok', false, 'error', 'NOMINEE_UNAVAILABLE');
  end if;

  insert into public.votes (nominee_id, voter_name, category)
  values (p_nominee_id, v_name, v_nominee.category);

  return jsonb_build_object('ok', true);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'NAME_ALREADY_USED');
end $$;

revoke all on function public.cast_vote(text, uuid) from public;
grant execute on function public.cast_vote(text, uuid) to anon, authenticated;

-- ── public_results(): aggregated standings only — never voter names. ────────
create or replace function public.public_results()
returns table (
  nominee_id     uuid,
  full_name      text,
  department     text,
  category       text,
  photograph_url text,
  display_order  int,
  is_active      boolean,
  votes          bigint
)
language sql security definer set search_path = public stable as $$
  select n.id, n.full_name, n.department, n.category, n.photograph_url,
         n.display_order, n.is_active, count(v.id) as votes
    from public.nominees n
    left join public.votes v on v.nominee_id = n.id
   group by n.id, n.full_name, n.department, n.category, n.photograph_url, n.display_order, n.is_active
   order by votes desc, n.display_order asc;
$$;

revoke all on function public.public_results() from public;
grant execute on function public.public_results() to anon, authenticated;

-- ── admin_reset_competition(): clears all votes (names freed). ──────────────
create or replace function public.admin_reset_competition()
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'unauthorized';
  end if;
  delete from public.votes;
end $$;

revoke all on function public.admin_reset_competition() from public;
grant execute on function public.admin_reset_competition() to authenticated;

-- ── Realtime (leaderboard live updates) ─────────────────────────────────────
do $$
begin
  alter publication supabase_realtime add table public.votes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.settings;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- Done. Next: create your admin Auth user and grant it via admin_users,
-- then put the project URL + anon key into the app's .env.local.
-- Default voting_status is 'closed': open it from the admin dashboard
-- on the day of the event.
-- ============================================================================
