// docs/games/js/frame-guard.js: own frames (PondOS windows) pass, frames from another site are hidden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../docs/games/js/frame-guard.js', import.meta.url), 'utf8');
const OWN = 'https://pepecoinhub.com';

function run({ framed, parentOrigin = OWN, ancestors, readyState = 'complete' }) {
  const html = { style: {} }, added = [];
  const doc = {
    readyState, documentElement: html,
    body: { appendChild: n => added.push(n) },
    getElementById: () => null,
    createElement: tag => ({ tag, style: {}, appendChild() {} }),
    addEventListener: (ev, fn) => fn(),
  };
  const win = { document: doc, location: { origin: OWN, href: OWN + '/games/', ancestorOrigins: ancestors } };
  win.self = win;
  if (!framed) win.top = win, win.parent = win;
  else {
    const top = { location: {} };
    if (parentOrigin === null) Object.defineProperty(top.location, 'origin', { get() { throw new Error('cross-origin'); } });
    else top.location.origin = parentOrigin;
    top.top = top; top.parent = top; win.top = top; win.parent = top;
  }
  vm.runInNewContext(code, { window: win });
  return { blocked: !!win.__phFrameBlocked, hidden: html.style.visibility === 'hidden', notice: added.length };
}

test('top-level page is untouched', () => {
  assert.deepEqual(run({ framed: false }), { blocked: false, hidden: false, notice: 0 });
});
test('framed by our own PondOS window is untouched', () => {
  assert.deepEqual(run({ framed: true, ancestors: [OWN] }), { blocked: false, hidden: false, notice: 0 });
});
test('framed by another site is hidden and shows the open-in-tab notice', () => {
  assert.deepEqual(run({ framed: true, parentOrigin: null, ancestors: ['https://evil.example'] }), { blocked: true, hidden: true, notice: 1 });
});
test('a foreign parent is caught even without ancestorOrigins (Firefox)', () => {
  assert.deepEqual(run({ framed: true, parentOrigin: null }), { blocked: true, hidden: true, notice: 1 });
});
test('a foreign site higher up the chain is caught by ancestorOrigins', () => {
  assert.equal(run({ framed: true, ancestors: [OWN, 'https://evil.example'] }).blocked, true);
});
test('the lobby and the PondOS desktop load the guard first', () => {
  for (const [page, src] of [['docs/games/index.html', 'js/frame-guard.js'], ['docs/meme/index.html', '../games/js/frame-guard.js']]) {
    const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
    const at = html.indexOf('<script src="' + src);
    assert.ok(at > 0, page + ' loads the guard');
    assert.ok(!/<script[^>]*\ssrc=/.test(html.slice(0, at)), page + ': no other script file runs before the guard');
  }
});
