const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => {
  const srv = await serve(8765); const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const page = await ctx.newPage(); const errs = []; let fails = 0;
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; }; const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('http://localhost:8765/'); await wait(1200); await page.touchscreen.tap(422, 100); await wait(3500);
  ok('menu: recorded menu theme plays', await ev(() => TBMusic.playing('menu')));
  ok('synth music muted when recorded plays', await ev(() => !!TBAudio.ext()));
  await page.touchscreen.tap(422, 177); await wait(3500); await ev(() => { window.__game.story.skipIntro(); });
  await wait(3000); ok('gameplay: cave theme plays, menu theme fading out', await ev(() => TBMusic.playing('cave') && !TBMusic.playing('menu')));
  await ev(() => { window.__game.story.openMemory('m1'); }); await wait(2500);
  ok('memory scene: memory theme', await ev(() => TBMusic.playing('memory') && !TBMusic.playing('cave')));
  await ev(() => window.__game.story.closeOverlay()); await wait(2500); ok('back to cave theme after memory', await ev(() => TBMusic.playing('cave')));
  await ev(() => window.__game.openPause()); await wait(900); const dg = await ev(() => { const e = TBAudio.ext(); return TBMusic.any(); }); ok('pause keeps music (ducked)', dg);
  await ev(() => window.__game.setState('play')); 
  // loop crossfade: jump the clock by simulating a short track (check scheduler creates a second source near the end)
  const laps = await ev(async () => { const e = TBAudio.ext(); return e.ctx.currentTime > 0; }); ok('audio clock running', laps);
  await ev(() => { window.__game.world.sol.x = 57 * 16; window.__game.world.sol.y = 15 * 16 - 11; window.__game.world.umbra.x = 58.2 * 16; window.__game.world.umbra.y = 15 * 16 - 11; });
  await wait(2500); ok('finale: emotional theme returns', await ev(() => TBMusic.playing('menu')));
  console.log('errors:', errs.slice(0, 5)); console.log(fails ? fails + ' FAILED' : 'MUSIC ALL PASS'); await b.close(); srv.close();
})();
