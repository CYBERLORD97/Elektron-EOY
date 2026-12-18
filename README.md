# THE GRAND AFFAIR — Best Dressed Voting Platform

Official QR-code voting platform for the **Best Dressed** competition at
**Elektron's End of Year Celebration** — *An Evening of Excellence*,
**21 December 2026**, The Hall of Odin, Ikate, Elegushi. Black Tie.

Built with React + TypeScript + Tailwind CSS, backed by **Supabase**
(Postgres, Row Level Security, Auth, Storage, Realtime) with an atomic
voting transaction. The competition awards **Best Dressed Male** and
**Best Dressed Female** (separate nominee categories and leaderboards).
The design extends the event invitation — midnight emerald `#001B16`,
deep forest `#003B2D`, antique gold `#B99A55`, warm ivory `#F1E8D8` —
through a contemporary studio lens: Sora display type with Fraunces
italic accents, Manrope UI text, kinetic hero typography, a rotating
badge, marquee strip, scroll reveals, tilt cards and a confetti moment
on a successful vote. The official Elektron logo (extracted from the
event artwork) is used throughout.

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
| `/vote` | Nominee gallery, selection, voting-code modal, confirmation |
| `/results` | Live leaderboard (auto-updates, tie-aware) |
| `/admin` | Login: `admin@elektron.example` / `GrandAffair2026` |

Seeded demo codes are shown under Admin → Voting Codes. Everything you
do there (add nominees + photos, generate codes, open/close voting,
reset) behaves exactly as it will live.

## Go live with Supabase (≈10 minutes)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **SQL Editor → paste `supabase/schema.sql` → Run.** This creates
   `nominees`, `votes`, `voting_codes`, `settings`, `admin_users`,
   RLS policies, the Storage bucket `nominee-photos`, and the secure
   RPCs (`cast_vote`, `public_results`, `admin_reset_competition`).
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
   `supabase functions deploy cast-vote`.
7. **Admin → QR Code tab:** enter the permanent public URL, download
   the PNG, print for table cards/signage, and test on Android + iPhone.
8. **On the day:** Admin → Nominees (upload photos) → Voting Codes
   (generate + download CSV, print/share one per guest) → Controls →
   **Open Voting**. Close voting afterwards to freeze final results,
   then **Export Results CSV**.

## Security model

- **One code, one vote — enforced by the database.** `votes.voting_code_id`
  is `UNIQUE`, and `cast_vote()` locks the code row (`FOR UPDATE`),
  verifies voting is open, the nominee is active and the code is unused,
  inserts the vote and marks the code used — all in one transaction.
  Concurrent reuse cannot double-vote.
- **Raw codes are never stored.** Only SHA-256 hashes (+ a short
  `GA-XXXX` hint for admin identification) are persisted. Full codes are
  shown/exportable exactly once, at generation. Public pages never see
  codes or hashes.
- **RLS everywhere.** Anonymous visitors can only read *active* nominees,
  settings, and aggregated standings via `public_results()`. Direct vote
  inserts, nominee edits, code generation and settings changes are
  impossible without an authenticated admin listed in `admin_users`.
- **No service-role key in the browser** — only the anon key, which RLS
  renders safe.
- **Live updates:** Supabase Realtime on `votes`/`settings` (+ a light
  polling fallback). The leaderboard never exposes individual votes.

## Event-day checklist

- [ ] Nominee photos uploaded, names/departments checked, order set
- [ ] Voting codes generated (≤150 per batch), CSV downloaded & printed
- [ ] QR code generated from the permanent URL, printed/tested on phones
- [ ] Voting opened from Admin → Controls (takes effect instantly)
- [ ] Leaderboard spot-checked on a second phone
- [ ] Voting closed after the announcement window; results CSV exported

## Testing performed

Automated logic tests against the voting engine (12/12 pass): valid vote
recorded exactly once · code reuse rejected · invalid code rejected ·
closed voting rejected without consuming the code · reopening preserves
unused codes · counts increment precisely · code listings expose no
hashes. Production build (`tsc` + Vite) is clean; all four routes serve
correctly; layout is mobile-first (2-up gallery, sticky vote bar,
bottom-sheet code modal).

## Project structure

```
src/
  pages/        Landing · Vote · Results · Admin
  components/   Layout, Ornaments (gold flourishes), Logo, NomineePhoto, admin/*
  lib/          api.ts (Supabase ⇄ demo abstraction), codes.ts (hashing),
                demoStore.ts (rehearsal store), supabase.ts, types.ts
supabase/
  schema.sql            Postgres schema, RLS, RPCs, Storage policies
  functions/cast-vote/  Optional trusted Edge Function endpoint
```
