// Shared links in Chromium: /play/<game>/?<id> lands in the game with the id, a wrong id never travels further, Back is not trapped.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs'), ID = '0b9f7c52-1111-4222-8333-444455556666';
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x').pathname;
  if (u === '/count.js') { res.setHeader('Content-Type', 'text/javascript'); return res.end(); }
  if (!u.startsWith('/play/')) { res.setHeader('Content-Type', 'text/html'); return res.end('<title>landed</title>'); }   // where a link lands is what counts here
  let f = path.join(root, u); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); res.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const go = async (from, to) => { await page.goto(base + '/start'); await page.goto(base + '/play/' + from).catch(() => {}); await page.waitForFunction(() => document.title === 'landed'); assert.equal(page.url(), base + to, from); };
    for (const [from, to] of [
      ['pepe-bros/?0123456789ab', '/meme/#bros=0123456789ab'], ['pepe-bros/', '/pepboy/'],
      ['curling/?' + ID, '/meme/#curling=' + ID], ['curling/', '/meme/#curling'], ['golf/?' + ID, '/meme/#golf=' + ID], ['golf/?' + ID + '&fbclid=abc', '/meme/#golf=' + ID],
      ['pond-king/', '/meme/#king'], ['pond-king/?x', '/meme/#king'], ['frogageddon/?ABCDEF', '/meme/#frog=ABCDEF'], ['frogageddon/', '/meme/'],
      ['pepe-guesser/?41-4875', '/meme/?ref=wp#wp=41-4875'], ['pepe-guesser/', '/meme/#wp'], ['gazette/?17', '/meme/#gazette=17'], ['gazette/', '/meme/#gazette'],
      ['table/?AB12C', '/games/table.html?t=AB12C'], ['table/', '/games/'], ['pepaint/?PEP42', '/games/room.html?r=PEP42'], ['pepaint/', '/games/pepaint.html'],
      ['pepe-bros/?javascript:alert(1)', '/pepboy/'], ['golf/?https://evil.com', '/meme/#golf'], ['table/?AB/../../x', '/games/'], ['pepe-bros/?0123456789abc', '/pepboy/']]) await go(from, to);
    await page.goBack(); assert.equal(page.url(), base + '/start', 'Back leaves, it does not bounce');
    console.log('PASS shared links land in their games');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
