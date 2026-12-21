-- ============================================================================
-- THE GRAND AFFAIR — Elektron Best Dressed Voting Platform (WRITE-IN BALLOTS)
-- Supabase / Postgres schema, Row Level Security and secure RPCs.
--
-- SETUP (5 minutes, fresh project):
--   1. Create a project at supabase.com
--   2. SQL Editor → paste this entire file → Run
--   3. Authentication → Users → Add user (the organiser/admin email+password)
--   4. Run:  insert into public.admin_users (email)
--            values ('YOUR-ADMIN-EMAIL');   -- repeat per organiser
--   5. Copy Project URL + anon (publishable) key into the app's .env.local
--      (see README). The URL must be exactly https://<ref>.supabase.co
--      with NO /rest/v1 suffix.
--
-- HOW VOTING WORKS (write-in ballots)
--   A guest opens the QR link and submits ONE ballot: their own full name
--   plus the names they write in for Best Dressed Female and Best Dressed
--   Male. The name written in most often in each category wins. The
--   normalised own name (trimmed, whitespace-collapsed, lowercased) is
--   unique per person in the ballots table, so once a name has cast a
--   ballot it can never cast another — enforced by a database unique
--   constraint inside the atomic cast_ballot() transaction.
--
-- SECURITY MODEL
--   * Public (anon) can: read settings, read aggregated tallies via
--     public_results(), and vote ONLY via the cast_ballot() RPC
--     (supplying their own name + two written-in picks).
--   * Public can NEVER: read ballots or voter names, or change settings
--     (RLS below). Ballot rows are visible to administrators only.
--   * Admins (authenticated + present in admin_users) can open/close
--     voting, view the ballot register and reset the competition.
--   * The service-role key is never used in frontend code.
--
-- NOTE: projects set up with the earlier nominee-gallery schema should
-- run supabase/migration-writein-ballots.sql instead of this file.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── Tables ──────────────────────────────────────────────────────────────────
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

-- One row per person per category. A single guest ballot (own name +
-- Female pick + Male pick) is stored as two rows sharing voter_key.
create table if not exists public.ballots (
  id          uuid primary key default gen_random_uuid(),
  voter_name  text not null,               -- guest's own name, display form
  voter_key   text not null,               -- normalised (trimmed, collapsed, lowercased)
  category    text not null check (category in ('male', 'female')),
  pick_name   text not null,               -- written-in name, display form
  pick_key    text not null,               -- normalised pick (grouping key)
  pick_count  int  not null default 0,     -- running total of ballots for this pick
  created_at  timestamptz not null default now(),
  constraint ballots_one_per_person_category unique (voter_key, category)
);

create index if not exists idx_ballots_category_pick on public.ballots (category, pick_key);
create index if not exists idx_ballots_created_at on public.ballots (created_at);

-- Singleton settings row (safe to re-run)
insert into public.settings (event_name, event_tagline, event_date, event_venue, voting_status)
select 'The Grand Affair', 'An Evening of Excellence', '21 December 2026',
       'The Hall of Odin, Ikate, Elegushi', 'closed'
where not exists (select 1 from public.settings);

-- ── updated_at trigger ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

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
alter table public.settings     enable row level security;
alter table public.admin_users  enable row level security;
alter table public.ballots      enable row level security;

-- settings: public read (status + event info); admins write.
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings
  for select to anon, authenticated using (true);

drop policy if exists settings_admin_write on public.settings;
create policy settings_admin_write on public.settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ballots: NO direct public access (voter names must never leak).
-- Admins may read the register; writes happen exclusively inside
-- cast_ballot() / admin_reset_competition().
drop policy if exists ballots_admin_read on public.ballots;
create policy ballots_admin_read on public.ballots
  for select to authenticated using (public.is_admin());

drop policy if exists ballots_admin_delete on public.ballots;
create policy ballots_admin_delete on public.ballots
  for delete to authenticated using (public.is_admin());

-- admin_users: admins can read the list (self-management); no public access.
drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (public.is_admin());

