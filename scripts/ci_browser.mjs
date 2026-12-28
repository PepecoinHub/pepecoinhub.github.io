// Runs one part of the browser tests: node scripts/ci_browser.mjs 1/4 (tests/browser-tests.txt is the list).
// Longest first, always to the machine with the least work, so the parts end at about the same time. A test that fails gets one
// more try alone, with nothing running next to it: a real mistake fails twice, a machine that was too slow for a moment does not.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cpus } from 'node:os';

export function share(list, parts) {
  const out = Array.from({ length: parts }, () => ({ load: 0, tests: [] }));
  [...list].sort((a, b) => b.s - a.s || (a.f < b.f ? -1 : 1)).forEach(t => { const p = out.reduce((m, x) => (x.load < m.load ? x : m)); p.load += t.s; p.tests.push(t); });
  return out;
}
export const read = text => text.split('\n').filter(l => /^\d/.test(l)).map(l => { const [s, f, kind] = l.trim().split(/\s+/); return { s: +s, f, full: kind === 'full' }; });

function run({ f, full }) {
  const env = { ...process.env }; if (!full) delete env.HAZE_CHROMIUM;
  return new Promise(done => {
    const t0 = Date.now(), c = spawn('node', [f], { env }); let out = '';
    c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
    const kill = setTimeout(() => { out += '\nstopped after 8 minutes'; c.kill('SIGKILL'); }, 480000);
    c.on('close', code => { clearTimeout(kill); done({ ok: code === 0, out, s: Math.round((Date.now() - t0) / 1000) }); });
  });
}
if (import.meta.url === 'file://' + process.argv[1] || process.argv[1]?.endsWith('ci_browser.mjs')) {
  const [part, parts] = process.argv[2].split('/').map(Number), all = read(readFileSync('tests/browser-tests.txt', 'utf8')), only = process.env.ONLY;
  for (const t of all) if (!existsSync(t.f)) { console.log('::error::not found: ' + t.f); process.exit(1); }
  const todo = share(only ? all.filter(t => t.f.includes(only)) : all, parts)[part - 1].tests, queue = [...todo], again = [];
  const worker = async () => { for (let t; (t = queue.shift());) { const r = await run(t); console.log((r.ok ? 'ok    ' : 'AGAIN ') + r.s + ' s  ' + t.f); if (!r.ok) { console.log(r.out.slice(-3000)); again.push(t); } } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(3, cpus().length - 1)) }, worker));
  let bad = 0;
  for (const t of again) { const r = await run(t); console.log((r.ok ? '::warning::passed the second time: ' : '::error::FAILED twice: ') + t.f); if (!r.ok) { console.log(r.out.slice(-6000)); bad++; } }
  console.log(todo.length + ' tests, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
}
