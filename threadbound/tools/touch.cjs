const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await page.waitForTimeout(1500);
  await page.touchscreen.tap(422, 177); await page.waitForTimeout(9000);
  await page.screenshot({ path: '/tmp/tb_t1.png' });
  // open pause via top-right button, then settings
  await page.touchscreen.tap(800, 40); await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/tb_t2.png' });
  await page.touchscreen.tap(422, 230); await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/tb_t3.png' });
  console.log('state', await page.evaluate(() => window.__game.state)); console.log('errors:', errs.slice(0, 5)); await b.close();
})();
