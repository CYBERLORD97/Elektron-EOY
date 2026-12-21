-- ============================================================================
-- ELEKTRON EOY — allow first-name / surname picks (run ONCE, small patch)
--
-- HOW: Supabase dashboard ("Elektron EOY" project) → SQL Editor →
--      New query → paste this whole file → Run.
--
-- WHAT CHANGES: cast_ballot() now accepts a written-in pick that is a
-- first name, a surname, or a full name (2-80 letters, no space needed).
-- The voter's OWN name still requires a full name (first + surname),
-- so one person still gets exactly one ballot.
-- Nothing else changes: ballots, settings, admin login are untouched.
-- ============================================================================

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

grant execute on function public.cast_ballot(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
