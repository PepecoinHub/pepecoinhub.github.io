// LEAVE THIS RUN? answers to one button (owner, 2026-12-22): A stays, B or MENU goes, by keyboard and by a tap on the
// console's own buttons behind the window; the arrows still choose. All nine games share it. Local Chromium.
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync(path.join(__dirname, '../docs/pepboy/index.html'));
const server = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const phone of [false, true]) {
      const page = await browser.newPage({ viewport: phone ? { width: 390, height: 780 } : { width: 700, height: 900 }, hasTouch: phone, isMobile: phone }), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://127.0.0.1:' + server.address().port + '/?season=nye'); await page.waitForTimeout(300);
      const scene = () => page.evaluate('scene'), open = () => page.evaluate('document.getElementById("exit").open');
      const ask = async id => { await page.evaluate(`load(${id});start()`); await page.keyboard.press('Escape'); assert.equal(await open(), true); assert.equal(await scene(), 'paused'); };
      const tap = async sel => { const b = await page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width * .8, r.y + r.height * .8]; }, sel); await (phone ? page.touchscreen.tap(...b) : page.mouse.click(...b)); };
      for (const id of [1, 2, 3, 4, 5, 6, 10000, 10001, 10002]) {
        await ask(id); await page.keyboard.press('Escape'); assert.equal(await open(), true, 'a double press does not end the run'); await page.waitForTimeout(280);
        await page.keyboard.press('z'); assert.deepEqual([await open(), await scene()], [false, 'menu'], 'B leaves ' + id);
      }
      await ask(1); await page.waitForTimeout(280); await page.keyboard.press('x'); assert.deepEqual([await open(), await scene()], [false, 'play']);
      await ask(1); await page.waitForTimeout(280); await page.keyboard.press('Enter'); assert.equal(await scene(), 'play');
      await ask(1); await page.waitForTimeout(280); await page.keyboard.press('Escape'); assert.equal(await scene(), 'menu');
      await ask(1); await page.waitForTimeout(280); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); assert.equal(await scene(), 'menu');
      await ask(10000); await page.waitForTimeout(280); if (process.env.SHOTS && !phone) await page.screenshot({ path: process.env.SHOTS + '/exit.png' });
      await tap('#A'); assert.equal(await scene(), 'play', 'tap on A stays');
      await ask(10000); await page.waitForTimeout(280); await tap('#B'); assert.equal(await scene(), 'menu', 'tap on B leaves');
      await ask(10000); await page.waitForTimeout(280); await page.locator('#leave').click(); assert.equal(await scene(), 'menu');
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('PASS: leaving a run with one button in all nine games, keyboard and touch.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
