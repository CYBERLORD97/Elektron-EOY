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
| `/vote` | Nominee gallery, selection, voting-code modal, confirmation |
| `/results` | Live leaderboard (auto-updates, tie-aware) |
| `/admin` | Login: `admin@elektron.example` / `GrandAffair2026` |

In rehearsal mode any full name that hasn't voted yet will work (e.g. “Test Voter”) — try
voting twice with it to see the duplicate protection. Everything you
do in Admin (add nominees + photos, view the voter register, open/close
voting, reset) behaves exactly as it will live.

## Go live with Supabase (≈10 minutes)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **SQL Editor → paste `supabase/schema.sql` → Run.** This creates
   `nominees`, `votes` (with voter names), `settings`, `admin_users`,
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
   Set the env vars on the host *before* building (they are baked in
   at build time), then redeploy after any change.
   `supabase functions deploy cast-vote`.
7. **Admin → QR Code tab:** enter the permanent public URL, download
   the PNG, print for table cards/signage, and test on Android + iPhone.
8. **Add the real nominees:** live mode starts empty (the sample
   nominees only exist in rehearsal mode) — Admin → Nominees, upload
   each photograph, and set Male/Female category per nominee.
9. **On the day:** Admin → Controls → **Open Voting**. Guests simply
   enter their full name to vote — no codes to print or issue. Each
   name may vote once per category; a repeat vote in the same category
   is rejected. Close voting afterwards to freeze final results, then
   **Export Results CSV** (the Voter Register tab exports who voted).

## Security model

- **One name, one vote — enforced by the database.** Guests vote with
  their full name; a unique index on the normalised name (trimmed,
  whitespace-collapsed, lowercased) inside the atomic `cast_vote()`
  transaction guarantees a name can never vote twice, even under
  simultaneous submissions.
- **Voter names are private.** Names are visible only to administrators
  in the Voter Register; public pages expose aggregated counts only.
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
  components/   Layout, Ornaments (gold flourishes), Logo, NomineePhoto, admin/*
  lib/          api.ts (Supabase ⇄ demo abstraction), names.ts (name rules),
                demoStore.ts (rehearsal store), supabase.ts, types.ts
supabase/
  schema.sql            Postgres schema, RLS, RPCs, Storage policies
  functions/cast-vote/  Optional trusted Edge Function endpoint
```
