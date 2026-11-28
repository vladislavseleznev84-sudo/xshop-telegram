// screenshots of menu/album/cosmetics/win2 for visual review
const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => { const srv = await serve(8776); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('http://localhost:8776/'); await wait(1500);
  await ev(() => { const g = window.__game; g.hasSave = true; g.chaptersDone = { 1: { shards: 12, shardsMax: 13, relics: 3, deaths: 2, time: 400 }, 2: { shards: 9, shardsMax: 14, relics: 1, deaths: 5, time: 600 } }; g.storyFlags.mem = { m1: 1, m2: 1, m3: 1, m4: 1, m7: 1 }; g.settings.cosm = { sol: 3, umbra: 4, trail: 1 }; });
  await wait(400); await page.screenshot({ path: '/tmp/scr_menu.png' });
  await ev(() => { const g = window.__game; g.returnTo = 'menu'; g.setState('album'); }); await wait(500); await page.screenshot({ path: '/tmp/scr_album.png' });
  await ev(() => { const g = window.__game; g.setState('cosm'); }); await wait(500); await page.screenshot({ path: '/tmp/scr_cosm.png' });
  await ev(() => { const g = window.__game; g.setState('chapters'); }); await wait(500); await page.screenshot({ path: '/tmp/scr_chapters.png' });
  console.log('errors', errs); await b.close(); srv.close(); })();
