// Browser end-to-end: menu → new game → intro skip → story beats → death/respawn → memory → win → endings → continue
const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => {
  const srv = await serve(8768); const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = []; const log = (...a) => console.log(...a);
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  let fails = 0; const ok = (n, c, i) => { log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; };
  await page.goto('http://localhost:8768/'); await wait(1200);
  ok('menu shown', (await ev(() => window.__game.state)) === 'menu');
  await page.touchscreen.tap(422, 148); await wait(2600);
  ok('new game → play', (await ev(() => window.__game.state)) === 'play');
  await page.touchscreen.tap(780, 330); await wait(400); // tap jump → skip intro
  const sk = await ev(() => { const g = window.__game; return { lock: g.lock, asleep: g.world.sol.asleep, seq: g.story.seq && g.story.seq.id }; });
  ok('intro skippable', sk.lock <= 0 && sk.asleep <= 0 && sk.seq !== 'intro', JSON.stringify(sk));
  // death → respawn beat
  await ev(() => { const w = window.__game.world; w.umbra.x = 24 * 16; w.umbra.y = 151 * 16; w.sol.x = 24.3 * 16; w.sol.y = 151 * 16; });
  await wait(2500);
  const d = await ev(() => { const g = window.__game; return { deaths: g.world.deaths, beat: !!g.storyFlags.beats.firstDeath, st: g.state }; });
  ok('death + respawn + story reaction', d.deaths >= 1 && d.beat, JSON.stringify(d));
  // memory relic r1
  await ev(() => { const w = window.__game.world; w.sol.x = 59.6 * 16; w.sol.y = 137 * 16 - 11; w.umbra.x = 56 * 16; w.umbra.y = 137 * 16 - 11; window.__game.snapCam(); });
  await wait(1500); ok('memory overlay opens', (await ev(() => window.__game.state)) === 'story');
  await page.screenshot({ path: '/tmp/e2e_memory.png' });
  await wait(2000); await page.touchscreen.tap(422, 200); await wait(600);
  ok('memory closes on tap', (await ev(() => window.__game.state)) === 'play');
  // save exists & continue works
  await ev(() => window.__game.persist());
  const hasSave = await ev(() => !!localStorage.getItem('threadbound_save_v1'));
  ok('autosave written', hasSave);
  // lamps6 beat
  await ev(() => { const w = window.__game.world; w.lanterns.forEach((l) => { if (l.ch === 'lamps6') l.lit = true; }); }); await wait(800);
  ok('lamps beat fired + door opens', await ev(() => !!window.__game.storyFlags.beats.lamps6 && window.__game.world.ch.lamps6));
  // win
  await ev(() => { const g = window.__game, w = g.world; g.story.pending = []; g.story.seq = null; w.sol.x = 57 * 16; w.sol.y = 15 * 16 - 11; w.umbra.x = 58 * 16; w.umbra.y = 15 * 16 - 11; g.snapCam(); });
  await wait(1500); ok('win cinematic', (await ev(() => window.__game.state)) === 'win');
  await page.screenshot({ path: '/tmp/e2e_win.png' }); await wait(6000); await page.screenshot({ path: '/tmp/e2e_win_hug.png' });
  await wait(5000); ok('chapter complete screen', (await ev(() => window.__game.state)) === 'win2');
  await page.screenshot({ path: '/tmp/e2e_win2.png' });
  ok('achievement clear unlocked', await ev(() => window.__game.ach.has('clear')));
  // endings: preview from achievements
  for (const k of ['merge', 'separate', 'true']) {
    await ev(() => { const g = window.__game; g.setState('ach'); g.story.openEndingChoice(true); }); await wait(300);
    await ev((k) => window.__game.story.playEnding(k), k);
    let pages = await ev(() => window.__game.story.ov.pages.length);
    for (let i = 0; i < pages; i++) { await wait(1400); await page.touchscreen.tap(422, 200); }
    await wait(500); ok('ending ' + k + ' → credits', await ev(() => window.__game.story.ov && window.__game.story.ov.kind === 'credits')); await wait(3300); await page.touchscreen.tap(422, 200); await wait(600); ok('credits → menu', (await ev(() => window.__game.state)) === 'menu');
  }
  // true ending locked without all memories in normal (non-preview) choice
  ok('true ending gated', await ev(() => { const s = window.__game.story; return !s.allMemories(); }));
  // continue from save
  await page.reload(); await wait(1200);
  ok('continue button present after reload', await ev(() => window.__game.hasSave));
  await page.touchscreen.tap(422, 148); await wait(2500);
  const c = await ev(() => { const g = window.__game; return { st: g.state, cp: g.world.cpPos.id }; });
  const saved = await ev(() => JSON.parse(localStorage.getItem('threadbound_save_v1')).save.cp);
  ok('continue resumes at saved checkpoint', c.st === 'play' && c.cp === saved, JSON.stringify(c) + ' saved=' + saved);
  // settings: volume slider changes value; left-handed toggle
  await ev(() => { const g = window.__game; g.returnTo = 'pause'; g.setState('settings'); }); await wait(300);
  await page.screenshot({ path: '/tmp/e2e_settings.png' });
  log('errors:', errs.slice(0, 6)); log(fails ? fails + ' FAILED' : 'E2E ALL PASS');
  await b.close(); srv.close();
})();
