// The PepeGochi room dresses up for Frog Year's Eve (owner, 27 Dec 2026) and takes it all down again by itself.
// Only a picture: nothing here is clickable, saved, awarded or sent anywhere. Everything is drawn in room pixels
// (640x400), so its pixels are as big as the room's own.
import { ROOM_W, ROOM_H, FROG_PX } from './pepegochi-room.mjs?v=20261205notes';
import { SAY, OUT } from '../../meme/pepegochi-party.mjs?v=20261227party';

// The same days as PondOS (docs/meme/boot.js): Pepmas 1-26 Dec, Frog Year's Eve 27 Dec - 1 Jan, by the visitor's own
// calendar. ?season=pepmas|nye|none on PondOS previews another one in that tab, this room included.
export function roomSeason(now = new Date()) {
  let test = '';
  try { test = sessionStorage.getItem('pondos-season') || ''; } catch { /* no storage */ }
  if (test) return test === 'none' ? '' : test;
  const mo = now.getMonth(), dd = now.getDate();
  if (mo === 11) return dd <= 26 ? 'pepmas' : 'nye';
  return mo === 0 && dd === 1 ? 'nye' : '';
}

const INK = '#171226', GOLD = ['#8a5410', '#e0952a', '#ffcf4d', '#fff3b8'];
const VIOLET = ['#3a1a75', '#6a35c9', '#9a6bf0', '#dcc8ff'], GREEN = ['#1f5a33', '#48a043', '#86d35c', '#dcffb4'], PINK = ['#8a1f56', '#e0508f', '#ff8fbf', '#ffe0ee'];
const TONES = [VIOLET, GOLD, GREEN, PINK];

function sheet(doc, cls, w, h) {
  const c = doc.createElement('canvas');
  c.width = w; c.height = h; c.className = cls; c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  return { c, g, r: (x, y, w2, h2, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), w2, h2); } };
}
const place = (c, x, y) => Object.assign(c.style, { left: x / ROOM_W * 100 + '%', top: y / ROOM_H * 100 + '%', width: c.width / ROOM_W * 100 + '%', height: c.height / ROOM_H * 100 + '%' });

