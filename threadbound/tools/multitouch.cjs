const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = []; let fails = 0;
  page.on('pageerror', (e) => errs.push(e.message)); const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; };
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await wait(1200);
  await touch('touchStart', [[422, 148, 1]]); await touch('touchEnd', []); await wait(2400);
  await ev(() => { const g = window.__game; g.story.skipIntro(); g.lock = 0; });
  const btn = await ev(() => ({ jx: TBInput.bx[0], jy: TBInput.by[0], ix: TBInput.bx[1], iy: TBInput.by[1] }));
  const x0 = await ev(() => window.__game.world.sol.x);
  // left thumb: joystick drag right and hold
  await touch('touchStart', [[110, 300, 1]]); await touch('touchMove', [[175, 300, 1]]); await wait(700);
  const x1 = await ev(() => window.__game.world.sol.x); ok('joystick moves Sol right', x1 - x0 > 30, (x1 - x0).toFixed(0) + 'px');
  // right thumb taps jump while the left keeps holding
  await touch('touchMove', [[175, 300, 1], [btn.jx, btn.jy, 2]]); await touch('touchStart', [[175, 300, 1], [btn.jx, btn.jy, 2]]); await wait(120);
  const vy = await ev(() => ({ vy: window.__game.world.sol.vy, g: window.__game.world.sol.ground, mx: TBInput.moveX }));
  ok('jump while holding stick (multitouch)', vy.vy < -50 || !vy.g, JSON.stringify(vy));
  ok('stick still held during jump', vy.mx > 0.5, 'moveX=' + vy.mx.toFixed(2));
  await touch('touchEnd', [[175, 300, 1]]); await wait(400); await touch('touchEnd', []); await wait(200);
  ok('release clears stick', (await ev(() => TBInput.moveX)) === 0);
  // hold interact = reel (thread shortens)
  await ev(() => { const w = window.__game.world; w.L = 112; });
  await touch('touchStart', [[btn.ix, btn.iy, 3]]); await wait(600);
  ok('hold interact reels the thread', (await ev(() => window.__game.world.L)) < 100); await touch('touchEnd', []); await wait(200);
  // left-handed: jump button moves to left half
  await ev(() => { TBInput.settings.leftHanded = true; TBInput.relayout(); }); await wait(100);
  ok('left-handed puts jump on the left', (await ev(() => TBInput.bx[0])) < 422);
  await ev(() => { TBInput.settings.leftHanded = false; TBInput.relayout(); });
  // horizontal scroll check
  ok('no horizontal page scroll', await ev(() => document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth));
  // performance with 4x CPU throttle in the busiest areas
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const [name, tx, ty] of [['mine', 30, 113], ['lift', 52, 100], ['top', 56, 30]]) {
    await ev(([tx, ty]) => { const g = window.__game, w = g.world; w.sol.x = tx * 16; w.sol.y = ty * 16 - 11; w.umbra.x = tx * 16 + 12; w.umbra.y = ty * 16 - 11; g.snapCam(); }, [tx, ty]);
    await wait(2500); const fps = await ev(() => window.__game.fps); ok('fps ' + name + ' (4x slower CPU, software render)', fps >= 28, fps + ' fps');
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.screenshot({ path: '/tmp/mt_play.png' });
  console.log('errors:', errs.slice(0, 5)); console.log(fails ? fails + ' FAILED' : 'MULTITOUCH ALL PASS'); await b.close();
})();
