// Once a day (.github/workflows/community-games.yml): is every game on PEPSTATION still online, and is it still the game
// the host said yes to? A creator can change what is on his server at any time, so a changed game gets a second look.
// A red run means GitHub mails the owner. It switches nothing off: that is one click on the Host desk.
// The marks of the last run are kept in the file named in GAMES_SEEN (the workflow caches it).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const SB = 'https://azbwciqfbsdpwubznncg.supabase.co', KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';

// what makes a page "the same game": the files it loads, without the one-time codes that hosts add to every visit
export function mark(html) {
  const refs = [...String(html).matchAll(/(?:src|href|data)=["']([^"'#]+)["']/gi)].map(m => m[1].replace(/&amp;/g, '&').replace(/[?].*$/, '')).filter(x => !/^(data|mailto|javascript):/i.test(x));
  const inline = [...String(html).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/[A-Za-z0-9_-]{20,}/g, '').replace(/\d+/g, '').replace(/\s+/g, ' ').trim());
  return createHash('sha256').update(JSON.stringify([[...new Set(refs)].sort(), inline])).digest('hex').slice(0, 16);
}
// 403 and 429 mean "no robots, please", not "gone"
export const verdict = (status, now, before) => status !== 200 && status !== 403 && status !== 429 ? 'DOWN' : status === 200 && before && before !== now ? 'CHANGED' : 'ok';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = await fetch(SB + '/rest/v1/rpc/gry_ca_list', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
  if (res.status === 404) { console.log('Not installed yet (update_community_arcade.sql). Nothing to check.'); process.exit(0); }
  if (!res.ok) throw new Error('The list did not answer: ' + res.status);
  const { items = [] } = await res.json(), file = process.env.GAMES_SEEN || '', seen = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, next = {}, bad = [];
  const ask = async url => { try { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'PepecoinHub game check' } }); return [r.status, (await r.text()).slice(0, 2e6)]; } catch (e) { return [e.name, '']; } };
  for (const g of items) {
    let [s, html] = await ask(g.url);
    if (s !== 200) { await new Promise(r => setTimeout(r, 30000)); [s, html] = await ask(g.url); }   // one more try, half a minute later
    const now = s === 200 ? mark(html) : seen[g.id], v = verdict(s, now, seen[g.id]); next[g.id] = now;
    console.log(v.padEnd(9) + String(s).padEnd(14) + g.title.replace(/[^\p{L}\p{N} .,!?'-]/gu, '') + ' (no. ' + g.id + ')');
    if (v !== 'ok') bad.push(g.id);
  }
  if (file) writeFileSync(file, JSON.stringify(next));
  console.log(items.length + ' games checked. Look at: ' + (bad.join(', ') || 'none'));
  if (bad.length) process.exit(1);
}
