const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => { const srv = await serve(8774); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); let fails = 0; const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; }; const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('http://localhost:8774/'); await wait(1200); await ev(() => { const g = window.__game; g.newGame(); }); await wait(700);
  // stand in the shadow-gate room (C7) with all lamps lit, door open
  await ev(() => { const g = window.__game, w = g.world; g.story.skipIntro(); g.story.pending = []; g.story.seq = null; g.subs = []; g.lock = 0; w.lanterns.forEach((l) => { if (l.ch === 'lamps6') l.lit = true; }); w.cpPos = { x: 53 * 16 + 8, y: 113 * 16, id: 5 }; w.sol.x = 53 * 16; w.sol.y = 113 * 16 - 11; w.umbra.x = 54.2 * 16; w.umbra.y = 113 * 16 - 11; w.sol.vx = w.umbra.vx = 0; g.snapCam(); g.toasts = []; g._idle = 0; });
  await wait(1200);
  const glow0 = await ev(() => TBInput.hintGlow); ok('bulb is calm at first', glow0 < 0.05, 'glow=' + glow0.toFixed(2));
  // simulate being stuck for 40 s
  await ev(() => { window.__game._idle = 36; }); await wait(1500); const glow1 = await ev(() => TBInput.hintGlow); ok('bulb glows when the player seems stuck', glow1 > 0.5, 'glow=' + glow1.toFixed(2));
  await page.screenshot({ path: '/tmp/hint_0_glow.png' });
  const bulb = await ev(() => [TBInput.hintX, TBInput.hintY]);
  for (let tier = 1; tier <= 3; tier++) { await page.touchscreen.tap(bulb[0], bulb[1]); await wait(700); const hv = await ev(() => { const h = window.__game.hintOv; return h && { tier: h.tier, text: h.text.slice(0, 50), target: h.target, who: h.who }; }); ok('tap ' + tier + ' → hint level ' + tier, hv && hv.tier === tier, JSON.stringify(hv)); await page.screenshot({ path: `/tmp/hint_${tier}.png` }); }
  // after tier 3 with Sol active the swap button should be highlighted (wrong hero)
  ok('tier 3 names the hero to play', await ev(() => window.__game.hintOv.who === 'umbra'));
  // progress resets the idle timer
  await ev(() => { window.__game.world.ch.lift7 = false; window.__game.world.levers.find((l) => l.ch === 'lift7').on = true; }); await wait(300);
  ok('progress (lever pulled) resets idle', await ev(() => window.__game._idle < 1));
  // generic fallback in another chapter: arrow to the next checkpoint
  await ev(() => { const g = window.__game; g.loadChapter(2, null); g.beginPlay(false); g.fade = 0; g.fadeTo = 0; g.lock = 0; g.world.sol.asleep = g.world.umbra.asleep = 0; });
  await wait(800); const r2 = await ev(() => window.__game.resolveHint()); ok('chapter 2 fallback hint has text and an arrow target', !!r2.text && !!r2.target, JSON.stringify(r2).slice(0, 120));
  console.log('errors', errs); console.log(fails ? fails + ' FAILED' : 'HINTS ALL PASS'); await b.close(); srv.close(); })();
