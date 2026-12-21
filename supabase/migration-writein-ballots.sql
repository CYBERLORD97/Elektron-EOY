-- ============================================================================
-- ELEKTRON EOY — switch to WRITE-IN BALLOTS (run ONCE in existing project)
--
-- HOW: Supabase dashboard ("Elektron EOY" project) → SQL Editor →
--      New query → paste this whole file → Run. That's it.
--
-- WHAT IT DOES
--   Removes the old nominee-picking tables (nominees, votes) and their
--   RPCs, and adds the write-in ballot system used by the current app:
--     ballots table        one row per person per category (Female/Male)
--     cast_ballot()        atomic one-ballot-per-person submission
--     public_results()     aggregated tally of written-in names
--     admin_list_ballots() admin-only register
--     admin_reset_competition() clears all ballots (admin only)
--   KEEPS untouched: settings (open/closed status), admin_users, login.
--   The old data was only test rows (2 nominees, 0 votes), so nothing
--   real is lost. The leftover "nominee-photos" storage bucket is unused
--   by the new model and can be ignored (or deleted in Storage settings).
-- ============================================================================

-- ── Remove the old nominee-picking machinery ────────────────────────────────
drop function if exists public.public_results();
drop function if exists public.cast_vote(text, uuid);
drop function if exists public.admin_reset_competition();

drop table if exists public.votes;
drop table if exists public.nominees;

-- ── Write-in ballots ────────────────────────────────────────────────────────
create extension if not exists pgcrypto;

create table public.ballots (
  id          uuid primary key default gen_random_uuid(),
  voter_name  text not null,               -- guest's own name, display form
  voter_key   text not null,               -- normalised (trimmed, collapsed, lowercased)
  category    text not null check (category in ('male', 'female')),
  pick_name   text not null,               -- written-in name, display form
  pick_key    text not null,               -- normalised pick (grouping key)
  pick_count  int  not null default 0,     -- running total of ballots for this pick
  created_at  timestamptz not null default now(),
  -- One ballot per person: each voter_key can appear once per category.
  constraint ballots_one_per_person_category unique (voter_key, category)
);

create index idx_ballots_category_pick on public.ballots (category, pick_key);
create index idx_ballots_created_at on public.ballots (created_at);

alter table public.ballots enable row level security;

drop policy if exists ballots_admin_read on public.ballots;
create policy ballots_admin_read on public.ballots
  for select to authenticated using (public.is_admin());

drop policy if exists ballots_admin_delete on public.ballots;
create policy ballots_admin_delete on public.ballots
  for delete to authenticated using (public.is_admin());

grant usage on schema public to anon, authenticated;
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
