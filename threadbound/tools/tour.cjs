const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await page.waitForTimeout(1200);
  await page.mouse.click(422, 148); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = window.__game; g.world.sol.asleep = 0; g.world.umbra.asleep = 0; g.lock = 0; g.story.pending = []; g.story.seq = null; g.subs = []; g.cards = []; g.story.cards = []; });
  const spots = JSON.parse(process.argv[2] || '[]'); const chap = +process.argv[3] || 1;
  if (chap !== 1) await page.evaluate((n) => { const g = window.__game; g.loadChapter(n, null); g.beginPlay(false); g.world.sol.asleep = g.world.umbra.asleep = 0; g.lock = 0; g.fade = 0; g.fadeTo = 0; }, chap);
  for (const [name, tx, ty] of spots) {
    await page.evaluate(([tx, ty]) => { const g = window.__game, w = g.world; w.script = null; w.sol.x = tx * 16; w.sol.y = ty * 16 - 11; w.umbra.x = tx * 16 + 14; w.umbra.y = ty * 16 - 11; w.sol.vx = w.sol.vy = w.umbra.vx = w.umbra.vy = 0; g.snapCam(); g.rope.ready = false; g.fade = 0; g.fadeTo = 0; g.subs = []; g.story.cards = []; }, [tx, ty]);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `/tmp/tour_${chap === 1 ? '' : 'ch' + chap + '_'}${name}.png` });
  }
  console.log('errors:', errs.slice(0, 5)); await b.close();
})();
