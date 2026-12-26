// Is every live game of the Community Arcade still online? Reads the public list, asks each game's server for its page
// and fails when one does not answer, so GitHub mails the owner. It changes nothing: the owner or a moderator then
// presses "Switch off" on the Host desk. Run by .github/workflows/community-games.yml, or by hand.
const SB = 'https://azbwciqfbsdpwubznncg.supabase.co', KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
const res = await fetch(SB + '/rest/v1/rpc/gry_ca_list', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
if (res.status === 404) { console.log('The arcade is not installed yet (update_community_arcade.sql). Nothing to check.'); process.exit(0); }
if (!res.ok) throw new Error('The list did not answer: ' + res.status);
const { items = [] } = await res.json(), down = [];
const ask = async url => { try { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'PepecoinHub arcade check' } }); return r.status; } catch (e) { return e.name; } };
for (const g of items) {
  let s = await ask(g.url);
  if (s !== 200) { await new Promise(r => setTimeout(r, 30000)); s = await ask(g.url); }   // one more try, half a minute later
  // 403 and 429 mean "no robots, please", not "gone"
  const ok = s === 200 || s === 403 || s === 429;
  console.log((ok ? 'ok    ' : 'DOWN  ') + String(s).padEnd(14) + g.title.replace(/[^\p{L}\p{N} .,!?'-]/gu, '') + ' (no. ' + g.id + ')');
  if (!ok) down.push(g.id);
}
console.log(items.length + ' games checked, ' + down.length + ' down');
if (down.length) process.exit(1);
