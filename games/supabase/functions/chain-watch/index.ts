// chain-watch: which PEP Drop addresses spent their PEP, and with whom (owner, 2026-12-19).
// Host only. The host panel calls it (button "Check the chain", and by itself when the last check is over 20 hours old).
// It asks gry_chain_targets (with the host's own login) for the addresses paid in the last 30 days, asks the Blockbook
// explorer which of them sent PEP since the last check, reads those spending transactions and reports them with
// gry_chain_report. The database links the players (update_drop_sybil.sql). One call works for up to ~100 seconds;
// whatever is left is checked on the next call.
//
// Settings (Supabase > Edge Functions): "Verify JWT" ON. No secrets: it uses the caller's login and the public key.
// SUPABASE_URL and SUPABASE_ANON_KEY are provided by Supabase automatically.

const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const BOOK = 'https://api.pepecoinservice.org/api/v2';
const ORIGINS = ['https://pepecoinhub.com', 'https://www.pepecoinhub.com', 'https://pepecoinhub.github.io'];
const BUDGET_MS = 100_000;
const ADDR = /^P[1-9A-HJ-NP-Za-km-z]{33}$/;
const TXID = /^[0-9a-f]{64}$/;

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

async function getJson(url: string, ms = 15_000): Promise<any> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { accept: 'application/json' } });
      if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 1500)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch { /* try once more */ }
  }
  return null;
}

// a few at a time, so the explorer is not flooded
async function pool<T>(items: T[], n: number, work: (x: T) => Promise<void>, until: number) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length && Date.now() < until) await work(items[i++]);
  }));
}

const addrs = (list: any[] | undefined) =>
  [...new Set((list ?? []).flatMap((x) => (Array.isArray(x?.addresses) ? x.addresses : [])).filter((a: unknown) => typeof a === 'string' && ADDR.test(a as string)))] as string[];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, message: 'POST only.' });
  const auth = req.headers.get('authorization') ?? '';
  if (!/^Bearer\s+\S+/i.test(auth)) return json(req, 401, { ok: false, message: 'Sign in first.' });
  const rpc = async (name: string, body: unknown) => {
    const r = await fetch(SB_URL + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: SB_ANON, Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const out = await r.json().catch(() => null);
    if (!r.ok) throw new Error(out?.message ?? 'HTTP ' + r.status);
    return out;
  };

  const until = Date.now() + BUDGET_MS;
  let t: any;
  try { t = await rpc('gry_chain_targets', {}); } catch (e) { return json(req, 403, { ok: false, message: String((e as Error).message) }); }

  const payouts = new Set<string>(t.payouts ?? []);
  const known = new Set<string>(t.known ?? []);
  const list: { a: string; sent: string }[] = (t.addresses ?? []).filter((x: any) => ADDR.test(x?.a ?? ''));
  const mine = new Set(list.map((x) => x.a));
  const checked: { a: string; sent: string }[] = [];
  const toRead = new Map<string, string>();   // txid -> the address that may have spent in it
  let explorerDown = 0;

  // 1. who sent anything since the last check (totalSent moved)
  await pool(list, 6, async (x) => {
    const b = await getJson(`${BOOK}/address/${x.a}?details=basic`);
    if (!b) { explorerDown++; return; }
    const sent = String(b.totalSent ?? '0');
    if (sent === x.sent) { checked.push({ a: x.a, sent }); return; }
    if (sent === '0') { checked.push({ a: x.a, sent }); return; }
    // the newest transactions of this address; the payouts themselves only add PEP, so they are skipped
    const p = await getJson(`${BOOK}/address/${x.a}?details=txids&pageSize=25`);
    if (!p) { explorerDown++; return; }
    for (const id of (p.txids ?? []) as string[]) if (TXID.test(id) && !payouts.has(id) && !known.has(id)) toRead.set(id, x.a);
    checked.push({ a: x.a, sent });   // marked only when its transactions are queued
  }, until);

  // 2. read those transactions: keep the ones where a drop address pays (it is an input)
  const spends: { txid: string; ins: string[]; outs: string[] }[] = [];
  const readList = [...toRead.keys()];
  const readDone = new Set<string>();
  await pool(readList, 4, async (id) => {
    const tx = await getJson(`${BOOK}/tx/${id}`);
    if (!tx) { explorerDown++; return; }
    readDone.add(id);
    const ins = addrs(tx.vin), outs = addrs(tx.vout);
    if (ins.some((a) => mine.has(a)) && ins.length <= 500 && outs.length <= 500) spends.push({ txid: id, ins, outs });
  }, until);

  // an address whose transactions were not all read is not marked, so the next call reads them again
  const unread = new Set([...toRead].filter(([id]) => !readDone.has(id)).map(([, a]) => a));
  const done = checked.filter((c) => !unread.has(c.a));
  const finished = done.length === list.length;
  let res: any = { spends: 0, links: null };
  try {
    for (let i = 0; i < Math.max(1, Math.ceil(spends.length / 1500)); i++) {
      res = await rpc('gry_chain_report', {
        p: { checked: i === 0 ? done : [], spends: spends.slice(i * 1500, (i + 1) * 1500), done: finished },
      });
    }
  } catch (e) {
    return json(req, 500, { ok: false, message: 'Could not save: ' + String((e as Error).message) });
  }
  return json(req, 200, {
    ok: true, addresses: list.length, checked: done.length, spends: spends.length, links: res?.links ?? null,
    more: !finished, explorer_errors: explorerDown,
  });
});
