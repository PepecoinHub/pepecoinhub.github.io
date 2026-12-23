// PEP Boy 98 · Duck Duty (owner, 2026-12-23): the seconds a solved puzzle adds keep shrinking in the late stages, on every
// Duck Duty cartridge, so a run always ends. Real puzzles are solved here with the solution the game builds them from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../docs/pepboy/index.html', import.meta.url), 'utf8');
const from = (a, b) => { const i = html.indexOf(a); assert.ok(i > 0, a); return html.slice(i, html.indexOf(b, i) + b.length); };
const code = `const extraCarts=new Map(),extraIds=[],inCatalog=()=>true,blip=()=>{},tune=()=>{},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
${from('const games=[', ';')}\n${from('const variants=[', "'THREE DUCKS']];")}\n${from('function randomizer(n)', '\n')}
${from('\nfunction cart(n){', '\n}\n')}\n${from('\nfunction play(n){', '\n}\n')}
// solve stage s of cartridge n from 100 seconds on the clock and return the seconds it added
function added(n,s){const q=play(n);q.goto(s);q.banner=0;q.time=100;const key={'-11':'up',11:'down','-1':'left',1:'right'};let used=0;
 for(const u of q.solution){if(q.stage!==s)break;q.step(.001,{[key[u]]:true});used++;if(q.stage===s){q.step(.001,{});used++}}
 return q.stage===s+1?Math.round(q.time-100+used*.001):'not solved'}`;
const ctx = vm.createContext({}); vm.runInContext(code, ctx);
const added = (n, s) => vm.runInContext(`added(${n},${s})`, ctx);

test('Duck Duty: the early stages are unchanged, the late ones give less and less time, on every kind of cartridge', () => {
  const want = { 1: 75, 2: 71, 7: 51, 13: 27, 14: 25, 15: 24, 20: 19, 28: 11, 29: 10, 30: 10, 60: 10 };
  // the six variants (Classic, Boulders, The Marsh, Rock Garden, The Quarry, Three Ducks), a random one and the last
  for (const n of [6, 12, 18, 24, 30, 36, 1296, 9996]) for (const [s, sec] of Object.entries(want)) assert.equal(added(n, +s), sec, `cartridge ${n}, stage ${s}`);
});
