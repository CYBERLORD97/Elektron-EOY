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
-- SECURITY MODEL
--   * Public (anon) can: read ACTIVE nominees, read settings,
--     read aggregated results via public_results(), and vote ONLY via the
--     cast_vote() RPC.
--   * Public can NEVER: insert/update/delete votes or nominees, read
--     voting_code hashes, generate codes, or change settings (RLS below).
--   * Admins (authenticated + present in admin_users) can manage nominees,
--     codes, settings, photos and reset the competition.
--   * Voting codes are stored ONLY as SHA-256 hashes (+ a short hint).
--     Raw codes exist solely in the CSV handed to the admin at generation.
-- ============================================================================

-- ── Extensions ──────────────────────────────────────────────────────────────
create extension if not exists pgcrypto;

-- ── Tables ──────────────────────────────────────────────────────────────────
create table if not exists public.nominees (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  department     text,
  photograph_url text,
  is_active      boolean not null default true,
  display_order  int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.voting_codes (
  id         uuid primary key default gen_random_uuid(),
  code_hash  text not null unique,          -- sha256 hex of normalised raw code
  code_hint  text not null,                  -- e.g. 'GA-AB12CD' (identification only)
  is_used    boolean not null default false,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id             uuid primary key default gen_random_uuid(),
  nominee_id     uuid not null references public.nominees(id) on delete cascade,
  voting_code_id uuid not null unique references public.voting_codes(id) on delete cascade,
  created_at     timestamptz not null default now()
  -- UNIQUE(voting_code_id): a code can power at most ONE vote, enforced by
  -- the database itself even under concurrent submissions.
);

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
create index if not exists idx_codes_used on public.voting_codes (is_used);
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
alter table public.voting_codes enable row level security;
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

-- voting_codes: NO public access at all (hashes must never leak).
drop policy if exists codes_admin_all on public.voting_codes;
create policy codes_admin_all on public.voting_codes
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- (cast_vote() runs SECURITY DEFINER and updates is_used itself.)

-- votes: NO direct public access. Admins may read standings source rows;
-- writes happen exclusively inside cast_vote() / admin_reset_competition().
drop policy if exists votes_admin_read on public.votes;
create policy votes_admin_read on public.votes
  for select to authenticated using (public.is_admin());

-- admin_users: admins can read the list (self-management); no public access.
drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (public.is_admin());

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
-- Locks the voting-code row, validates status/code/nominee, inserts the vote
-- (UNIQUE(voting_code_id) backstops it) and marks the code used — all in one
-- transaction. Simultaneous reuse of a code therefore cannot double-vote.
create or replace function public.cast_vote(p_code_hash text, p_nominee_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_status  text;
  v_code    public.voting_codes%rowtype;
  v_nominee public.nominees%rowtype;
begin
  select voting_status into v_status from public.settings order by created_at limit 1;
  if v_status is distinct from 'open' then
    return jsonb_build_object('ok', false, 'error', 'VOTING_CLOSED');
  end if;

  select * into v_code from public.voting_codes
   where code_hash = p_code_hash for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;
  if v_code.is_used then
    return jsonb_build_object('ok', false, 'error', 'CODE_ALREADY_USED');
  end if;

  select * into v_nominee from public.nominees where id = p_nominee_id;
  if not found or v_nominee.is_active is distinct from true then
    return jsonb_build_object('ok', false, 'error', 'NOMINEE_UNAVAILABLE');
  end if;

  insert into public.votes (nominee_id, voting_code_id)
  values (p_nominee_id, v_code.id);

  update public.voting_codes
     set is_used = true, used_at = now()
   where id = v_code.id;

  return jsonb_build_object('ok', true);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'CODE_ALREADY_USED');
end $$;

revoke all on function public.cast_vote(text, uuid) from public;
grant execute on function public.cast_vote(text, uuid) to anon, authenticated;

-- ── public_results(): aggregated standings only — never raw votes. ──────────
drop function if exists public.public_results();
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
   order by n.category asc, votes desc, n.display_order asc;
$$;

revoke all on function public.public_results() from public;
grant execute on function public.public_results() to anon, authenticated;

-- ── admin_reset_competition(): clears votes, frees every code. ──────────────
create or replace function public.admin_reset_competition()
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'unauthorized';
  end if;
  delete from public.votes;
  update public.voting_codes set is_used = false, used_at = null;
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