// ---------- on the wall and the floor ----------
const DIGIT = {
  0: ['.######.', '########', '###..###', '##....##', '##....##', '##....##', '##....##', '###..###', '########', '.######.'],
  2: ['.######.', '########', '##...###', '.....###', '....###.', '..####..', '.####...', '####....', '########', '########'],
  8: ['.######.', '########', '##....##', '##....##', '.######.', '.######.', '##....##', '##....##', '########', '.######.'],
  7: ['########', '########', '##...###', '....###.', '....###.', '...###..', '...###..', '..###...', '..###...', '..###...'],
};
// a gold foil number: every cell of the letter is 3x3 room pixels, rounded, lit from the top left
function foil(r, n, x, y) {
  const at = (i, j) => DIGIT[n][Math.floor(j / 3)]?.[Math.floor(i / 3)] === '#';
  const on = (i, j) => at(i, j) && [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([a, b]) => !at(i + a, j + b)).length < 2;
  for (let j = -1; j <= 30; j++) for (let i = -1; i <= 24; i++) if (on(i - 3, j - 3)) r(x + i, y + j, 1, 1, '#0d1f2055');
  for (let j = -1; j <= 30; j++) for (let i = -1; i <= 24; i++) {
    if (on(i, j)) {
      const up = !on(i, j - 2) || !on(i - 2, j), low = !on(i, j + 2) || !on(i + 2, j), glint = on(i - 3, j - 3) && !on(i - 4, j - 4);
      r(x + i, y + j, 1, 1, low ? GOLD[1] : glint ? GOLD[3] : up ? GOLD[2] : (i + j * 2) % 17 === 0 ? GOLD[3] : '#f4b83a');
    } else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) r(x + i, y + j, 1, 1, INK);
  }
}
function string(r, x0, y0, x1, y1, sway) {
  const n = Math.abs(y1 - y0);
  for (let i = 0; i <= n; i++) r(x0 + (x1 - x0) * i / n + Math.sin(i / n * Math.PI * 1.6) * sway, y0 + i, 1, 1, i % 5 ? '#d9cfe8' : '#a99cc4');
}
function balloon(r, x, y, rx, ry, k) {
  for (const [dx, dy, pass] of [[3, 4, 0], [0, 0, 1], [0, 0, 2]]) for (let j = -ry - 1; j <= ry + 1; j++) for (let i = -rx - 1; i <= rx + 1; i++) {
    const grow = pass === 1 ? 1 : 0, d = (i / (rx + grow)) ** 2 + (j / (ry + grow)) ** 2;
    if (d > 1) continue;
    const lit = (i + rx * .35) ** 2 / (rx * rx) + (j + ry * .35) ** 2 / (ry * ry);
    r(x + i + dx, y + j + dy, 1, 1, pass === 0 ? '#0d1f2055' : pass === 1 ? INK : lit < .035 ? k[3] : lit < .28 ? k[2] : lit < .95 ? k[1] : k[0]);
  }
  r(x - 2, y + ry + 1, 5, 1, INK); r(x - 1, y + ry + 1, 3, 2, k[1]); r(x - 2, y + ry + 3, 5, 1, k[0]);
}
// paper flags on a string, hanging from (x0,y0) to (x1,y1)
function flags(r, x0, x1, y0, sag, first, y1 = y0) {
  const y = x => y0 + (y1 - y0) * (x - x0) / (x1 - x0) + sag * (1 - ((2 * (x - x0) / (x1 - x0)) - 1) ** 2);
  const each = 17, n = Math.floor((x1 - x0 - 6) / each), pad = (x1 - x0 - n * each) / 2;
  for (let q = 0; q < n; q++) {
    const k = TONES[(q + first) % 4], fx = Math.round(x0 + pad + q * each + 2);
    for (const [d, sh] of [[2, 1], [0, 0]]) for (let j = 0; j < 13; j++) {
      const w = 13 - j, l = fx + Math.floor(j / 2);
      const top = Math.round(y(fx + 6)) + 1 + j;
      if (sh) { r(l + d, top + d, w, 1, '#0d1f2055'); continue; }
      r(l, top, w, 1, INK); if (w > 2) { r(l + 1, top, w - 2, 1, j < 2 ? k[2] : k[1]); r(l + w - 2 - (w > 6 ? 1 : 0), top, w > 6 ? 2 : 1, 1, k[0]); }
      if (j === 4 && w > 6) r(fx + 5, top, 3, 2, k[3]);
    }
  }
  for (let x = x0; x <= x1; x++) { r(x, y(x), 1, 1, '#e9dcb0'); r(x, y(x) + 1, 1, 1, '#5b4a2a'); }
}
function confetti(r, n) {
  // the same pieces every time: a room that is drawn again must not shuffle its floor
  let s = 27122026; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const y = 338 + rnd() * 56, x = 6 + rnd() * 626, k = TONES[Math.floor(rnd() * 4)], turn = rnd() < .5;
    r(x + 1, y + 1, turn ? 3 : 2, turn ? 1 : 2, '#1a0d0880'); r(x, y, turn ? 3 : 2, turn ? 1 : 2, k[rnd() < .5 ? 1 : 2]);
  }
  for (const [x, y, k] of [[150, 352, PINK], [462, 372, GREEN], [262, 382, VIOLET], [28, 352, GOLD]])   // paper streamers
    for (let i = 0; i < 20; i++) { r(x + i, y + Math.round(Math.sin(i / 2) * 2) + 1, 1, 1, '#1a0d0880'); r(x + i, y + Math.round(Math.sin(i / 2) * 2), 1, 1, k[i % 6 < 3 ? 2 : 1]); }
}
// a wooden box of rockets, waiting for midnight
function rockets(doc, spent) {
  const { c, r } = sheet(doc, 'pgr-nye pgr-nye-rockets', 46, 62);
  r(4, 58, 40, 3, '#1a0d0866'); r(8, 61, 30, 1, '#1a0d0844');
  const rocket = (x, top, k, lean) => {
    for (let j = 0; j < 50 - top; j++) {
      const X = x + Math.round((50 - top - j) * lean), y = top + j;
      if (j < 8) { const w = 1 + Math.floor(j / 2) * 2, l = X - (w >> 1); r(l - 1, y, w + 2, 1, INK); r(l, y, w, 1, GOLD[2]); if (w > 2) r(l + w - 1, y, 1, 1, GOLD[1]); }
      else if (j < 25) { r(X - 5, y, 11, 1, INK); r(X - 4, y, 9, 1, (j + 2) % 7 < 2 ? GOLD[2] : k[1]); r(X - 4, y, 2, 1, (j + 2) % 7 < 2 ? GOLD[3] : k[2]); r(X + 3, y, 2, 1, (j + 2) % 7 < 2 ? GOLD[1] : k[0]); }
      else if (j === 25) r(X - 5, y, 11, 1, INK);
      else { r(X - 1, y, 3, 1, INK); r(X, y, 1, 1, '#d8a35c'); }
    }
  };
  if (!spent) { rocket(12, 9, GREEN, -.06); rocket(33, 6, PINK, .1); rocket(22, 1, VIOLET, 0); }
  if (spent === 'burnt') for (const [x, top, lean] of [[12, 27, -.12], [24, 22, .1], [33, 30, .22]])   // only burnt sticks came back
    for (let j = top; j < 42; j++) { const X = Math.round(x + (42 - j) * lean); r(X - 1, j, 3, 1, INK); r(X, j, 1, 1, j < top + 4 ? '#3b2a22' : '#b98545'); }
  r(3, 40, 40, 20, INK); r(4, 41, 38, 18, '#7a3f1c');
  for (const y of [41, 47, 53]) { r(4, y, 38, 5, '#a9602a'); r(4, y, 38, 1, '#e09a4a'); r(4, y + 4, 38, 1, '#6b3516'); r(9 + y % 7, y + 2, 9, 1, '#8d4c20'); r(27 - y % 5, y + 3, 8, 1, '#8d4c20'); }
  for (const x of [5, 37]) { r(x, 41, 4, 18, '#c47a38'); r(x, 41, 1, 18, '#eaa95a'); r(x + 3, 41, 1, 18, '#7a3f1c'); r(x + 1, 43, 1, 1, INK); r(x + 1, 55, 1, 1, INK); }
  r(13, 45, 20, 10, INK); r(14, 46, 18, 8, '#efe3bd');                                                     // the label
  const ink = '#6a35c9', word = ['###.###.###', '#.#.#...#.#', '###.##..###', '#...#...#..', '#...###.#..'];
  word.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === '#') r(17 + i, 47 + j, 1, 1, ink); }));
  r(29, 47, 1, 3, '#d93a2b'); r(29, 51, 1, 1, '#d93a2b');
  place(c, 524, 324);
  return c;
}

