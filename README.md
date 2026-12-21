# THE GRAND AFFAIR — Best Dressed Voting Platform

Official QR-code voting platform for the **Best Dressed** competition at
**Elektron's End of Year Celebration** — *An Evening of Excellence*,
**21 December 2026**, The Hall of Odin, Ikate, Elegushi. Black Tie.

Built with React + TypeScript + Tailwind CSS, backed by **Supabase**
(Postgres, Row Level Security, Auth, Storage, Realtime) with an atomic
voting transaction. The design faithfully extends the event invitation:
midnight emerald `#001B16`, deep forest `#003B2D`, antique gold `#B99A55`,
warm ivory `#F1E8D8`, Cormorant Garamond + Montserrat, gold corner
flourishes and the original Elektron wordmark.

## Run it now (rehearsal mode)

```bash
npm install
npm run dev        # http://localhost:5173
```

With **no Supabase credentials configured**, the app runs in a fully
working rehearsal mode (data in the browser, identical rules):

| Page | What |
|---|---|
| `/` | Landing — invitation-style hero, countdown, how to vote |
| `/vote` | Write-in ballot: guest's own name + Best Dressed Female/Male picks |
| `/results` | Live leaderboard (auto-updates, tie-aware) |
| `/admin` | Login: `admin@elektron.example` / `GrandAffair2026` |

In rehearsal mode any full name that hasn't voted yet will work (e.g. “Test Voter”) — try
voting twice with it to see the duplicate protection. Everything you
do in Admin (view the ballot register, open/close voting, reset, export
results) behaves exactly as it will live. (The rehearsal ballot box
comes pre-filled with demo ballots so the leaderboard has something to
show; Admin → Reset clears it.)

## Go live with Supabase (≈10 minutes)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **SQL Editor → paste `supabase/schema.sql` → Run.** This creates
   `ballots` (write-in picks with voter names), `settings`, `admin_users`,
   RLS policies, and the secure RPCs (`cast_ballot`, `public_results`,
   `admin_list_ballots`, `admin_reset_competition`).
   **Already have a project from the earlier nominee-gallery version?**
   Run `supabase/migration-writein-ballots.sql` once instead: it swaps
   the old tables for `ballots` and keeps your settings and admin login.
   Projects set up before the short-pick update should also run
   `supabase/migration-short-pick-names.sql` once: it lets voters write
   in a first name or surname for Best Dressed instead of a full name
   (their own name still needs to be a full name, one ballot per person).
3. **Authentication → Users → Add user** — create the organiser account(s).
4. **Grant admin rights** in the SQL editor (repeat per organiser):
   ```sql
   insert into public.admin_users (email) values ('you@example.com');
   ```
5. **Configure the app:** copy `.env.example` → `.env.local` and set
   `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
   (Settings → API). The demo-mode banner disappears once these are set.
   *Never* put the service-role key in frontend env vars.
6. **Deploy** anywhere static (`npm run build` → host `dist/`, e.g.
   Vercel/Netlify). Optionally deploy the bundled Edge Function:
   Set the env vars on the host *before* building (they are baked in
   at build time), then redeploy after any change.
7. **Admin → QR Code tab:** enter the permanent public URL, download
   the PNG, print for table cards/signage, and test on Android + iPhone.
8. **On the day:** live mode starts with an empty ballot box — Admin →
   Controls → **Open Voting**. Guests scan the QR, add their own full
   name once, and write in their Best Dressed Female and Best Dressed
   Male picks. Each name may cast one ballot only; a repeat is rejected.
   The name written in most often in each category wins. Close voting
   afterwards to freeze final results, then **Export Results CSV**
   (the Ballot Register tab exports who cast what).

## Security model

- **One ballot per person — enforced by the database.** Guests submit
  their own full name plus two write-in picks; a unique constraint on
  the normalised name inside the atomic `cast_ballot()` transaction
  guarantees a name can never cast twice, even under simultaneous
  submissions.
- **Voter names are private.** Ballots are visible only to administrators
  in the Ballot Register; public pages expose aggregated tallies only.
- **RLS everywhere.** Anonymous visitors can only read settings and
  aggregated tallies via `public_results()`. Direct ballot reads/writes
  and settings changes are impossible without an authenticated admin
  listed in `admin_users`.
- **No service-role key in the browser** — only the anon key, which RLS
  renders safe.
- **Live updates:** Supabase Realtime on `ballots`/`settings` (+ a light
  polling fallback). The leaderboard never exposes individual votes.

## Event-day checklist

- [ ] Migration SQL run once (existing projects) and voting opened in Admin
- [ ] QR code generated from the permanent URL, printed/tested on phones
- [ ] Duplicate-name protection spot-checked (vote, retry with same name)
- [ ] Voting opened from Admin → Controls (takes effect instantly)
- [ ] Leaderboard spot-checked on a second phone
- [ ] Voting closed after the announcement window; results CSV exported

## Testing performed

Automated logic tests against the voting engine (12/12 pass): valid vote
recorded exactly once · same name rejected (case/spacing-insensitive) ·
invalid names rejected · closed voting rejected without consuming the
name · reopening preserves unused names · counts increment precisely ·
voter register exposes names to admins only. Production build (`tsc` + Vite) is clean; all four routes serve
correctly; layout is mobile-first (2-up gallery, sticky vote bar,
bottom-sheet code modal).

## Project structure

```
src/
  pages/        Landing · Vote · Results · Admin
  components/   Layout, Ornaments (gold flourishes), Logo, admin/*
  lib/          api.ts (Supabase ⇄ demo abstraction), names.ts (name rules),
                demoStore.ts (rehearsal store), supabase.ts, types.ts
supabase/
  schema.sql            Postgres schema, RLS, RPCs, Storage policies
  functions/cast-vote/  Optional trusted Edge Function endpoint
```
