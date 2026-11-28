const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => { const srv = await serve(8773); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); let fails = 0; const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; }; const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('http://localhost:8773/'); await wait(1200); await ev(() => { const g = window.__game; g.newGame(); });
  await wait(600); await ev(() => { const g = window.__game, w = g.world; g.story.skipIntro(); g.lock = 0; w.shardsGot.add('s1'); w.save.shards = ['s1']; const e = w.exit; w.sol.x = e.x * 16 + 2; w.sol.y = e.y * 16 - 3; w.umbra.x = e.x * 16 + 12; w.umbra.y = e.y * 16 - 3; });
  await wait(14000); ok('chapter 1 cleared → complete screen', (await ev(() => window.__game.state)) === 'win2');
  await page.reload(); await wait(1500);
  const s = await ev(() => ({ has: window.__game.hasSave, ch: window.__game.saved && window.__game.saved.chapter, done: Object.keys(window.__game.chaptersDone || {}) }));
  ok('after reload: save points to chapter 2', s.has && s.ch === 2 && s.done.includes('1'), JSON.stringify(s));
  await ev(() => window.__game.continueGame()); await wait(2500);
  const c = await ev(() => ({ ch: window.__game.chapter, st: window.__game.state, cp: window.__game.world.cpPos.id, seq: window.__game.story.seq && window.__game.story.seq.id, ach: [...window.__game.ach].includes('clear') }));
  ok('Continue starts chapter 2 fresh with its intro', c.ch === 2 && c.st === 'play' && c.cp === 0, JSON.stringify(c));
  ok('chapter-1 achievement kept', c.ach);
  // chapter select shows chapter 2 unlocked, chapter 3 locked
  const unl = await ev(() => [1, 2, 3, 4, 5].map((n) => window.__game.chapterUnlocked(n)));
  ok('chapter select unlock states', JSON.stringify(unl) === JSON.stringify([true, true, false, false, false]), JSON.stringify(unl));
  console.log('errors', errs); console.log(fails ? fails + ' FAILED' : 'CONTINUE ALL PASS'); await b.close(); srv.close(); })();
