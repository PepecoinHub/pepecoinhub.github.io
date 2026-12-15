// scrypt-enter: one entry in the Scrypt Family Giveaway (owner + chromatic, 2026-12-15).
// pepecoinhub.com/scrypt runs Cloudflare Turnstile (same widget as the Pepmas drop, action "scrypt") and POSTs
// { token, coin, answer, name, kind, contact, ref } here. No login: we ask Cloudflare whether the visitor is human,
// then save the entry with public.scrypt_enter_server (service role only), which hashes the IP and applies every rule
// (one entry per contact, max 3 per network, referral tickets). See games/supabase/update_scrypt_giveaway.sql.
//
// Settings (Supabase > Edge Functions): secret TURNSTILE_SECRET (already set for human-pass); "Verify JWT" OFF.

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
    'Vary': 'Origin',
  };
}
function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}
const str = (v: unknown, n: number) => String(v ?? '').slice(0, n);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, message: 'POST only.' });
  if (!SECRET) return json(req, 503, { ok: false, message: 'The human check is not set up yet.' });

  let b: any = {};
  try { b = await req.json(); } catch { /* empty */ }
  const token = str(b?.token, 4096);
  if (!token) return json(req, 400, { ok: false, message: 'Please finish the human check first.' });

  const ip = req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  const form = new FormData();
  form.append('secret', SECRET);
  form.append('response', token);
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
  const actionOk = !v?.action || v.action === 'scrypt';
  if (!v?.success || !hostOk || !actionOk) {
    console.log('rejected', v?.['error-codes'], v?.hostname, v?.action);
    return json(req, 403, { ok: false, message: 'The human check did not pass. Please try again.' });
  }

  const p = {
    coin: str(b?.coin, 10), answer: str(b?.answer, 400), name: str(b?.name, 60),
    kind: str(b?.kind, 10), contact: str(b?.contact, 140), ref: str(b?.ref, 20),
  };
  const r = await fetch(SB_URL + '/rest/v1/rpc/scrypt_enter_server', {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p, p_ip: ip ?? '' }),
  });
  const out = await r.json().catch(() => null);
  if (!r.ok) {
    // Rule messages from the database (duplicate, network cap, closed...) go back to the visitor as they are.
    const msg = typeof out?.message === 'string' && out.message.length < 200 ? out.message : 'Could not save your entry. Try again.';
    if (!out?.message) console.error('enter failed', r.status, out);
    return json(req, 400, { ok: false, message: msg });
  }
  return json(req, 200, out);
});
