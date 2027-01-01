// MEXC delisted PEP on 23 December 2026 (#696). An older branch must not bring the trading link back (it nearly did in #686),
// and the withdrawal note stays on every "how to buy" page while MEXC still pays out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const files = p => execFileSync('git', ['ls-files', '--', p], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
test('no page links to PEP trading on MEXC', () => {
  assert.deepEqual(files('docs').filter(f => /\.(html|js|mjs|json|txt|md)$/.test(f) && /mexc\.com\/(\w+\/)?exchange\/PEP/i.test(readFileSync(f, 'utf8'))), []);
});
test('the withdrawal note stands on every buy page', { skip: Date.now() > Date.UTC(2027, 0, 23) }, () => {
  const buy = files('docs').filter(f => /(^|\/)buy\.html$/.test(f)); assert.ok(buy.length >= 9, buy.join());
  for (const f of buy) assert.match(readFileSync(f, 'utf8'), /id="mexc"/, f);
  assert.match(readFileSync('docs/chrome.js', 'utf8'), /buy\.html#mexc/, 'the banner');
});
