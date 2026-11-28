const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: false });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await page.waitForTimeout(1500);
  await page.mouse.click(422, 148); // new game
  await page.waitForTimeout(1200); await page.screenshot({ path: '/tmp/tb_p1.png' });
  await page.waitForTimeout(4500); await page.screenshot({ path: '/tmp/tb_p2.png' });
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(2500); await page.screenshot({ path: '/tmp/tb_p3.png' });
  await page.keyboard.press('Space'); await page.waitForTimeout(1800); await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: '/tmp/tb_p4.png' });
  const st = await page.evaluate(() => { const g = window.__game, w = g.world; return { state: g.state, sol: [w.sol.x / 16, w.sol.y / 16], um: [w.umbra.x / 16, w.umbra.y / 16], deaths: w.deaths, fps: g.fps, scale: g.scale, VW: g.VW, VH: g.VH }; });
  console.log(JSON.stringify(st)); console.log('errors:', errs.slice(0, 6));
  await b.close();
})();
