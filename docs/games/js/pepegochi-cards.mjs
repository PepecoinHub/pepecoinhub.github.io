// PepeGochi A12 cards: the postcard a frog sends from a trip and a diary page, drawn on a canvas from the A12c art
// (img/pepegochi/a12/postcard_<place>.png, diary_card.png; 1200 x 675) so the owner can keep or share them as a
// picture. The art leaves the writing areas blank; the text is written here. No network, nothing saved.
import { drawScene } from './pepegochi-scenes.mjs?v=20261227photo';
import { PLACE, SOUVENIR, postcardText } from '../../meme/pepegochi-trips.mjs?v=20261219wave';

export const CARD_W = 1200, CARD_H = 675;
export const A12_IMG = 'img/pepegochi/a12/';
export const CARD_VERSION = '20261122life';   // the art files' cache tag (unchanged)
export const postcardSrc = place => A12_IMG + 'postcard_' + (PLACE[place] ? place : 'unknown') + '.png?v=' + CARD_VERSION;
export const souvenirSrc = id => A12_IMG + (id === 'souv_mini_miner' ? 'souv_mini_miner_01' : id) + '.png?v=' + CARD_VERSION;
// the page without the old doodle frog and without the printed address (owner, 2026-12-27)
export const DIARY_CARD = A12_IMG + 'diary_paper.png?v=20261227photo';

// Where the art leaves room for writing, in card pixels (measured on the A12c files).
export const POSTCARD = { textX: 770, textW: 380, titleY: 270, lineY: [308, 389, 470, 551], stamp: { x: 1056, y: 51, w: 96, h: 123 } };
// The "???" postcard has an empty dark band across its static: the numbers come through there, like on the TV at 3 AM.
export const SIGNAL = { text: '0098', x: 3, y: 300, w: 714, h: 68 };
// writing starts right of the red margin (x 141-143) and stays left of the second one (x 834)
export const DIARY = { x: 160, y: 120, w: 650, lineH: 46, maxLines: 4, sizes: [32, 30, 28, 26, 24] };
// the taped photo under the writing: its middle, the size of the picture and the white frame around it
export const PHOTO = { x: 655, y: 462, w: 640, h: 300, frame: 14, tilt: -1.6 };
export const DIARY_SITE = 'pepecoinhub.com/pondOS';
// Splits text into lines that fit a width (measure(text) -> px). Long words are cut. Pure, for tests.
export function wrap(text, width, measure, maxLines = 99) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (measure(w) > width && w.length > 1) {      // a word longer than the line: cut it
        let n = w.length - 1; while (n > 1 && measure(w.slice(0, n)) > width) n--;
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, n)); w = w.slice(n);
      }
      const next = line ? line + ' ' + w : w;
      if (measure(next) <= width) line = next; else { if (line) out.push(line); line = w; }
    }
    out.push(line);
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/.{0,3}$/, '...'); }
  return out;
}

// What a postcard says, line by line, for the 4 writing lines (pure).
export function postcardLines(place, souvenir, measure, name = '') {
  const pc = postcardText(place, souvenir);
  if (!pc) return null;
  // the p.s. goes when the place's text needs every line (the souvenir is in the stamp box anyway)
  let body = wrap(pc.lines.join(' '), POSTCARD.textW, measure);
  if (body.length > POSTCARD.lineY.length) body = wrap(pc.lines[0], POSTCARD.textW, measure, POSTCARD.lineY.length);
  if (name && body.length < POSTCARD.lineY.length) body.push('- ' + name);
  return { title: pc.title, lines: body };
}

// The postcard text in the biggest letters that still fit the 4 lines (owner 2026-12-10: the thin letters
// were hard to read on a phone). measureAt(size) -> (text -> px). Whole text first; only if no size fits, the p.s. goes.
export const POSTCARD_SIZES = [32, 30, 28, 26, 24, 22];
export function postcardFit(place, souvenir, measureAt, name = '') {
  const pc = postcardText(place, souvenir);
  if (!pc) return null;
  const n = POSTCARD.lineY.length;
  for (const texts of [[pc.lines.join(' ')], [pc.lines[0]]]) {
    for (const size of POSTCARD_SIZES) {
      const m = measureAt(size), body = wrap(texts[0], POSTCARD.textW, m);
      if (body.length > n) continue;
      if (name && body.length < n && m('- ' + name) <= POSTCARD.textW) body.push('- ' + name);
      return { size, title: pc.title, lines: body };
    }
  }
  const size = POSTCARD_SIZES[POSTCARD_SIZES.length - 1];
  return { size, ...postcardLines(place, souvenir, measureAt(size), name) };
}

