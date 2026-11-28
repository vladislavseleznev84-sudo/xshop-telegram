const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => {
  const srv = await serve(8772); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  let fails = 0; const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto('http://localhost:8772/'); await page.waitForTimeout(1500);
  const N = await page.evaluate(() => LEVELS.length); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (let n = 1; n <= N; n++) {
    await page.evaluate((n) => { const g = window.__game; g.loadChapter(n, null); g.beginPlay(false); g.fade = 0; g.fadeTo = 0; g.world.sol.asleep = g.world.umbra.asleep = 0; g.lock = 0; g.story.pending = []; g.story.seq = null; g.lowFx = false; g._slow = 0; }, n);
    const cps = await page.evaluate(() => window.__game.world.cps.map((c) => [c.x, c.y + 1])); const picks = [cps[Math.floor(cps.length * 0.25)], cps[Math.floor(cps.length * 0.6)], cps[cps.length - 1]]; const out = [];
    for (const [x, y] of picks) { await page.evaluate(([x, y]) => { const g = window.__game, w = g.world; w.sol.x = x * 16; w.sol.y = y * 16 - 11; w.umbra.x = x * 16 + 12; w.umbra.y = y * 16 - 11; w.sol.vy = w.umbra.vy = 0; g.snapCam(); g.rope.ready = false; }, [x, y]); await page.waitForTimeout(2600); out.push(await page.evaluate(() => window.__game.fps)); }
    const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1));
    const okf = Math.min(...out) >= 24; if (!okf) fails++; console.log((okf ? 'PASS' : 'FAIL') + ` ch${n} fps@4xCPU ${out.join('/')}  heap ${mem}MB`);
  }
  console.log('errors', errs.slice(0, 4)); console.log(fails ? fails + ' FAILED' : 'PERF OK'); await b.close(); srv.close();
})();
