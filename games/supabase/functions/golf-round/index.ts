// golf-round: checks a Pond Golf round and saves it (owner, 2026-12-07).
// The page POSTs { day, shots: [[[vx, vy], ...], [...], [...]], nick, vs } with the player's Supabase login.
// We replay every shot with golf-engine.js (the same file the page uses, kept identical by
// tests/golf-engine.test.mjs). Only a round that really ends in the cup on all 3 holes is saved, through
// gry_golf_record (service role only), which decides if it is the ranked round of the day.
//
// Settings (Supabase > Edge Functions): "Verify JWT" OFF, we check the login ourselves (guests and Discord players
// both have one). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import './golf-engine.js';

// deno-lint-ignore no-explicit-any
const G = (globalThis as any).PondGolf;
const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ORIGINS = ['https://pepecoinhub.com', 'https://www.pepecoinhub.com', 'https://pepecoinhub.github.io'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
async function sha(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pond-golf:' + t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, message: 'POST only.' });

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!jwt) return json(req, 401, { ok: false, message: 'Log on first (as a guest or with Discord).' });
  const who = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + jwt } });
  const user = who.ok ? await who.json() : null;
  if (!user?.id) return json(req, 401, { ok: false, message: 'Your login expired. Reload the page and try again.' });

  // deno-lint-ignore no-explicit-any
  let body: any = null;
  try { body = await req.json(); } catch { /* empty */ }
  const day = String(body?.day ?? '');
  const shots = body?.shots;
  const vs = typeof body?.vs === 'string' && UUID.test(body.vs) ? body.vs : null;
  const nick = String(body?.nick ?? '').slice(0, 40);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json(req, 400, { ok: false, message: 'Which day is that?' });
  if (JSON.stringify(shots ?? null).length > 8000) return json(req, 400, { ok: false, message: 'That round is too long.' });

  const holes = G.playRound(day, shots);
  if (!holes) {
    console.log('rejected round', user.id, day);
    return json(req, 422, { ok: false, message: 'That round does not add up. Play it again, fren.' });
  }
  const ip = req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  const r = await fetch(SB_URL + '/rest/v1/rpc/gry_golf_record', {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_user: user.id, p_day: day, p_nick: nick, p_holes: holes, p_shots: shots, p_vs: vs, p_ip: ip ? await sha(ip) : null }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    console.error('record failed', r.status, j);
    return json(req, r.status >= 500 ? 500 : 400, { ok: false, message: (j && j.message) || 'Could not save the round. Try again.' });
  }
  return json(req, 200, { ok: true, round: j });
});
