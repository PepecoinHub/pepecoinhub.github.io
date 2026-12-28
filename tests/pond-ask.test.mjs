// Questions the Pond Guide answers for the frog (Ask me…) and for Find (owner, 28 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { smallTalk } from '../docs/meme/pepegochi-interactions.mjs';

const src = readFileSync(new URL('../docs/meme/part-guide.js', import.meta.url), 'utf8');
function guide(now) {
  const D = class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } };
  const w = { document: { documentElement: { classList: { contains: () => false } }, querySelector: () => null }, localStorage: { getItem: () => null }, Date: D };
  w.window = w; vm.runInNewContext(src, w);
  return w.PondParts.guide({ CA_ON: false, ico: x => x });
}
const december = guide(Date.UTC(2026, 11, 28, 12)), february = guide(Date.UTC(2027, 1, 10, 12));
const ASKED = {
  tour: ['show me around'], new: ['where do i start', 'jak zaczac', 'What can I do here?', 'help'], freepep: ['How do I get free PEP?'], news: ['What’s new today?', "what's new"], comfort: ['my phone is slow'], paint: ['how do i change the colours'], hazelink: ['how do I connect my wallet'],
  tips: ['how do i tip someone'], secrets: ['how to get secrets'], buy: ['where can i buy pep', 'gdzie kupic pep'], install: ['how to install on my phone'], golf: ['how do I play golf'],
  bug: ['my game does not work', 'jak zglosic blad'], walls: ['how do i change my wallpaper', 'jak zmienić tapetę'], gochi: ['how do i get a frog'], whatpep: ['what is pepecoin', 'co to jest pepecoin'],
  guesser: ['pepe gueser'], curling: ['how do i play curlng'], chess: ['jak zagrać w szachy'], price: ['wen moon'], safety: ['is it a scam'], challenge: ['how do i play with a friend'], whales: ['who has the most pep'] };
for (const [name, g] of Object.entries({ december, february })) test('plain questions find their page: ' + name, () => {
  for (const [id, list] of Object.entries(ASKED)) for (const q of list) {
    const a = g.guideAnswer(q); assert.equal(a && a.id, id, q); assert.ok(a.text.length > 5 && !/[{}|]/.test(a.text), q + ': ' + a.text);
  }
});
test('no idea means no answer, never a guess', () => { for (const q of ['how do i bake a cake', 'asdfgh', 'what is the capital of france', '', '???']) assert.equal(december.guideAnswer(q), null, q); });
test('the Pepmas drop is not promised after Pepmas', () => {
  assert.match(december.guideAnswer('how do i get free pep').text, /Pepmas Drop/);
  assert.doesNotMatch(february.guideAnswer('how do i get free pep').text, /Pepmas/);
});
test('small talk stays with the frog, questions do not', () => {
  assert.match(smallTalk('GM!'), /gm, fren/); assert.match(smallTalk('are you a bot?'), /No AI/);
  for (const q of ['how do I get free PEP?', 'hidden secrets', 'typing']) assert.equal(smallTalk(q), null, q);
});
