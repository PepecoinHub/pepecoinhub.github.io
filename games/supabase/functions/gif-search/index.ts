// gif-search: the GIF picker in the LAN Party chat (owner, 2026-12-17). The page asks here, we ask KLIPY.
//   GET ?q=<words>&page=<1..5>   no q = trending
// The KLIPY key never reaches the page. Results use KLIPY's strictest content filter, ads are dropped, and every GIF we
// hand out is recorded (gry_gif_seen), because gry_lobby_say only takes GIFs from that list.
// Answers are kept in memory for 15 minutes (a test key allows only about 100 KLIPY calls an hour) and each visitor
// gets at most 30 searches a minute.
//
// Settings (Supabase > Edge Functions):
//   - secret KLIPY_API_KEY = the key from partner.klipy.com (never in the repo or the page)
//   - "Verify JWT" OFF: guests who only picked a nickname can send GIFs too
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.

const KEY = Deno.env.get('KLIPY_API_KEY') ?? '';
const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ORIGINS = ['https://pepecoinhub.com', 'https://www.pepecoinhub.com', 'https://pepecoinhub.github.io'];
const PATH_RE = /^https:\/\/static\.klipy\.com\/ii\/([0-9a-f]{32}\/[0-9a-z]{2}\/[0-9a-z]{2}\/[A-Za-z0-9_-]{4,48}\.webp)$/;
const PER_PAGE = 24, TTL = 15 * 60 * 1000;

const cache = new Map<string, { at: number; body: string }>();
const hits = new Map<string, number[]>();

function cors(req: Request) {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Vary': 'Origin',
  };
}
function json(req: Request, status: number, body: string) {
  return new Response(body, { status, headers: { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
async function sha(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return Array.from(b.slice(0, 12), (x) => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'GET') return json(req, 405, '{"error":"GET only."}');
  if (!KEY) return json(req, 503, '{"error":"GIFs are not set up yet."}');

  const u = new URL(req.url);
  const q = (u.searchParams.get('q') ?? '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 50);
  const page = Math.min(5, Math.max(1, parseInt(u.searchParams.get('page') ?? '1', 10) || 1));

  const ip = req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  const who = await sha('gif:' + (ip || 'none'));
  const now = Date.now();
  const mine = (hits.get(who) ?? []).filter((t) => now - t < 60000);
  if (mine.length >= 30) return json(req, 429, '{"error":"Easy on the search. Try again in a minute."}');
  mine.push(now); hits.set(who, mine);
  if (hits.size > 5000) hits.clear();

  const ck = q + '|' + page;
  const c = cache.get(ck);
  if (c && now - c.at < TTL) return json(req, 200, c.body);

  const qs = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE), content_filter: 'high', locale: 'en_US', customer_id: who });
  if (q) qs.set('q', q);
  let j: any = null, st = 0;
  try {
    const r = await fetch('https://api.klipy.com/api/v1/' + KEY + '/gifs/' + (q ? 'search' : 'trending') + '?' + qs);
    st = r.status;
    if (r.ok) j = await r.json();
  } catch (e) {
    console.error('klipy failed', e instanceof Error ? e.message : 'error');
  }
  if (!j?.data) {
    if (c) return json(req, 200, c.body);   // an old answer beats none
    return json(req, st === 429 ? 429 : 502, st === 429
      ? '{"error":"Too many GIF searches in the pond right now. Try again in a few minutes."}'
      : '{"error":"The GIF library did not answer. Try again in a moment."}');
  }

  const items: { p: string; s: string; w: number; h: number; t: string }[] = [];
  for (const x of j.data.data ?? []) {
    if (x?.type !== 'gif') continue;   // ads and anything else
    const md = PATH_RE.exec(String(x?.file?.md?.webp?.url ?? ''));
    const sm = PATH_RE.exec(String(x?.file?.sm?.webp?.url ?? x?.file?.md?.webp?.url ?? ''));
    if (!md || !sm) continue;
    const w = Number(x.file.md.webp.width) || 0, h = Number(x.file.md.webp.height) || 0;
    if (!w || !h) continue;
    items.push({ p: md[1], s: sm[1], w, h, t: String(x.title ?? '').slice(0, 80) });
  }
  if (items.length) {
    try {
      await fetch(SB_URL + '/rest/v1/rpc/gry_gif_seen', {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_items: items.map((i) => ({ p: i.p, t: i.t })) }),
      });
    } catch (e) {
      console.error('gif_seen failed', e instanceof Error ? e.message : 'error');
    }
  }
  const body = JSON.stringify({ items, more: !!j.data.has_next && page < 5, page });
  cache.set(ck, { at: now, body });
  if (cache.size > 400) cache.delete(cache.keys().next().value!);
  return json(req, 200, body);
});