// ---------- fireworks behind the window ----------
export const NYE_GLASS = { x: 452, y: 36, w: 120, h: 72 };
// the glass above the lake, in room pixels: both upper panes with the edge of the curtains, and the strip under the bar
const PANES = [
  [[485, 36], [511, 36], [511, 95], [468, 95], [474, 82], [481, 62]],
  [[522, 36], [554, 36], [557, 57], [564, 78], [570, 95], [522, 95]],
  [[469, 106], [511, 106], [511, 108], [469, 108]], [[522, 106], [569, 106], [569, 108], [522, 108]],
];
const SPOTS = [[494, 56], [534, 82], [478, 86], [538, 50], [502, 78], [556, 78]];
// what the sky shows at time t (ms): five bursts on their own clocks, each a rising spark, a ring and falling embers
export function skyAt(t) {
  const dots = [];
  for (let b = 0; b < 5; b++) {
    const span = 3000 + b * 370, at = t + b * 1410, turn = Math.floor(at / span), p = at % span / span;
    const [x, y] = SPOTS[(turn * 3 + b * 5) % SPOTS.length], k = TONES[(turn + b) % 4], size = 17 + (turn + b) % 3 * 4;
    if (p < .22) { const u = p / .22; for (let i = 0; i < 4; i++) dots.push([x, y + (1 - u) * 34 + i * 2, i ? GOLD[1] : GOLD[3], i ? 1 : 2]); continue; }
    if (p > .8) continue;
    const u = (p - .22) / .58, far = size * (1 - (1 - u) ** 3), fall = u * u * 7;
    if (u < .1) for (let i = -1; i <= 1; i++) dots.push([x + i, y, '#fff'], [x, y + i, '#fff']);
    for (let i = 0; i < 14; i++) for (const ring of [1, .55]) {
      if (u > .62 && (i + Math.floor(at / 120)) % 3 === 0) continue;          // embers go out one by one
      const a = i / 14 * Math.PI * 2 + (ring < 1 ? .22 : 0);
      dots.push([x + Math.cos(a) * far * ring, y + Math.sin(a) * far * ring + fall, u < .35 ? k[3] : k[2], u < .72 ? 2 : 1]);
      if (ring === 1 && u < .75) for (const q of [.92, .84, .76]) dots.push([x + Math.cos(a) * far * q, y + Math.sin(a) * far * q + fall * q, u < .55 ? k[2] : k[1]]);
    }
  }
  return dots;
}
function fireworks(doc, reduced) {
  const { c, g } = sheet(doc, 'pgr-nye pgr-nye-sky', NYE_GLASS.w, NYE_GLASS.h);
  place(c, NYE_GLASS.x, NYE_GLASS.y);
  g.beginPath();
  for (const pane of PANES) { pane.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x - NYE_GLASS.x, y - NYE_GLASS.y)); g.closePath(); }
  g.clip();
  const draw = t => {
    g.clearRect(0, 0, NYE_GLASS.w, NYE_GLASS.h);
    for (const [x, y, k, big = 1] of skyAt(t)) { g.fillStyle = k; g.fillRect(Math.round(x) - NYE_GLASS.x, Math.round(y) - NYE_GLASS.y, big, big); }
  };
  draw(1500);
  if (!reduced) {
    const from = Date.now(), timer = setInterval(() => {
      if (!c.isConnected) { if (Date.now() - from > 1000) clearInterval(timer); return; }
      if (!doc.hidden) draw(1500 + Date.now() - from);
    }, 90);
  }
  return c;
}

