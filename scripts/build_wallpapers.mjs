// The drawn wallpapers of PondOS (docs/meme/img/wall/*.webp) and the small pictures of every wallpaper for the
// Wallpapers folder (docs/meme/img/wall/t-*.webp). Everything here is drawn by code, so a colour or a shape can change:
//   PLAYWRIGHT_MODULE=/path/to/playwright node scripts/build_wallpapers.mjs [id ...]
// The list itself (names, position on a phone, dates) is in docs/meme/boot.js: WALLS.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL('../docs/meme/img/', import.meta.url), out = new URL('wall/', root);
mkdirSync(out, { recursive: true });
const b64 = f => 'data:image/webp;base64,' + readFileSync(new URL(f, root)).toString('base64');
const PHOTOS = { aurora: 'wall-aurora.webp', fireworks: 'wall-fireworks.webp', day: 'wall-day.webp', night: 'wall-night.webp' };

function page(LOGO) {   // runs in the browser
  const W = 1920, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  let seed = 1; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R();
  const lin = (y0, y1, st, x0 = 0, x1 = 0) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
  const rad = (x, y, r, st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
  const fill = (s) => { c.fillStyle = s; c.fillRect(0, 0, W, H); };
  const glow = (x, y, r, col, a = 1) => { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a; c.fillStyle = rad(x, y, r, [[0, col], [1, 'rgba(0,0,0,0)']]); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
  const stars = (n, maxY, a = 1) => { for (let i = 0; i < n; i++) { const s = R() ** 3 * 1.8 + .5; c.globalAlpha = a * rr(.25, .95); c.fillStyle = R() < .15 ? '#ffe9c4' : '#eaf4ff'; c.beginPath(); c.arc(R() * W, R() ** 1.3 * maxY, s, 0, 7); c.fill(); } c.globalAlpha = 1; };
  // a soft ridge: sum of sines, filled down to the bottom
  const ridge = (y, amp, f, style, jag = 0) => { const p = [rr(0, 9), rr(0, 9), rr(0, 9)]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, y + Math.sin(x * f + p[0]) * amp + Math.sin(x * f * 2.3 + p[1]) * amp * .45 + Math.sin(x * f * 5.1 + p[2]) * amp * .16 + (jag ? rr(-jag, jag) : 0)); c.lineTo(W, H); c.closePath(); c.fillStyle = style; c.fill(); };
  const reed = (x, y, h, lean, col, cat) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(2, h * .012); const tx = x + lean * h, ty = y - h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * .2, y - h * .6, tx, ty); c.stroke();
    if (cat) { c.save(); c.translate(tx, ty); c.rotate(lean * 1.1); c.fillStyle = col; c.beginPath(); c.ellipse(0, h * .03, h * .024, h * .105, 0, 0, 7); c.fill(); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -h * .07); c.lineTo(0, -h * .13); c.stroke(); c.restore(); } };
  const blade = (x, y, h, lean, col) => { c.fillStyle = col; const w = h * .035; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x + lean * h * .1, y - h * .6, x + lean * h, y - h); c.quadraticCurveTo(x + lean * h * .25, y - h * .5, x + w, y); c.fill(); };
  const pad = (x, y, r, sq, a, g1, g2, vein) => { c.save(); c.translate(x, y); c.scale(1, sq); c.rotate(a); c.fillStyle = 'rgba(0,12,14,.32)'; c.beginPath(); c.arc(r * .06, r * .12, r * 1.02, .22, 6.06); c.lineTo(0, 0); c.fill();
    const g = c.createRadialGradient(-r * .25, -r * .3, r * .05, 0, 0, r); g.addColorStop(0, g1); g.addColorStop(1, g2); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, .2, 6.08); c.lineTo(r * .05, 0); c.closePath(); c.fill();
    c.strokeStyle = vein; c.lineWidth = Math.max(1.2, r * .014); for (let k = 0; k < 11; k++) { const t = .42 + k * .545; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * r * .9, Math.sin(t) * r * .9); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,220,.16)'; c.lineWidth = r * .03; c.beginPath(); c.arc(0, 0, r * .97, 3.3, 5.2); c.stroke(); c.restore(); };
  const lily = (x, y, r, sq, p1, p2) => { c.save(); c.translate(x, y); c.scale(1, sq); for (const [n, l, col] of [[9, 1, p2], [8, .78, p1], [6, .52, '#fff']]) for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * 6.2832 + l); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * l * .42, -r * l * .28, r * l, 0); c.quadraticCurveTo(r * l * .42, r * l * .28, 0, 0); c.fill(); c.strokeStyle = 'rgba(120,30,70,.14)'; c.lineWidth = 1.2; c.stroke(); c.restore(); } c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(0, 0, r * .17, 0, 7); c.fill(); c.restore(); };
  const water = (y, col, n) => { for (let i = 0; i < n; i++) { const t = R(), yy = y + t * t * (H - y), w = rr(20, 90) * (1 + t * 3); c.globalAlpha = rr(.05, .3); c.fillStyle = col; c.beginPath(); c.ellipse(R() * W, yy, w, 1 + t * 2.4, 0, 0, 7); c.fill(); } c.globalAlpha = 1; };
  const grain = (a) => { const d = c.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; } c.putImageData(d, 0, 0); };
  const A = {
    lilypond() { seed = 41;
      fill(lin(0, H, [[0, '#0f5a5c'], [.55, '#0b4650'], [1, '#072f3c']])); glow(1350, 160, 900, 'rgba(130,220,190,.34)');
      for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(190,255,235,' + rr(.03, .09) + ')'; c.lineWidth = rr(1, 3); const x = rr(0, W), y = rr(0, H), r = rr(40, 190); for (const k of [1, 1.35, 1.7]) { c.beginPath(); c.ellipse(x, y, r * k, r * k * .62, 0, 0, 7); c.stroke(); } }
      const L = [[1500, 300, 215], [1765, 610, 180], [1190, 170, 120], [1440, 760, 250], [980, 930, 170], [1820, 200, 110], [1800, 960, 190], [640, 1010, 120], [420, 120, 105], [150, 960, 160], [760, 90, 80], [1130, 560, 78], [300, 620, 70], [60, 420, 90]];
      for (const [x, y, r] of L) pad(x, y, r, .74, rr(0, 6.28), ...(R() < .5 ? ['#8fce5a', '#2f7d3a'] : ['#6fbf62', '#1f6b45']), 'rgba(20,70,35,.45)');
      lily(1590, 250, 92, .8, '#ffc4dc', '#ff8fbe'); lily(1330, 700, 74, .8, '#fff3d6', '#ffd98f'); lily(1000, 900, 52, .8, '#ffc4dc', '#ff8fbe'); lily(200, 930, 50, .8, '#fff3d6', '#ffd98f');
      glow(300, 1000, 800, 'rgba(0,60,70,.3)'); grain(7); },
    sunset() { seed = 77;
      fill(lin(0, 700, [[0, '#2b2350'], [.3, '#6b3a6e'], [.58, '#d9655a'], [.82, '#f7a65a'], [1, '#ffd98a']]));
      stars(90, 260, .7); glow(1240, 560, 760, 'rgba(255,200,110,.75)'); c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(1240, 560, 92, 0, 7); c.fill();
      for (let i = 0; i < 9; i++) { c.globalAlpha = .28; c.fillStyle = i % 2 ? '#ffb27a' : '#8d4470'; c.beginPath(); c.ellipse(rr(0, W), rr(140, 480), rr(160, 420), rr(6, 16), 0, 0, 7); c.fill(); } c.globalAlpha = 1;
      ridge(600, 46, .0032, '#8a4560'); ridge(645, 30, .005, '#5d3354');
      c.fillStyle = lin(680, H, [[0, '#f2a163'], [.2, '#b8586a'], [.6, '#4b2f58'], [1, '#1c1a35']]); c.fillRect(0, 680, W, H - 680);
      c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 70; i++) { const t = i / 70, y = 684 + t * t * 390; c.globalAlpha = .5 * (1 - t); c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(1240 + rr(-14, 14) * (1 + t * 5), y, rr(40, 96) * (1 + t * .8), 1.4 + t * 4, 0, 0, 7); c.fill(); } c.restore();
      water(690, '#ffe0a8', 150);
      for (const [x, y, r] of [[820, 860, 64], [980, 930, 96], [1520, 900, 84], [640, 960, 90]]) pad(x, y, r, .3, rr(0, 6), '#31365a', '#171b38', 'rgba(255,200,140,.12)');
      for (let i = 0; i < 60; i++) { const s = R() < .5, x = s ? rr(-20, 480) : rr(1500, W + 20), e = s ? 1 - x / 520 : (x - 1480) / 440; blade(x, H + 10, rr(120, 260) + e * 240, rr(-.35, .35), '#0f1026'); }
      for (let i = 0; i < 15; i++) { const s = i % 2, x = s ? rr(10, 400) : rr(1580, W - 10); reed(x, H + 10, rr(300, 640), rr(-.12, .12), '#0c0d20', true); }
      grain(7); },
    moon() { seed = 12;
      fill(lin(0, H, [[0, '#050a1c'], [.5, '#0c1c3a'], [.72, '#16345a'], [1, '#081226']])); stars(520, 700);
      c.save(); c.translate(960, 300); c.rotate(-.35); glow(0, 0, 900, 'rgba(90,110,210,.22)'); c.restore();
      const mx = 1360, my = 360, mr = 235; glow(mx, my, 760, 'rgba(190,220,255,.45)');
      c.fillStyle = rad(mx - 70, my - 80, mr * 1.5, [[0, '#fffdf0'], [.6, '#e6e6d6'], [1, '#a9b0b8']]); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill();
      c.save(); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.clip(); for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), d = rr(0, mr * .92), r = rr(7, 42); const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d; c.fillStyle = 'rgba(120,128,140,.24)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.beginPath(); c.arc(x + 1.5, y + 2, r, .3, 2.3); c.stroke(); } c.restore();
      ridge(748, 44, .0041, '#0b1a33'); ridge(786, 26, .008, '#071325', 5);
      c.fillStyle = lin(810, H, [[0, '#1d4470'], [.35, '#0f294a'], [1, '#050c1c']]); c.fillRect(0, 812, W, H - 812);
      c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 90; i++) { const t = i / 90; c.globalAlpha = .5 * (1 - t * .7); c.fillStyle = '#dfeaff'; c.beginPath(); c.ellipse(mx + rr(-30, 30) * (1 + t * 3), 816 + t * 262, rr(30, 130), 1.3 + t * 2.6, 0, 0, 7); c.fill(); } c.restore();
      water(818, '#9cc4ee', 140);
      for (const [x, y, r] of [[1010, 960, 100], [1190, 1010, 74], [820, 1020, 84], [1640, 980, 92]]) pad(x, y, r, .3, rr(0, 6), '#2b5d5a', '#123236', 'rgba(200,230,255,.12)'); lily(1000, 948, 38, .62, '#f6f2ff', '#cfd4ff');
      for (let i = 0; i < 34; i++) blade(R() < .5 ? rr(-20, 330) : rr(1720, W + 20), H + 10, rr(110, 320), rr(-.3, .3), '#040a16');
      for (let i = 0; i < 7; i++) reed(i % 2 ? rr(20, 280) : rr(1760, W - 20), H + 10, rr(280, 470), rr(-.1, .1), '#040a16', true); grain(6); },
    blocks() { seed = 9;
      fill(lin(0, H, [[0, '#04120b'], [1, '#020805']])); const HEX = '0123456789abcdef', s = 24; c.font = '600 20px "DejaVu Sans Mono", Consolas, monospace'; c.textAlign = 'center';
      for (let x = 12; x < W; x += s) { let y = rr(-900, 200); while (y < H + 400) { const n = 8 + Math.floor(R() * 22), dim = rr(.25, .95); for (let k = 0; k < n; k++) { const t = k / n, yy = y + k * s; if (yy < -s || yy > H + s) { R(); continue; } c.fillStyle = k === n - 1 ? 'rgba(214,255,224,' + dim + ')' : 'rgba(' + Math.round(40 + t * 40) + ',' + Math.round(130 + t * 100) + ',' + Math.round(70 + t * 40) + ',' + (t * t * .75 * dim + .04) + ')'; c.fillText(HEX[Math.floor(R() * 16)], x, yy); } y += n * s + rr(60, 420); } }
      // a few linked blocks: a chain across the rain
      const B = [[1010, 300], [1250, 430], [1490, 330], [1720, 470]]; c.lineWidth = 5; c.strokeStyle = 'rgba(110,220,130,.55)'; c.beginPath(); B.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
      const cube = (x, y, r) => { const q = r * .5, h = r * .87; const f = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(190,255,200,.55)'; c.lineWidth = 2.5; c.stroke(); }; f([[0, -r], [h, -q], [0, 0], [-h, -q]], '#3fae5a'); f([[-h, -q], [0, 0], [0, r], [-h, q]], '#1c6b36'); f([[h, -q], [0, 0], [0, r], [h, q]], '#134d27'); };
      B.forEach(([x, y]) => { glow(x, y, 210, 'rgba(60,190,90,.5)'); cube(x, y, 66); }); grain(4); },
    teal() { seed = 5; fill('#0a7f7c'); c.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < H; y += 4) for (let x = (y / 4 % 2) * 4; x < W; x += 8) c.fillRect(x, y, 4, 4);
      const r = 150, x = W / 2, y = H / 2 - 30; c.fillStyle = 'rgba(0,40,40,.35)'; c.beginPath(); c.arc(x + 10, y + 12, r, 0, 7); c.fill(); c.drawImage(LOGO, x - r, y - r, 2 * r, 2 * r); },
    tiles() { seed = 3; fill('#12402a'); const s = 160; for (let j = -1; j < 8; j++) for (let i = -1; i < 13; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * s; c.fillStyle = (i + j) & 1 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.06)'; c.beginPath(); c.moveTo(x + s / 2, y - s / 2 + 80); c.lineTo(x + s, y + 80); c.lineTo(x + s / 2, y + s / 2 + 80); c.lineTo(x, y + 80); c.fill(); c.globalAlpha = .8; c.drawImage(LOGO, x + s / 2 - 34, y + 46, 68, 68); c.globalAlpha = 1; }
      c.fillStyle = rad(W / 2, H / 2, 1200, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,14,6,.6)']]); c.fillRect(0, 0, W, H); },
    mine() { seed = 23;
      fill(lin(0, H, [[0, '#1a1410'], [.5, '#33251a'], [1, '#120d0a']])); glow(1180, 560, 900, 'rgba(255,170,70,.42)');
      const wall = (n, col, inset) => { c.fillStyle = col; c.beginPath(); c.rect(0, 0, W, H); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = 1180 + Math.cos(a) * (inset * 1.55 + rr(-32, 32)), y = 600 + Math.sin(a) * (inset * .92 + rr(-26, 26)); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill('evenodd'); };
      wall(46, '#2a1d14', 500); wall(40, '#1f150f', 600); wall(34, '#140d09', 720);
      c.fillStyle = '#1a110b'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 960); c.quadraticCurveTo(1180, 850, W, 980); c.lineTo(W, H); c.fill();
      // rails to the light
      c.strokeStyle = '#4a3322'; c.lineCap = 'butt'; for (let k = 0; k < 14; k++) { const t = (k / 13) ** 2.1, y = 700 + t * 390, w = 34 + t * 330; c.lineWidth = 5 + t * 20; c.beginPath(); c.moveTo(1180 - w, y); c.lineTo(1180 + w, y); c.stroke(); }
      for (const s of [-1, 1]) { c.strokeStyle = '#a98a66'; c.lineWidth = 9; c.beginPath(); c.moveTo(1180 + s * 24, 696); c.lineTo(1180 + s * 285, H + 10); c.stroke(); c.strokeStyle = 'rgba(255,225,170,.6)'; c.lineWidth = 3; c.stroke(); }
      // timber frame
      const beam = (x, y, w, h, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = lin(0, h, [[0, '#7a5232'], [1, '#4a2f1b']]); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(20,10,4,.5)'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, h * i / 4); c.lineTo(w, h * i / 4 + rr(-4, 4)); c.stroke(); } c.restore(); };
      beam(790, 330, 780, 54, .012); beam(850, 960, 610, 50, -1.62); beam(1505, 965, 620, 50, -1.53);
      // lanterns
      for (const [x, y] of [[960, 470], [1400, 480]]) { glow(x, y + 34, 330, 'rgba(255,190,90,.85)'); c.strokeStyle = '#1a110b'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 95); c.lineTo(x, y); c.stroke(); c.fillStyle = '#2b1c10'; c.fillRect(x - 21, y, 42, 9); c.fillRect(x - 21, y + 60, 42, 9); c.fillStyle = '#ffe2a0'; c.fillRect(x - 15, y + 9, 30, 51); c.fillStyle = '#fff8dc'; c.fillRect(x - 6, y + 20, 12, 30); }
      // green crystals in the rock
      const cry = (x, y, h, a) => { c.save(); c.translate(x, y); c.rotate(a); const w = h * .2; c.fillStyle = '#2f9a4c'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * .75); c.lineTo(0, -h); c.lineTo(0, 0); c.fill(); c.fillStyle = '#7fe08a'; c.beginPath(); c.moveTo(w, 0); c.lineTo(w, -h * .75); c.lineTo(0, -h); c.lineTo(0, 0); c.fill(); c.restore(); };
      for (const [x, y] of [[330, 985], [620, 1010], [1740, 985], [90, 960], [1590, 1015]]) { glow(x, y - 30, 240, 'rgba(80,220,110,.5)'); for (let k = -2; k <= 2; k++) cry(x + k * 24, y + Math.abs(k) * 6, rr(70, 150) - Math.abs(k) * 14, k * .2); }
      c.fillStyle = rad(1180, 560, 1300, [[0, 'rgba(0,0,0,0)'], [.55, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.62)']]); c.fillRect(0, 0, W, H); grain(7); },
    dark() { seed = 2; fill(rad(W * .62, H * .38, 1350, [[0, '#24382c'], [.55, '#16231b'], [1, '#0b120e']])); grain(5); }
  };
  return { ids: Object.keys(A), draw(id) { A[id](); return [cv.toDataURL('image/webp', id === 'blocks' || id === 'tiles' ? .72 : .84), thumb(cv)]; }, thumb };
  function thumb(im) { const t = document.createElement('canvas'); t.width = 320; t.height = 180; const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.max(320 / w, 180 / h), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, (320 - w * k) / 2, (180 - h * k) * .3, w * k, h * k); return t.toDataURL('image/webp', .8); }
}
const browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
const p = await browser.newPage();
await p.setContent('<title>walls</title>');
const run = (id, src) => p.evaluate(async ([fn, id, logo, src]) => {
  const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  const P = (0, eval)('(' + fn + ')')(await load(logo));
  return id === '?' ? P.ids : src ? [null, P.thumb(await load(src))] : P.draw(id);
}, [page.toString(), id, b64('pep-logo.webp'), src || '']);
const only = process.argv.slice(2), save = (n, d) => { if (d) { const b = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(n + '.webp', out), b); console.log(n, Math.round(b.length / 1024) + ' KB'); } };
for (const id of (await run('?')).concat(Object.keys(PHOTOS))) {
  if (only.length && !only.includes(id)) continue;
  const [big, small] = await run(id, PHOTOS[id] && b64(PHOTOS[id]));
  save(id, big); save('t-' + id, small);
}
await browser.close();
