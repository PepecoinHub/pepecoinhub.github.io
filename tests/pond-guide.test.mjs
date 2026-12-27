// The Pond Guide and the Wallpapers folder (owner, 22 Dec 2026): every link in the book leads somewhere, every picture is
// there, no app is forgotten, and what a fren picked as a wallpaper is still up when they come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { partFiles } from './pondos-source.mjs';
const dir = new URL('../docs/meme/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const meme = read('meme.js'), guide = read('part-guide.js');
const ico = runInNewContext('var HOF_ICON="img/ico/leaders.webp";(' + /function ico\(n\) \{.*\}/.exec(meme)[0] + ')');
const file = src => src.startsWith('/') ? new URL('..' + src, dir) : new URL(src, dir);

function entries(now, CA_ON = false) {
  class D extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const window = { PondParts: {} };
  runInNewContext(guide.replace('return { guideApp: guideApp,', 'return { E: E, TOPICS: TOPICS, BY: BY, guideApp: guideApp,'), { window, document: { querySelector: () => null, documentElement: { classList: { contains: () => false } } }, Date: D });
  return window.PondParts.guide({ ico, CA_ON, X_ON: true });   // X_ON: the Twitter icon and its button come and go together
}
const E_ALL = () => entries(Date.UTC(2026, 11, 24)).E.concat(entries(Date.UTC(2027, 0, 5), true).E.filter(e => e.id === 'frenarcade'));   // the Community Arcade never opens by itself
const DEC = Date.UTC(2026, 11, 22), MAR = Date.UTC(2027, 2, 1);

test('every link, button, picture and topic in the guide exists', () => {
  const list = name => new Set([...new RegExp('  var ' + name + ' = \\{([\\s\\S]*?)\\n?    \'#home\'').exec(meme)[1].matchAll(/(?:^|[\s,{])'?([#\w]+)'?: function/g)].map(m => m[1]));
  const openers = list('OPENERS').add('#home');
  const desk = new Set([...meme.matchAll(/'(#[a-z]+)': (?:function|\w+)/g)].map(m => m[1]).concat([...meme.matchAll(/ACT\['(#[a-z]+)'\] = /g)].map(m => m[1])));
  for (const now of [DEC, MAR]) {
    const { E, BY, TOPICS } = entries(now), ids = E.map(e => e.id);
    assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
    for (const e of E) {
      assert.ok(e.s.length <= 110, e.id + ': the one-line text is too long');
      assert.ok(e.to ? BY[e.to] : TOPICS.some(t => t[0] === e.c) && e.t?.length, e.id + ' has a topic and a text');
      assert.ok(existsSync(file(e.pic || ico(e.i))), e.id + ': no picture ' + (e.pic || ico(e.i)));
      for (const [, id] of (e.t || []).join(' ').matchAll(/\{([a-z0-9]+)\|/g)) assert.ok(guide.includes("id: '" + id + "'"), e.id + ' links to ' + id);
      for (const [, k] of (e.t || []).join(' ').matchAll(/\{(#[a-z]+|[a-z0-9]+!)\|/g)) assert.ok(openers.has(k.replace('!', '')) || desk.has(k), e.id + ': nothing opens ' + k);
      for (const id of e.see || []) assert.ok(guide.includes("id: '" + id + "'"), e.id + ' see also ' + id);
      for (const [, k] of e.go || []) {
        if (k.startsWith('url:')) continue;
        if (k.startsWith('page:')) { const p = k.slice(5).replace(/#.*/, ''); assert.ok(existsSync(p[0] === '@' ? new URL('../' + p.slice(1), dir) : new URL(p + '.html', dir)), e.id + ': no page ' + p); continue; }
        assert.ok(openers.has(k) || desk.has(k), e.id + ': nothing opens ' + k);
      }
    }
  }
});

test('every icon on the desktop has its own entry', () => {
  const E = E_ALL(), opened = new Set(E.flatMap(e => (e.go || []).map(g => g[1])).concat('./', '#logon', '#mail'));
  const icons = [.../var DESKTOP = \[([\s\S]*?)\n    \];/.exec(meme)[1].matchAll(/\['([#.][^']*)', ['"]/g)].map(m => m[1]);
  assert.ok(icons.length > 20);
  for (const h of icons) assert.ok(opened.has(h) || h === '#guide' || h === '#wp' && opened.has('guesser'), 'no guide entry opens ' + h);
});

// Every window PondOS can open has a page in the guide. A new window without one fails here, so the book stays complete.
const PAGE_OF = { frenarcade: 'frenarcade', 'ca-tip': 'frenarcade', 'ca-report': 'frenarcade', about: 'about', addr: 'addr', ads: 'ads', 'ads-arch': 'ads', avatar: 'avatar', bin: 'bin', bulletin: 'bulletin', curling: 'curling', dg: 'pepaint', droprules: 'drop', find: 'find', fud: 'fud', goldhook: 'goldhook', golf: 'golf',
  haze: 'haze', hazehowto: 'hazelink', hazereadme: 'haze', hs: 'leaders', lan: 'lan', laptop: 'laptop', logon: 'logon', mail: 'gazette', miner: 'miner', nerds: 'nerds', news: 'news', notify: 'notify', pepegochi: 'gochi', pepesweeper: 'sweeper', pepstation: 'pepboy',
  pkgadget: 'challenge', pondking: 'king', pondwars: 'frogageddon', snake: 'snake', spotted: 'spotted', tips: 'tipsbulb', tv: 'tv', walls: 'walls', welcome: 'startmenu', wp: 'guesser', 'wp-folder': 'guesser', 'wp-hof': 'hof', 'wp-readme': 'guesser', yeet: 'yeet' };
const NOT_IN_BOOK = ['guide', 'lilies', 'newsroom', 'wp-host', 'notes', 'nerdreadme'];   // itself, a retired game, the owner's tools, and two that would spoil a secret
test('no window, no Find result and no Settings row is missing from the guide', () => {
  const ids = new Set(E_ALL().map(e => e.id)), src = partFiles.map(read).join('') + meme;
  for (const [, id] of src.matchAll(/openApp\('([a-z-]+)', /g)) assert.ok(NOT_IN_BOOK.includes(id) || ids.has(PAGE_OF[id]), 'the window ' + id + ' has no page in the guide');
  const known = new Set(E_ALL().map(e => (e.find || e.n).toLowerCase())), find = meme.slice(meme.indexOf('function findIndex()'), meme.indexOf('return L;'));
  const names = [...find.matchAll(/^ {6}\[(?:"([^"]+)"|'([^']+)'), '/gm)].map(m => m[1] || m[2]).concat('Pepe Gold Hook', [...meme.slice(meme.indexOf('var NAV = ['), meme.indexOf('var APP = {')).matchAll(/^ {6}\['[^']+', '([^']+)'/gm)].map(m => m[1]));
  assert.ok(names.length > 50); for (const n of names) assert.ok(n === 'Pond Guide' || known.has(n.toLowerCase()), 'Find knows "' + n + '", the guide does not');
  for (const id of ['howto', 'startmenu', 'corner', 'walls', 'notify', 'hazelink', 'install', 'dark', 'frencard', 'challenge', 'bug', 'drop', 'pepmas', 'pepboy', 'calendar', 'pondvote']) assert.ok(ids.has(id), id);
});

test('seasonal pages come and go by themselves, and secrets are not spoiled', () => {
  const ids = now => entries(now).E.map(e => e.id);
  // the Community Arcade never opens by itself (PEPSTATION takes its place); its contest only until the results
  assert.ok(!ids(DEC).includes('frenarcade') && !ids(Date.UTC(2027, 0, 1)).includes('frenarcade'));
  assert.match(JSON.stringify(entries(Date.UTC(2027, 0, 5), true).BY.frenarcade), /27 to 29 January/); assert.doesNotMatch(JSON.stringify(entries(MAR, true).BY.frenarcade), /January/);
  assert.ok(ids(DEC).includes('pepmas') && !ids(MAR).includes('pepmas'));
  // PEP Boy: a present first, a console for everybody from Pepmas Eve; its New Year games only from 27 December
  const boy = now => entries(now).BY.pepboy, EVE = Date.UTC(2026, 11, 24, 12), LATE = Date.UTC(2026, 11, 28, 12);
  assert.equal(boy(DEC).go[0][1], 'gochi'); assert.equal(boy(EVE).go[0][1], 'pepboy'); assert.doesNotMatch(JSON.stringify([boy(DEC), boy(EVE)]), /New Year/); assert.match(JSON.stringify(boy(LATE)), /Brick Party/); assert.match(JSON.stringify(boy(MAR)), /Brick Party/);
  // the airdrop, Pepmas and Frog Year's Eve: explained while they are on, gone afterwards; the calendar is always there
  assert.ok(ids(DEC).includes('drop') && !ids(DEC).includes('nye')); assert.match(entries(EVE).BY.drop.s, /250,000/); assert.doesNotMatch(entries(DEC).BY.drop.s, /Today/);
  assert.ok(ids(LATE).includes('nye') && ids(LATE).includes('drop')); assert.ok(!ids(MAR).includes('drop') && !ids(MAR).includes('nye')); assert.ok(ids(MAR).includes('calendar'));
  assert.doesNotMatch(entries(MAR).E.map(e => JSON.stringify(e)).join(''), /until 31 December/);
  const s = entries(DEC).BY.secrets, all = s.s + s.t.join(' ');
  assert.match(all, /at least 10/); assert.match(all, /PepeGochi/);
  assert.doesNotMatch(guide, /format c|magic word|notes\.txt|Golden Foot knows|type +wen|midnight fren|suitcase after/i);
});

test('new frens learn that PondOS can be installed, on a phone and on a computer', () => {
  const { BY } = entries(DEC), t = BY.install.t.join(' ');
  for (const w of ['Android', 'iPhone', 'Computer', 'Chrome']) assert.ok(t.includes(w), w);
  assert.match(BY.new.t.join(' '), /\{install\|/); assert.match(BY.new.t.join(' '), /I read every one/); assert.doesNotMatch(guide, /nothing to install/i);
});

function boot({ saved = {}, now = Date.UTC(2026, 11, 22, 12) } = {}) {
  const store = { ...saved }, cls = new Set(), css = {}, meta = {};
  class D extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const window = {}, box = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const documentElement = { classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, on) => { on ? cls.add(c) : cls.delete(c); }, contains: c => cls.has(c) }, style: { setProperty: (k, v) => { css[k] = v; } } };
  runInNewContext(read('boot.js'), { window, URL, Date: D, setTimeout() {}, location: { search: '' }, localStorage: box, sessionStorage: { getItem: () => null, setItem() {} },
    document: { documentElement, baseURI: 'https://pepecoinhub.com/meme/', head: { appendChild() {} }, createElement: () => ({}), querySelector: () => meta } });
  return { W: window.POND_WALLS, cls, css, meta };
}

test('a picked wallpaper is up before the page is drawn, on every visit and in every season', () => {
  const dates = [Date.UTC(2026, 11, 22, 12), Date.UTC(2026, 11, 28, 12), MAR];
  for (const now of dates) for (const id of ['aurora']) {
    const b = boot({ saved: { 'pondos-sky': id }, now });
    assert.equal(b.W.mode(), id); assert.ok(b.cls.has('sky-pic')); assert.match(b.css['--pic'], new RegExp('^url\\("https://pepecoinhub.com/meme/img/.*' + id));
  }
  // Summer Pepe and Night Pepe: the old pictures without hats in a season, the living layers the rest of the year
  for (const [id, pic] of [['day', 'wall-day'], ['night', 'wall-night']]) { for (const now of dates.slice(0, 2)) assert.match(boot({ saved: { 'pondos-sky': id }, now }).css['--pic'], new RegExp('/' + pic + '\\.webp')); const b = boot({ saved: { 'pondos-sky': id }, now: MAR }); assert.ok(!b.cls.has('sky-pic') && b.cls.has('sky-' + id)); }
  // nothing picked: the season decides
  assert.deepEqual(dates.map(now => boot({ now }).W.mode()), ['aurora', 'fireworks', 'auto']);
  assert.ok(!boot({ now: MAR }).cls.has('sky-pic'));
  // the living sky picked in Pepmas stays the living sky; a wallpaper that is gone falls back
  assert.equal(boot({ saved: { 'pondos-sky': 'auto' } }).W.mode(), 'auto');
  assert.equal(boot({ saved: { 'pondos-sky': 'no-such-thing' }, now: MAR }).W.mode(), 'auto');
  // no pictures from outside: nothing in this browser's storage can put one up, and there is no way to add one
  const b = boot({ saved: { 'pondos-sky': 'own', 'pondos-wall-own': 'data:image/webp;base64,AAAA' }, now: MAR }); assert.equal(b.W.mode(), 'auto'); assert.ok(!b.cls.has('sky-pic'));
  assert.doesNotMatch(read('part-walls.js') + read('boot.js'), /type="file"|FileReader|createObjectURL|toDataURL|data:image/);
});

test('the fireworks wait for their day, and every wallpaper has its picture and its thumbnail', () => {
  for (const id of ['fireworks', 'rocket', 'cozy']) { assert.ok(!boot().W.of(id)); assert.ok(boot({ now: Date.UTC(2026, 11, 28, 12) }).W.of(id)); }
  // Winter Pepe comes in January, not with the New Year look (owner, 23 Dec 2026)
  assert.ok(!boot({ now: Date.UTC(2026, 11, 28, 12) }).W.of('winter')); assert.ok(boot({ now: Date.UTC(2027, 0, 2, 12) }).W.of('winter'));
  const L = boot({ now: MAR }).W.list; assert.equal(L.map(w => w[0]).join(), 'aurora,fireworks,rocket,cozy,winter', 'only the owner\'s pictures');
  for (const w of L) for (const f of [w[3], w[9] || w[3], 'img/wall/t-' + w[0] + '.webp']) assert.ok(existsSync(new URL(f, dir)), f);
  for (const t of ['day', 'night']) assert.ok(existsSync(new URL('img/wall/t-' + t + '.webp', dir)));
});
