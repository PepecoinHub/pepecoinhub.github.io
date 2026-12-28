// The photo taped to a diary page (owner, 2026-12-27: "there should really be a picture here"): one little scene per
// entry, put together from art the pond already has (the PepeGochi room and props, the trip postcards, PondOS icons).
// Nothing new is drawn except a cursor, a speech bubble, dark glasses and a sheet of paper. Data first, so tests can check every
// entry has a scene and every file exists.
import { PLACES } from '../../meme/pepegochi-trips.mjs?v=20261219wave';

export const SCENE_W = 640, SCENE_H = 300;
const HD = 'img/pepegochi/hd/', A12 = 'img/pepegochi/a12/', PC = '../meme/img/';
// a frog younger than this many days is still a tadpole / a froglet (pepegochi-model.mjs: 2 and 7 care days)
export const stageOn = day => day <= 2 ? 'tadpole' : day <= 7 ? 'froglet' : 'adult';

export const ART = {
  tv: HD + 'crt_tv.png', tvNoise: HD + 'crt_tv_static_01.png', tv0098: HD + 'crt_tv_static_03.png', duck: HD + 'rubber_duck.png', outline: HD + 'duck_outline.png',
  spy: HD + 'event_spy_duck.png', ufo: HD + 'event_ufo_01.png', cake: HD + 'event_cake.png', plant: HD + 'potted_plant.png', golden: HD + 'potted_plant_golden.png',
  fly: HD + 'golden_fly.png', lamp: HD + 'pepe_table_lamp.png', mug: HD + 'mug.png', note: HD + 'room_trip_note.png', crown: HD + 'paper_crown.png', floppy: HD + 'floppy_disk.png',
  tinfoil: HD + 'pepegochi_adult_tinfoil.png',
  bin: PC + 'recycle-bin.webp', globe: PC + 'internet.webp', logo: PC + 'pep-logo.webp', tvIcon: PC + 'pond-tv.webp', mail: PC + 'ico/frog-mail.webp', book: PC + 'ico/guide.webp',
  passport: PC + 'ico/passport.webp', folder: PC + 'ico/games-folder.webp', trophy: PC + 'ico/leaders.webp', find: PC + 'ico/search.webp', coin: PC + 'coin-dingo.webp', santa: PC + 'santa-pepe.webp',
};
// where a background is cut from its picture: [file, x, y, w] (the height follows from the scene)
export const BACK = {
  room: [HD + 'room_pond_den_v1.png', 0, 100, 640], desk: [PC + 'sky/day-sky.webp', 500, 190, 700], phone: [PC + 'phone.webp', 0, 84, 420],
  ...Object.fromEntries(PLACES.map(p => [p.id, [A12 + 'postcard_' + p.id + '.png', 6, { old_internet: 88, moon: 110 }[p.id] ?? 190, 702]])),
};
// the frog in a mood, at the age it had that day
export const frogSrc = (mood, day) => HD + 'pepegochi_' + stageOn(day) + '_' + mood + '.png';

