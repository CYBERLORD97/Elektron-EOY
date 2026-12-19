// The Grand Affair — secure voting Edge Function (trusted endpoint).
//
// The web app normally calls the cast_vote() RPC directly with the anon
// key (RLS prevents any other write path). This Edge Function is provided
// as an equivalent trusted server-side endpoint: it validates input shape
// and delegates to the same atomic cast_vote() transaction using the
// service-role key, which never reaches the browser.
//
// Deploy:  supabase functions deploy cast-vote
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by the
//          Supabase platform automatically.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ ok: false, error: 'NETWORK_ERROR' }, 405);

  let payload: { voter_name?: unknown; nominee_id?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ ok: false, error: 'INVALID_NAME' }, 400);
  }

  const voterName = String(payload.voter_name ?? '').trim().replace(/\s+/g, ' ');
  const nomineeId = String(payload.nominee_id ?? '');
  if (voterName.length < 3 || voterName.length > 80 || !voterName.includes(' ') || !UUID_RE.test(nomineeId)) {
    return json({ ok: false, error: 'INVALID_NAME' }, 400);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data, error } = await supabase.rpc('cast_vote', {
    p_voter_name: voterName,
    p_nominee_id: nomineeId,
  });
  if (error) return json({ ok: false, error: 'NETWORK_ERROR' }, 502);
  return json(data);
});