// ---------- the frog's party hat ----------
// where it sits on each stage's head, in the sprite's own 128 px (the same for every mood of a stage)
export const HAT_AT = { egg: [63, 45], tadpole: [66, 53], froglet: [57, 32], adult: [51, 13] };
const NO_HAT = /_(neglected|packing|tinfoil)$/;
export const hatFor = sprite => NO_HAT.test(sprite || '') ? null : HAT_AT[String(sprite).split('_')[0]] || null;
function hat(doc, pet, at, reduced) {
  // a box exactly over the frog, with the hat standing out of its top; it copies every move the frog makes
  const box = doc.createElement('div'); box.className = 'pgr-nye pgr-nye-hat'; box.setAttribute('aria-hidden', 'true');
  const { c, r } = sheet(doc, '', 30, 36);
  for (let j = 0; j < 27; j++) {                       // a cone that leans back a little
    const w = 1 + Math.round(j * .72), l = 5 + Math.round(j * .28), y = 6 + j;
    r(l - 1, y, w + 2, 1, INK);
    for (let i = 0; i < w; i++) {
      const band = (i + j * 2) % 13 < 4;
      r(l + i, y, 1, 1, i > w * .72 ? (band ? GOLD[1] : VIOLET[0]) : i < w * .25 ? (band ? GOLD[3] : VIOLET[2]) : band ? GOLD[2] : VIOLET[1]);
    }
  }
  r(11, 33, 22, 1, INK);
  for (const [x, y, k] of [[3, 0, 1], [6, 0, 2], [1, 3, 2], [8, 3, 1], [4, 2, 3], [5, 4, 2], [2, 6, 1], [7, 6, 1]]) { r(x, y, 2, 2, GOLD[k]); }
  Object.assign(c.style, { position: 'absolute', width: 30 / FROG_PX * 100 + '%', left: (at[0] - 21) / FROG_PX * 100 + '%', top: (at[1] - 29) / FROG_PX * 100 + '%' });
  box.append(c);
  Object.assign(box.style, { left: pet.style.left, top: pet.style.top, width: pet.style.width });
  box.style.setProperty('--foot', pet.style.getPropertyValue('--foot'));
  const base = pet.getAttribute('src'), view = doc.defaultView;
  const follow = () => {
    if (!box.isConnected) return;
    const seen = pet.isConnected && pet.getAttribute('src') === base && pet.style.visibility !== 'hidden';   // not over a care, hatching or moving-out frame
    box.hidden = !seen;
    if (seen && !reduced) { const s = view.getComputedStyle(pet); if (box.style.transform !== s.transform) box.style.transform = s.transform; if (box.style.translate !== s.translate) box.style.translate = s.translate; }
    view.requestAnimationFrame(follow);
  };
  view.requestAnimationFrame(follow);
  return box;
}

