// The PEPSTATION robot (.github/workflows/pepstation-robot.yml). Nobody uploads pictures and the owner does not take them:
// for every approved game it opens the game like a player would, takes a few pictures, keeps the liveliest one and measures
// the shape of the game, so the window can fit it. Once a day it also asks if every game is still online and still the same.
// It opens strangers' pages, so it runs in a job without any rights. What it finds goes to a folder; another job checks the
// files again (scripts/pepstation_shelve.py) and commits them.   node scripts/pepstation_robot.mjs <out> [--all]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const SB = 'https://azbwciqfbsdpwubznncg.supabase.co', KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX', VIEW = { width: 1280, height: 720 };
const wait = ms => new Promise(r => setTimeout(r, ms));

// what makes a page "the same game": the files it loads and its own scripts, without the one-time codes hosts add to every visit
export function mark(html) {
  const refs = [...String(html).matchAll(/(?:src|href|data)=["']([^"'#]+)["']/gi)].map(m => m[1].replace(/&amp;/g, '&').replace(/[?].*$/, '')).filter(x => !/^(data|mailto|javascript):/i.test(x));
  const inline = [...String(html).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/[A-Za-z0-9_-]{20,}/g, '').replace(/\d+/g, '').replace(/\s+/g, ' ').trim());
  return createHash('sha256').update(JSON.stringify([[...new Set(refs)].sort(), inline])).digest('hex').slice(0, 16);
}
// 403 and 429 mean "no robots, please", not "gone"
export const verdict = (status, now, before) => status !== 200 && status !== 403 && status !== 429 ? 'DOWN' : status === 200 && before && now && before !== now ? 'CHANGED' : 'ok';