// [what, middle x, bottom y, height, options]. what: a key of ART, 'frog:<mood>', 'say:<words>', 'cursor', 'paper'
// options.froglet / options.tadpole: [x, y, height] of something the frog wears, on the smaller heads of a young frog
const duck = (x = 500, h = 150, o) => ['duck', x, 282, h, o], frog = (mood, x = 250, h = 215, o) => ['frog:' + mood, x, 290, h, o], tv = (x = 480, k = 'tv') => [k, x, 285, 190];
const S = (back, ...items) => ({ back, items });
export const SCENES = {
  first_1: S('desk', frog('idle', 230), ['cursor', 470, 190, 110]),
  miss_1: S('room', frog('moody', 320)),
  miss_2: S('room', frog('neglected', 220), ['plant', 440, 285, 190]),
  miss_3: S('room', frog('neglected', 300), ['say:4,212', 455, 95, 34]),
  miss_4: S('room', frog('idle', 250), ['fly', 460, 215, 110]),
  miss_5: S('room', frog('idle', 280), ['say:oh hi', 440, 95, 34]),
  miss_6: S('room', frog('moody', 210), duck(450, 170), ['say:forever', 520, 100, 30]),
  miss_7: S('room', frog('tired', 240), ['lamp', 440, 288, 200]),
  up_1: S('room', frog('idle', 170), tv(380), duck(560, 120)),
  up_2: S('exchange', ['say:ribbit.', 500, 60, 32]),
  up_3: S('big_pond', ['say:hello whale', 430, 70, 32]),
  down_1: S('exchange', ['say:dip', 500, 60, 34]),
  down_2: S('exchange', ['say:ribbit.', 500, 60, 32]),
  down_3: S('room', frog('idle', 210), ['glasses', 226, 142, 100, { froglet: [236, 161, 68], tadpole: [251, 215, 104] }], tv(450)),
  down_4: S('old_internet'),
  flat_1: S('room', frog('tired', 200), tv(440)),
  ath_1: S('room', frog('idle', 190, 205), ['crown', 196, 108, 78, { froglet: [207, 139, 54], tadpole: [220, 174, 78] }], tv(440), ['say:ATH!!!', 320, 60, 36]),
  chain_1: S('scrypt_mine'),
  chain_2: S('scrypt_mine', ['say:warm', 510, 60, 32]),
  chain_3: S('scrypt_mine', ['say:0 hashes', 480, 60, 32]),
  chain_4: S('room', frog('idle', 220), ['note', 430, 270, 200]),
  duck_1: S('room', frog('moody', 190), duck(460, 190)),
  duck_2: S('room', frog('idle', 190), duck(450, 180), ['say:quack', 545, 95, 32]),
  duck_fed: S('room', frog('moody', 190), ['spy', 440, 300, 400]),
  duck_4: S('room', frog('moody', 180, 260), ['duck', 460, 292, 260, { flip: false }]),
  duck_5: S('room', tv(220), duck(460, 190)),
  duck_6: S('room', frog('idle', 190), duck(450, 180), ['mug', 325, 285, 80]),
  need_hunger: S('room', frog('hungry', 320, 235)),
  need_hygiene: S('room', frog('dirty', 320, 235)),
  need_mood: S('room', frog('moody', 200), ['fly', 370, 200, 90], ['fly', 470, 230, 90], ['fly', 560, 190, 90]),
  need_energy: S('room', frog('tired', 200), tv(440, 'tvNoise')),
  daily_1: S('room', frog('tired', 180), tv(420), ['mug', 565, 285, 80]),
  daily_2: S('room', frog('idle', 210), ['paper', 430, 270, 190]),
  daily_3: S('desk', frog('idle', 210), ['cursor', 440, 130, 90]),
  daily_4: S('desk', ['frog:tired', 300, 318, 230, { rot: 78 }], ['bin', 372, 262, 112, { rot: 12 }], ['say:zzz', 480, 90, 34]),
  daily_5: S('desk', frog('idle', 260), ['say:6/10', 420, 95, 34]),
  daily_6: S('room', frog('idle', 280), ['say:...', 430, 95, 40]),
  daily_7: S('room', frog('idle', 210), ['note', 410, 270, 190], ['say:ribbit.', 520, 75, 30]),
  daily_8: S('room', frog('idle', 210), ['plant', 440, 288, 230]),
  daily_9: S('room', frog('moody', 230), ['coin', 430, 280, 110]),
  daily_10: S('room', frog('idle', 320, 225), ['plant', 320, 300, 215]),
  daily_11: S('desk', frog('idle', 220), ['mail', 500, 285, 130], ['say:gm', 370, 95, 38]),
  daily_monday: S('room', frog('moody', 280), ['say:no.', 420, 95, 38]),
  season_pep: S('room', frog('idle', 180), ['cake', 390, 288, 190], ['logo', 550, 150, 110]),
  season_xmas: S('room', frog('idle', 200), ['santa', 440, 285, 210]),
  season_halloween: S('room', frog('idle', 200, 200), duck(300, 200), duck(500, 150)),
  trip_1: S('trip'), trip_2: S('trip'), trip_3: S('trip'),
  rare_ufo: S('room', frog('idle', 220), ['ufo', 470, 180, 230]),
  rare_tv: S('room', frog('tired', 180), ['tv0098', 430, 290, 230]),
  rare_tinfoil: S('room', ['tinfoil', 220, 290, 225], duck(470, 160)),
  rare_lemon: S('room', frog('idle', 190), ['golden', 430, 290, 250]),
  rare_duck: S('room', ['outline', 390, 285, 190], duck(330, 190)),
  rare_spy: S('room', frog('idle', 190), ['spy', 460, 300, 400]),
  rare_sleepwalk: S('desk', frog('tired', 320, 190), ['mail', 250, 80, 54], ['folder', 390, 80, 54], ['globe', 170, 60, 50], ['book', 470, 60, 50], ['bin', 120, 120, 54], ['passport', 520, 120, 54], ['find', 150, 185, 50],
    ['tvIcon', 490, 185, 50], ['floppy', 205, 245, 50], ['trophy', 435, 245, 50]),
  rare_phone: S('phone'),
  rare_flies: S('room', frog('idle', 320), ['fly', 90, 120, 80], ['fly', 190, 200, 80], ['fly', 170, 80, 70], ['fly', 450, 110, 80], ['fly', 540, 210, 85], ['fly', 570, 90, 70], ['fly', 70, 260, 75]),
  rare_truce: S('room', frog('idle', 140, 200), tv(340), duck(530, 160)),
};
// a trip page shows the postcard of the place it talks about; "somewhere" is the ??? one
export function sceneOf({ id, text = '' }) {
  const s = SCENES[id] || SCENES.miss_1;
  if (s.back !== 'trip') return s;
  const p = PLACES.find(x => !x.secret && text.includes(x.name));
  return { back: p ? p.id : 'unknown', items: [] };
}

