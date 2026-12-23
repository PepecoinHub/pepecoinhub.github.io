// human-pass: a fresh "human" pass before joining a PEP Drop (owner, 2026-12-04).
// The page runs Cloudflare Turnstile (widget "PondOS Pepmas", action "gdrop") and POSTs { token } here with the
// player's Supabase login. We ask Cloudflare whether the token is real and made on pepecoinhub.com; if yes, the
// player gets a 30-minute pass (gry_human_pass_grant), which gry_gdrop_join asks for when games.gdrop_human says so.
//
// Settings (Supabase > Edge Functions):
//   - secret TURNSTILE_SECRET = the Secret Key of the Turnstile widget (never in the repo or the page)
//   - "Verify JWT" OFF: we check the login ourselves (guests and Discord players both have one)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.

const SECRET = Deno.env.get('TURNSTILE_SECRET') ?? '';
const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ORIGINS = ['https://pepecoinhub.com', 'https://www.pepecoinhub.com', 'https://pepecoinhub.github.io'];

function cors(req: Request) {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '7200',   // the browser remembers the permission for 2 hours (Chrome's limit): fewer OPTIONS
    'Vary': 'Origin',
  };
}
function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, message: 'POST only.' });
  if (!SECRET) return json(req, 503, { ok: false, message: 'The human check is not set up yet.' });

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!jwt) return json(req, 401, { ok: false, message: 'Sign in first (as a guest or with Discord).' });
  const who = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + jwt } });
  const user = who.ok ? await who.json() : null;
  if (!user?.id) return json(req, 401, { ok: false, message: 'Your login expired. Reload the page and try again.' });

  let token = '';
  try { token = String((await req.json())?.token ?? ''); } catch { /* empty */ }
  if (!token || token.length > 4096) return json(req, 400, { ok: false, message: 'No human check token.' });

  const form = new FormData();
  form.append('secret', SECRET);
  form.append('response', token);
  const ip = req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  if (ip) form.append('remoteip', ip);
  form.append('idempotency_key', crypto.randomUUID());
  let v: any = null;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    v = await r.json();
  } catch (e) {
    console.error('siteverify failed', e);
    return json(req, 502, { ok: false, message: 'Cloudflare did not answer. Try again in a moment.' });
  }
  const hostOk = !v?.hostname || /(^|\.)pepecoinhub\.(com|github\.io)$/.test(String(v.hostname));
  const actionOk = !v?.action || v.action === 'gdrop';
  if (!v?.success || !hostOk || !actionOk) {
    console.log('rejected', user.id, v?.['error-codes'], v?.hostname, v?.action);
    return json(req, 403, { ok: false, message: 'The human check did not pass. Try again, or log on with Discord.' });
  }

  const g = await fetch(SB_URL + '/rest/v1/rpc/gry_human_pass_grant', {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_user: user.id }),
  });
  if (!g.ok) {
    console.error('grant failed', g.status, await g.text());
    return json(req, 500, { ok: false, message: 'Could not save the check. Try again.' });
  }
  return json(req, 200, { ok: true });
});
