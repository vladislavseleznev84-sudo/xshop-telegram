const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await page.waitForTimeout(1200);
  await page.mouse.click(422, 148); await page.waitForTimeout(900);
  await page.evaluate(() => { const g = window.__game; g.world.sol.asleep = 0; g.world.umbra.asleep = 0; g.lock = 0; g.story.pending = []; g.story.seq = null; g.subs = []; g.story.cards = []; g.story.openMemory('m2'); });
  await page.waitForTimeout(4500); await page.screenshot({ path: '/tmp/tb_s1.png' });
  await page.evaluate(() => { const g = window.__game; g.story.closeOverlay(); g.story.openMemory('m3'); }); await page.waitForTimeout(6000); await page.screenshot({ path: '/tmp/tb_s2.png' });
  await page.evaluate(() => { const g = window.__game; g.story.closeOverlay(); g.setState('ach'); g.story.openEndingChoice(true); }); await page.waitForTimeout(800); await page.screenshot({ path: '/tmp/tb_s3.png' });
  await page.evaluate(() => { const g = window.__game; g.story.playEnding('true'); }); await page.waitForTimeout(2500); await page.screenshot({ path: '/tmp/tb_s4.png' });
  // hug scene
  await page.evaluate(() => { const g = window.__game; g.story.ov = null; g.setState('play'); g.fade = 0; g.fadeTo = 0; g.story.hug = { t: 0, phase: 0, dur: 2.6, heart: 0 }; });
  await page.waitForTimeout(3800); await page.screenshot({ path: '/tmp/tb_s5.png' });
  console.log('errors:', errs.slice(0, 6)); await b.close();
})();