// ---------- the morning after (owner, 27 Dec 2026; the days and hours are in docs/meme/pepegochi-party.mjs) ----------
const RED = ['#7d1420', '#c42a35', '#e8545a', '#ffb3ae'], STEEL = ['#5b6170', '#99a1b1', '#ccd3de', '#f7fbff'];
const shade = (r, x, y, w) => { r(x, y, w, 2, '#0d0a1455'); r(x + 2, y + 2, Math.max(1, w - 4), 1, '#0d0a1433'); };
function can(r, x, y, k) {                    // standing, 12x19
  shade(r, x - 1, y + 17, 15);
  r(x, y + 1, 12, 17, INK); r(x + 1, y, 10, 19, INK); r(x + 1, y + 2, 10, 15, k[1]);
  r(x + 1, y + 2, 2, 15, k[2]); r(x + 9, y + 2, 2, 15, k[0]); r(x + 2, y + 1, 8, 2, STEEL[2]); r(x + 3, y + 1, 4, 1, STEEL[3]); r(x + 6, y + 1, 2, 1, INK); r(x + 2, y + 16, 8, 2, STEEL[1]);
  r(x + 3, y + 6, 6, 7, '#fff6d8'); r(x + 4, y + 7, 1, 5, k[0]); r(x + 5, y + 7, 2, 1, k[0]); r(x + 7, y + 8, 1, 1, k[0]); r(x + 5, y + 9, 2, 1, k[0]);   // a P
}
function lyingCan(r, x, y, k, crushed) {      // on its side, 20x12
  shade(r, x, y + 10, 21);
  r(x, y + 1, 20, 10, INK); r(x + 1, y, 18, 12, INK); r(x + 3, y + 1, 14, 10, k[1]); r(x + 3, y + 1, 14, 2, k[2]); r(x + 3, y + 9, 14, 2, k[0]);
  r(x + 1, y + 2, 2, 8, STEEL[2]); r(x + 1, y + 3, 1, 3, STEEL[3]); r(x + 17, y + 2, 2, 8, STEEL[1]);
  r(x + 7, y + 3, 6, 6, '#fff6d8'); r(x + 8, y + 5, 4, 1, k[0]); r(x + 8, y + 4, 1, 3, k[0]); r(x + 10, y + 4, 1, 1, k[0]);
  if (crushed) { r(x + 6, y, 3, 2, INK); r(x + 7, y + 2, 1, 3, k[0]); r(x + 12, y + 10, 4, 2, INK); r(x + 13, y + 7, 1, 3, k[0]); }
}
function cup(r, x, y) {                       // a red party cup, 13x16
  shade(r, x, y + 14, 14);
  for (let j = 0; j < 15; j++) { const c = Math.floor(j / 5); r(x + c, y + j, 13 - c * 2, 1, INK); if (j < 14) { r(x + 1 + c, y + j, 11 - c * 2, 1, RED[1]); r(x + 1 + c, y + j, 2, 1, RED[2]); r(x + 10 - c, y + j, 2, 1, RED[0]); } }
  r(x, y, 13, 2, INK); r(x + 1, y, 11, 1, '#fff'); r(x + 2, y + 6, 9, 1, RED[2]); r(x + 3, y + 10, 7, 1, RED[2]);
}
function spilledCup(r, x, y) {                // tipped over, with a puddle on its left
  for (const [dx, dy, w] of [[-21, 9, 22], [-25, 10, 29], [-26, 11, 31], [-23, 12, 27], [-16, 13, 17]]) r(x + dx, y + dy, w, 1, '#c98a2acc');
  r(x - 20, y + 10, 8, 1, '#ffd98a'); r(x - 29, y + 12, 3, 1, '#c98a2acc'); shade(r, x + 1, y + 11, 15);
  for (let i = 0; i < 16; i++) { const c = Math.floor(i / 5); r(x + i, y + c, 1, 13 - c * 2, INK); if (i > 1 && i < 15) { r(x + i, y + 1 + c, 1, 11 - c * 2, RED[1]); r(x + i, y + 1 + c, 1, 2, RED[2]); r(x + i, y + 10 - c, 1, 2, RED[0]); } }
  r(x, y + 1, 2, 11, '#fff'); r(x + 1, y + 3, 1, 7, '#e7c9b8');
}
function pizza(r, x, y) {                     // an open box and the one slice nobody wanted, 52x30
  shade(r, x, y + 28, 53);
  r(x + 4, y, 46, 12, INK); r(x + 5, y + 1, 44, 10, '#b98a55'); r(x + 5, y + 1, 44, 1, '#dcb27c'); r(x + 7, y + 3, 40, 7, '#c99b64');
  const w = ['###.#.###.###.##.', '#.#.#...#...#.#.#', '###.#..#...#..###', '#...#.#...#...#.#', '#...#.###.###.#.#']; w.forEach((l, j) => [...l].forEach((c, i) => { if (c === '#') r(x + 18 + i, y + 4 + j, 1, 1, RED[1]); }));
  for (let j = 0; j < 18; j++) { const o = Math.floor((17 - j) / 5); r(x + o, y + 11 + j, 54 - o * 2, 1, INK); if (j < 16) r(x + 1 + o, y + 11 + j, 52 - o * 2, 1, j < 1 ? '#7a5630' : '#d8b283'); }
  r(x + 1, y + 26, 52, 2, '#a87845');
  for (const [a, b] of [[9, 15], [34, 22], [41, 16], [14, 23]]) r(x + a, y + b, 3, 1, '#b98a55');                 // grease and crumbs
  for (let j = 0; j < 11; j++) { const h = 11 - j; r(x + 20 + j, y + 14 + Math.floor(j / 2), 1, h, INK); if (h > 2) r(x + 20 + j, y + 15 + Math.floor(j / 2), 1, h - 2, j < 2 ? '#c98439' : '#ffcf58'); }
  r(x + 23, y + 18, 2, 2, RED[1]); r(x + 25, y + 21, 1, 1, RED[1]); r(x + 26, y + 18, 1, 1, '#48a043');
}
function limpBalloon(r, x, y, k) {
  shade(r, x, y + 8, 20);
  for (let j = 0; j < 9; j++) { const w = [8, 13, 17, 19, 20, 20, 19, 17, 12][j], l = x + Math.floor((20 - w) / 2); r(l, y + j, w, 1, INK); if (j && j < 8) { r(l + 1, y + j, w - 2, 1, j < 3 ? k[2] : j < 6 ? k[1] : k[0]); } }
  r(x + 5, y + 2, 3, 1, k[3]); r(x + 9, y + 4, 1, 3, k[0]); r(x + 13, y + 3, 1, 3, k[0]); r(x + 20, y + 5, 4, 3, INK); r(x + 21, y + 6, 2, 1, k[1]);
  for (let i = 0; i < 26; i++) r(x + 24 + i, y + 7 + Math.round(Math.sin(i / 3) * 2), 1, 1, '#d9cfe8');
}
function paperHat(r, x, y) {                  // lying on its side
  shade(r, x, y + 13, 24);
  for (let i = 0; i < 22; i++) { const h = 1 + Math.round(i * .6), t = y + 13 - h; r(x + i, t - 1, 1, h + 1, INK); r(x + i, t, 1, Math.max(1, h - 1), i % 7 < 3 ? GOLD[2] : VIOLET[1]); if (h > 4) { r(x + i, t, 1, 1, i % 7 < 3 ? GOLD[3] : VIOLET[2]); r(x + i, y + 11, 1, 1, i % 7 < 3 ? GOLD[1] : VIOLET[0]); } }
  r(x + 22, y - 1, 1, 14, INK); r(x - 3, y + 9, 4, 4, GOLD[2]); r(x - 2, y + 10, 2, 1, GOLD[3]);
}
function mess(doc) {
  const { c, r } = sheet(doc, 'pgr-nye pgr-nye-mess', ROOM_W, ROOM_H);
  place(c, 0, 0);
  can(r, 352, 0, VIOLET); cup(r, 459, 153);                                                                     // on the cartridge shelf and the window sill
  can(r, 502, 238, GREEN); cup(r, 608, 239);                                                                    // next to the TV
  lyingCan(r, 106, 352, GREEN, true); spilledCup(r, 196, 344); lyingCan(r, 224, 374, VIOLET);
  can(r, 246, 346, RED); pizza(r, 394, 350); cup(r, 378, 366); lyingCan(r, 456, 379, GREEN, true); can(r, 462, 338, VIOLET);
  limpBalloon(r, 120, 380, PINK); paperHat(r, 486, 362); lyingCan(r, 606, 385, RED);
  // the pride of the night: a tower of cans under the side table
  for (const [x, y, k] of [[404, 312, GREEN], [417, 312, RED], [430, 312, VIOLET], [410, 294, VIOLET], [423, 294, GREEN], [417, 276, RED]]) can(r, x, y, k);
  cup(r, 452, 318); lyingCan(r, 538, 312, VIOLET); cup(r, 96, 310); can(r, 298, 376, GREEN); cup(r, 332, 372); lyingCan(r, 154, 366, RED, true); cup(r, 184, 374);
  for (const [x, y, k, n] of [[136, 340, GREEN, 44], [330, 386, PINK, 40], [430, 332, GOLD, 34], [560, 390, VIOLET, 34]])   // trampled streamers
    for (let i = 0; i < n; i++) { const q = y + Math.round(Math.sin(i / 2.4) * 2.4); r(x + i, q + 1, 1, 1, '#1a0d0880'); r(x + i, q, 2, 1, k[i % 6 < 3 ? 2 : 1]); }
  return c;
}
// the lava lamp got the party hat. It stands in front of the lamp (z 50), so it has its own little sheet.
function lampHat(doc) {
  const { c, r } = sheet(doc, 'pgr-nye pgr-nye-lamphat', 30, 30);
  for (let j = 0; j < 22; j++) {
    const w = 1 + Math.round(j * .9), l = 11 + Math.round(j * .12) - (w >> 1), y = 5 + j;
    r(l - 1, y, w + 2, 1, INK);
    for (let i = 0; i < w; i++) { const band = (i + j * 2) % 13 < 4; r(l + i, y, 1, 1, i > w * .72 ? (band ? GOLD[1] : VIOLET[0]) : i < w * .25 ? (band ? GOLD[3] : VIOLET[2]) : band ? GOLD[2] : VIOLET[1]); }
  }
  r(3, 27, 22, 1, INK); r(9, 0, 5, 5, GOLD[2]); r(10, 1, 2, 2, GOLD[3]); r(13, 3, 1, 2, GOLD[1]);
  place(c, 79, 124);
  return c;
}