-- ── API access grants ───────────────────────────────────────────────────────
-- RLS policies above decide WHICH rows each role can touch; these grants give
-- the anon/authenticated roles permission to use the tables at all via the API.
-- (Without them, requests fail with "permission denied for table ...".)
grant usage on schema public to anon, authenticated;
grant select on public.settings to anon;
grant select, insert, update, delete on public.settings to authenticated;
grant select on public.admin_users to authenticated;
grant select, delete on public.ballots to authenticated;

-- ── Cast one ballot (guest submits own name + Female pick + Male pick) ──────
create or replace function public.cast_ballot(p_voter_name text, p_female text, p_male text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_voter  text := regexp_replace(btrim(coalesce(p_voter_name, '')), '\s+', ' ', 'g');
  v_female text := regexp_replace(btrim(coalesce(p_female, '')), '\s+', ' ', 'g');
  v_male   text := regexp_replace(btrim(coalesce(p_male, '')), '\s+', ' ', 'g');
  v_key    text := lower(v_voter);
  v_fkey   text := lower(v_female);
  v_mkey   text := lower(v_male);
  v_alpha  text := '^[[:alpha:]][[:alpha:] ''.\-]*$';
begin
  if (select voting_status from public.settings order by created_at asc limit 1) is distinct from 'open' then
    return jsonb_build_object('ok', false, 'error', 'VOTING_CLOSED');
  end if;

  if not (length(v_voter) between 3 and 80 and position(' ' in v_voter) > 0 and v_voter ~ v_alpha) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_NAME');
  end if;

  -- Picks may be a first name, a surname, or a full name (no space required).
  if not (length(v_female) between 2 and 80 and v_female ~ v_alpha
      and length(v_male) between 2 and 80 and v_male ~ v_alpha) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_PICK');
  end if;

  if exists (select 1 from public.ballots where voter_key = v_key) then
    return jsonb_build_object('ok', false, 'error', 'NAME_ALREADY_USED');
  end if;

  insert into public.ballots (voter_name, voter_key, category, pick_name, pick_key, pick_count)
  values
    (v_voter, v_key, 'female', v_female, v_fkey, 1),
    (v_voter, v_key, 'male',   v_male,   v_mkey, 1)
  on conflict (voter_key, category) do nothing;

  -- Refresh the denormalised running totals for the two picks just cast.
  update public.ballots b
     set pick_count = (select count(*)::int from public.ballots c
                        where c.category = 'female' and c.pick_key = v_fkey)
   where b.category = 'female' and b.pick_key = v_fkey;
  update public.ballots b
     set pick_count = (select count(*)::int from public.ballots c
                        where c.category = 'male' and c.pick_key = v_mkey)
   where b.category = 'male' and b.pick_key = v_mkey;

  return jsonb_build_object('ok', true);
end;
$$;

-- ── Public tally (aggregates only — voter names never leave the function) ──
create or replace function public.public_results()
returns table (category text, pick_name text, votes int)
language sql stable security definer set search_path = public
as $$
  select category, pick_name, votes
  from (
    select distinct on (category, pick_key) category, pick_name, pick_count as votes
    from public.ballots
    order by category, pick_key, pick_count desc, created_at asc
  ) d
  order by votes desc, pick_name asc;
$$;

-- ── Admin-only ballot register ──────────────────────────────────────────────
create or replace function public.admin_list_ballots()
returns setof public.ballots
language sql stable security definer set search_path = public
as $$
  select * from public.ballots
  where public.is_admin()
  order by created_at desc;
$$;

-- ── Admin reset (clears every ballot; every name may vote again) ────────────
create or replace function public.admin_reset_competition()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  delete from public.ballots;
end;
$$;

grant execute on function public.cast_ballot(text, text, text) to anon, authenticated;
grant execute on function public.public_results() to anon, authenticated;
grant execute on function public.admin_list_ballots() to authenticated;
grant execute on function public.admin_reset_competition() to authenticated;

notify pgrst, 'reload schema';