const loadImage = (doc, src) => new Promise((resolve, reject) => {
  const im = new (doc.defaultView || globalThis).Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('Image ' + src)); im.src = src;
});
// Space Mono (bundled in /meme/fonts, @font-face "PGB Mono" in pepegochi.css): bold, clear letters on every phone.
// "Courier New" was drawn by Android as a thin typewriter face that was hard to read.
export const CARD_FONT = '"PGB Mono", "Space Mono", Consolas, monospace';
const pen = (ctx, size, color = '#2b2118') => { ctx.font = `700 ${size}px ${CARD_FONT}`; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; };
// a canvas only draws a web font that is already loaded
const fontsReady = async doc => { try { await Promise.all([doc.fonts?.load(`700 24px ${CARD_FONT}`), doc.fonts?.load(`400 24px ${CARD_FONT}`)]); } catch {} };

// The postcard as a canvas (resolves when the art is loaded).
export async function drawPostcard(doc, { place, souvenir = null, name = '' }) {
  await fontsReady(doc);
  const canvas = doc.createElement('canvas'); canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(await loadImage(doc, postcardSrc(place)), 0, 0, CARD_W, CARD_H);
  // the souvenir sits in the stamp box like a stamp
  if (souvenir && SOUVENIR[souvenir]) {
    try {
      const s = POSTCARD.stamp, im = await loadImage(doc, souvenirSrc(souvenir)), side = Math.min(s.w, s.h) - 16;
      ctx.drawImage(im, s.x + (s.w - side) / 2, s.y + (s.h - side) / 2, side, side);
    } catch {}
  }
  if (PLACE[place]?.secret) {
    ctx.font = `700 ${SIGNAL.h - 18}px ${CARD_FONT}`; ctx.fillStyle = '#7ee07e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(SIGNAL.text, SIGNAL.x + SIGNAL.w / 2, SIGNAL.y + SIGNAL.h / 2 + 2);
    ctx.textAlign = 'start';
  }
  const card = postcardFit(place, souvenir, size => { pen(ctx, size); return t => ctx.measureText(t).width; }, name);
  if (card) {
    pen(ctx, 30, '#0c5a2c');
    const title = wrap(card.title, POSTCARD.textW, t => ctx.measureText(t).width, 3);
    title.forEach((line, i) => ctx.fillText(line, POSTCARD.textX, POSTCARD.titleY - 16 - (title.length - 1 - i) * 36));
    pen(ctx, card.size);
    card.lines.forEach((line, i) => ctx.fillText(line, POSTCARD.textX, POSTCARD.lineY[i] - 10));
  }
  return canvas;
}

// One diary page as a canvas: the words on top, the photo of what happened taped under them.
export async function drawDiaryPage(doc, { id = '', text, day }) {
  await fontsReady(doc);
  const canvas = doc.createElement('canvas'); canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const [paper, photo] = await Promise.all([loadImage(doc, DIARY_CARD), drawScene(doc, { id, text, day }, CARD_FONT).catch(() => null)]);
  ctx.drawImage(paper, 0, 0, CARD_W, CARD_H);
  if (photo) {
    const p = PHOTO, w = p.w + p.frame * 2, h = p.h + p.frame * 2;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.tilt * Math.PI / 180); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = 'rgba(60,45,20,.28)'; ctx.fillRect(-w / 2 + 7, -h / 2 + 8, w, h);
    ctx.fillStyle = '#fffef8'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.drawImage(photo, -p.w / 2, -p.h / 2, p.w, p.h);
    for (const side of [-1, 1]) { ctx.save(); ctx.translate(side * w / 2, -h / 2); ctx.rotate(side * 0.7); ctx.fillStyle = 'rgba(233,214,150,.82)'; ctx.fillRect(-52, -15, 104, 30); ctx.restore(); }
    ctx.restore();
  }
  pen(ctx, 30, '#0c5a2c'); ctx.fillText('Day ' + day, DIARY.x, DIARY.y - 40);
  const measure = t => ctx.measureText(t).width;
  const size = DIARY.sizes.find(n => { pen(ctx, n); return wrap(text, DIARY.w, measure).length <= DIARY.maxLines; }) || DIARY.sizes.at(-1);
  pen(ctx, size);
  wrap(text, DIARY.w, measure, DIARY.maxLines).forEach((line, i) => ctx.fillText(line, DIARY.x, DIARY.y + 10 + i * (size + 12)));
  pen(ctx, 22, '#6b6048'); ctx.textAlign = 'right'; ctx.fillText(DIARY_SITE, 1176, 658); ctx.textAlign = 'start';
  return canvas;
}

// Saves a canvas as a PNG file (data URL: the page's CSP allows img data: and no blob:).
export function saveCanvas(doc, canvas, filename) {
  const a = doc.createElement('a'); a.download = filename; a.href = canvas.toDataURL('image/png');
  doc.body.append(a); a.click(); a.remove();
}