// the year the pond is waiting for (from 27 December) or has just got (1 January)
export const partyYear = (now = new Date()) => now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);

// room: what renderRoom() returned. The room of a frog that moved out stays as it is: nobody is there to party.
// party: '' | 'out' | 'after' (docs/meme/pepegochi-party.mjs), 1 January only.
export function dressRoom(room, { season = roomSeason(), party = '', reduced = false, now = new Date() } = {}) {
  const art = room.querySelector('.pgr-art'), after = party === 'after';
  if ((season !== 'nye' && !party) || !art || room.querySelector('.pgr-departed, .pgr-nye')) return false;
  const doc = room.ownerDocument, { c, r } = sheet(doc, 'pgr-nye pgr-nye-decor', ROOM_W, ROOM_H);
  place(c, 0, 0);
  const n = [...String(partyYear(now))].map(Number).map(d => DIGIT[d] ? d : 0);
  if (after) { flags(r, -4, 224, 3, 19, 0); flags(r, 371, 441, 3, -7, 1, 74); flags(r, 506, 644, 3, 9, 1); }      // one end came loose
  else { flags(r, -4, 224, 3, 19, 0); flags(r, 371, 506, 3, 9, 1); flags(r, 506, 644, 3, 9, 1); }
  // the year in gold foil between the shelf and the window, tied to the side table
  if (after) {                                                                                                    // half the air is gone
    string(r, 392, 168, 403, 270, 4); string(r, 420, 176, 408, 270, -5); string(r, 390, 214, 405, 270, 5); string(r, 424, 236, 407, 270, 6);
    foil(r, n[0], 378, 136); foil(r, n[1], 409, 144); foil(r, n[2], 376, 182); foil(r, n[3], 411, 204);
  } else {
    string(r, 392, 128, 403, 270, 3); string(r, 422, 128, 408, 270, -3); string(r, 394, 170, 405, 270, -2); string(r, 421, 170, 407, 270, 2);
    foil(r, n[0], 380, 96); foil(r, n[1], 409, 96); foil(r, n[2], 380, 134); foil(r, n[3], 409, 134);
  }
  if (after) string(r, 202, 222, 193, 330, 5); else string(r, 176, 180, 190, 330, 3);
  if (!after) string(r, 202, 196, 193, 330, -2);
  r(186, 330, 12, 9, INK); r(187, 331, 10, 7, VIOLET[1]); r(187, 331, 10, 1, VIOLET[2]); r(191, 331, 2, 7, GOLD[2]);   // a little weight, behind the plant once there is one
  if (after) balloon(r, 202, 208, 11, 13, GREEN); else { balloon(r, 202, 176, 13, 16, GREEN); balloon(r, 176, 160, 14, 17, VIOLET); }
  confetti(r, after ? 260 : 92);
  art.append(c, rockets(doc, after ? 'burnt' : party === 'out' ? 'empty' : ''));
  if (after) art.append(mess(doc), lampHat(doc)); else art.append(fireworks(doc, reduced));
  const pet = art.querySelector('.pgr-pet'), at = pet && !after && hatFor(pet.dataset.sprite);
  if (at) pet.after(hat(doc, pet, at, reduced));
  if (party === 'out') art.setAttribute('aria-label', OUT.label);
  if (after && pet) {
    const b = doc.createElement('div'); b.className = 'pgr-bubble pgr-nye pgr-nye-say'; b.textContent = SAY;
    b.style.top = parseFloat(pet.style.top) - (FROG_PX - 34) / ROOM_H * 100 - (pet.dataset.sprite.startsWith('adult') ? 8 : 0) + '%';
    art.append(b);
  }
  return true;
}