const load = (doc, src) => new Promise(done => { const im = new (doc.defaultView || globalThis).Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src + '?v=20261228face1'; });
function bubble(ctx, words, x, y, size, font) {
  ctx.font = `700 ${size}px ${font}`; const w = ctx.measureText(words).width + 28, h = size + 22, l = Math.min(Math.max(8, x - w / 2), SCENE_W - w - 8), t = Math.max(8, y - h / 2);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(l - 3, t, w + 6, h); ctx.fillRect(l, t - 3, w, h + 6);
  ctx.fillStyle = '#fffdf2'; ctx.fillRect(l, t, w, h);
  ctx.fillStyle = '#1b1b1b'; ctx.textBaseline = 'middle'; ctx.fillText(words, l + 14, t + h / 2 + 2);
}
const CURSOR = [[0, 0], [0, 17], [4, 13], [7, 20], [10, 19], [7, 12], [12, 12]];

// The scene as its own canvas, or null when its background cannot be loaded (the page is then just text).
export async function drawScene(doc, page, font) {
  const { back, items } = sceneOf(page), [file, bx, by, bw] = BACK[back], art = k => k.startsWith('frog:') ? frogSrc(k.slice(5), page.day) : ART[k];
  const [bg, ...ims] = await Promise.all([load(doc, file), ...items.map(([k]) => art(k) ? load(doc, art(k)) : null)]);
  if (!bg) return null;
  const c = doc.createElement('canvas'); c.width = SCENE_W; c.height = SCENE_H; const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bg, bx, by, bw, bw * SCENE_H / SCENE_W, 0, 0, SCENE_W, SCENE_H);
  items.forEach(([k, x, y, h, o = {}], i) => {
    [x, y, h] = o[stageOn(page.day)] || [x, y, h];
    if (k.startsWith('say:')) return bubble(ctx, k.slice(4), x, y, h, font);
    if (k === 'cursor') {
      const s = h / 20; ctx.beginPath(); CURSOR.forEach(([a, b], n) => ctx[n ? 'lineTo' : 'moveTo'](x + a * s, y - h + b * s)); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.lineJoin = 'miter'; ctx.strokeStyle = '#111'; ctx.stroke(); return;
    }
    if (k === 'paper') { ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x - h / 2 - 3, y - h - 3, h + 6, h + 6); ctx.fillStyle = '#fff'; ctx.fillRect(x - h / 2, y - h, h, h); ctx.lineWidth = 9; ctx.strokeStyle = '#2b7a34'; ctx.beginPath(); ctx.arc(x, y - h / 2, h * 0.33, 0, 7); ctx.stroke(); return; }
    if (k === 'glasses') { const g = h / 100, box = (c, dx, dy, w, t) => { ctx.fillStyle = c; ctx.fillRect(x + h * dx, y - dy * g, w * g, t * g); }; box('#0c0c10', -0.5, 30, 100, 9); box('#0c0c10', -0.4, 30, 38, 28); box('#0c0c10', 0.08, 30, 38, 28); box('#7d8796', -0.33, 24, 14, 5); box('#7d8796', 0.15, 24, 14, 5); return; }
    const im = ims[i]; if (!im) return;
    const w = h * im.width / im.height; ctx.imageSmoothingEnabled = im.width > 64;
    ctx.save(); ctx.translate(x, y - h / 2); if (o.rot) ctx.rotate(o.rot * Math.PI / 180); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
  });
  return c;
}