// The game on the page: the biggest canvas or frame. One that fills everything has no shape of its own (r is null: it fits any window).
export async function gameBox(page) {
  const biggest = () => { let best = null; for (const e of document.querySelectorAll('canvas, iframe, embed, object, video')) { const b = e.getBoundingClientRect(), a = b.width * b.height; if (a > innerWidth * innerHeight * .12 && (!best || a > best.a)) best = { a, x: b.left, y: b.top, w: b.width, h: b.height, frame: e.tagName === 'IFRAME' }; } return best && { ...best, W: innerWidth, H: innerHeight }; };
  let box = { x: 0, y: 0, w: VIEW.width, h: VIEW.height }, r = null, frame = page.mainFrame();
  for (let depth = 0; depth < 3 && frame; depth++) {
    const b = await frame.evaluate(biggest).catch(() => null); if (!b) break;
    if (b.w < b.W * .97 || b.h < b.H * .97) { box = { x: box.x + b.x, y: box.y + b.y, w: b.w, h: b.h }; r = b.w / b.h; break; }
    frame = b.frame ? frame.childFrames()[0] : null;
  }
  const x = Math.max(0, box.x), y = Math.max(0, box.y);
  return { r: r && r > .4 && r < 3 ? Math.round(r * 1000) / 1000 : null, clip: { x, y, width: Math.min(VIEW.width, box.x + box.w) - x, height: Math.min(VIEW.height, box.y + box.h) - y } };
}
// "Close", "Skip"... but never "Accept" or "OK": the robot agrees to nothing
export const SHUT = /^\s*(?:close|skip|skip (?:intro|tutorial)|no thanks|not now|later|maybe later|turn off tutorial|[x×✕✖])\s*$/i;
export async function tidy(page) {
  let n = 0;
  for (let i = 0; i < 3; i++) {
    let hit = false;
    for (const f of page.frames()) for (const b of await f.getByRole('button', { name: SHUT }).all().catch(() => [])) if (!hit && await b.isVisible().catch(() => false)) hit = await b.click({ timeout: 2000 }).then(() => true, () => false);
    if (!hit) break; n++; await wait(500);
  }
  return n;
}
// Like a curious player: look, click, press a few keys, look again. The picture with the most going on is the biggest file.
export async function shoot(browser, url, pace = 1) {
  const ctx = await browser.newContext({ viewport: VIEW, acceptDownloads: false, serviceWorkers: 'block' });
  try {
    const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {})); ctx.on('page', p => { if (p !== page) p.close().catch(() => {}); });
    await page.goto(url, { waitUntil: 'load', timeout: 45000 }).catch(() => {}); await wait(5000 * pace);
    const shots = [], take = async () => { const g = await gameBox(page); if (g.clip.width < 80 || g.clip.height < 80) return; shots.push({ r: g.r, buf: await page.screenshot({ type: 'jpeg', quality: 80, clip: g.clip, timeout: 20000 }) }); };
    await take();
    for (const act of [() => page.mouse.click(VIEW.width / 2, VIEW.height / 2), () => page.keyboard.press('Enter'), () => page.keyboard.press('Space'), async () => { await page.keyboard.down('ArrowRight'); await wait(600 * pace); await page.keyboard.up('ArrowRight'); }]) { await act().catch(() => {}); await wait(3000 * pace); await take().catch(() => {}); }
    // a welcome window over the game (Frogsmith, 1 Jan 2027): close it like a player would, and take the picture from after that
    if (await tidy(page)) { const old = shots.splice(0); await wait(2500 * pace); await take().catch(() => {}); if (!shots.length) shots.push(...old); }
    const best = shots.sort((a, b) => b.buf.length - a.buf.length)[0]; return best && best.buf.length > 8000 ? best : null;   // smaller is an empty page
  } finally { await ctx.close().catch(() => {}); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2], all = process.argv.includes('--all'); mkdirSync(out, { recursive: true });
  const known = existsSync('docs/data/pepstation.json') ? JSON.parse(readFileSync('docs/data/pepstation.json', 'utf8')) : {}, found = {}, tell = [];
  const res = await fetch(SB + '/rest/v1/rpc/gry_ca_list', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
  if (res.status === 404) { console.log('Not installed yet (update_community_arcade.sql). Nothing to do.'); process.exit(0); }
  if (!res.ok) throw new Error('The list did not answer: ' + res.status);
  const { items = [] } = await res.json(), name = g => g.title.replace(/[^\p{L}\p{N} .,!?'-]/gu, '') + ' (no. ' + g.id + ')';
  const ask = async url => { try { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'PepecoinHub game check' } }); return [r.status, (await r.text()).slice(0, 2e6)]; } catch (e) { return [e.name, '']; } };
  let browser = null;
  for (const g of items) {
    const old = known[g.id]; if (old && !all) continue;
    let [s, html] = await ask(g.url); if (s !== 200) { await wait(30000); [s, html] = await ask(g.url); }   // one more try, half a minute later
    const now = s === 200 ? mark(html) : old && old.mark, v = verdict(s, now, old && old.mark); console.log(v.padEnd(9) + String(s).padEnd(14) + name(g)); if (v !== 'ok') tell.push(v + ': ' + name(g));
    if (v === 'DOWN' || (old && v === 'ok' && old.pic)) continue;
    let p = null; try { if (!browser) browser = await (await import('playwright')).chromium.launch(); p = await shoot(browser, g.url); } catch (e) { console.log('  no picture: ' + String(e.message).split('\n')[0]); }
    // no picture is fine: the shelf draws a cover with the name. Two more tries on the next days, then it stays that way.
    found[g.id] = { r: p ? p.r : null, mark: now || '', tries: p ? 0 : (old && old.tries || 0) + 1 }; if (p) writeFileSync(out + '/' + g.id + '.jpg', p.buf);
  }
  if (browser) await browser.close();
  writeFileSync(out + '/found.json', JSON.stringify({ found, live: items.map(g => g.id) })); writeFileSync(out + '/tell.txt', tell.join('\n'));
  console.log(items.length + ' games, ' + Object.keys(found).length + ' new or changed. ' + (tell.join(' | ') || 'All good.'));
}
