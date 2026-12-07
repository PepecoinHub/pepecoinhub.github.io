import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../docs/pep-market.js', import.meta.url), 'utf8'), ctx);
const { compute } = ctx.window.PepMarket;
const base = { schema: 1, updated_at: '2026-12-07T00:00:00Z', price: 0.0001, supply: 105e9, low_24h: 0.00008, high_24h: 0.00012,
  volume_24h: 51234, rank: 1500, atl: 0.00001, atl_date: '2024-05-01T00:00:00Z',
  change: { '1h': 0.5, '24h': -2, '7d': null, '14d': 0, '30d': 10, '1y': -50 },
  exchanges: [{ name: 'MEXC', volume: 40000, share: 80 }, { name: '<b>x</b>', volume: 10000, share: 20 }] };
test('range marker, missing periods and escaped exchange names', () => {
  const r = compute(base, 'en');
  assert.equal(r.pos, 50);
  assert.equal(r.text['p-7d'], '–'); assert.equal(r.text['m-7d'], '–');
  assert.equal(r.cls['p-24h'], 'down');
  assert.ok(!r.ex.includes('<b>x</b>') && r.ex.includes('&lt;b&gt;x&lt;/b&gt;'));
});
test('market cap changes add the supply mined during the period', () => {
  const r = compute(base, 'en');
  // a year ago there were 105e9 - 5.256e9 PEP, so a flat price still means a bigger market cap
  const flat = compute({ ...base, change: { '1y': 0 } }, 'en');
  assert.equal(flat.text['m-1y'], '+5.27%');
  assert.equal(r.cls['m-1y'], 'down');
});
test('every page language has its own words and an unknown one falls back to English', () => {
  assert.match(compute(base, 'pl').text.status, /^Dane z/);
  assert.match(compute(base, 'zh-Hans').text.status, /^数据时间/);
  assert.match(compute(base, 'xx').text.status, /^Figures from/);
  assert.match(compute({ ...base, exchanges: [] }, 'en').ex, /could not be loaded/);
});
