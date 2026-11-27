// Browser smoke test for EVERY chapter: loads it, plays a few seconds, teleports to every checkpoint (must respawn alive on solid ground),
// reaches the exit → chapter-complete → next chapter loads; final chapter → ending choice. Also screenshots start/exit.
const { chromium } = require('playwright'); const serve = require('./serve.cjs');
(async () => {
  const srv = await serve(8769); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = []; let fails = 0; const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; };
  await page.goto('http://localhost:8769/'); await wait(1500);
  const N = await ev(() => LEVELS.length); console.log('chapters registered:', N);
  for (let n = 1; n <= N; n++) {
    await ev((n) => { const g = window.__game; g.loadChapter(n, null); g.beginPlay(false); g.fade = 0; g.fadeTo = 0; g.world.sol.asleep = g.world.umbra.asleep = 0; g.lock = 0; g.story.pending = []; g.story.seq = null; }, n);
    await wait(2500); const info = await ev(() => { const g = window.__game, w = g.world; return { name: g.level.name, state: g.state, cps: w.cps.map((c) => c.id), relics: w.relics.length, shards: w.shards.length, ents: g.level.ents.length, deaths: w.deaths, W: w.W, H: w.H }; });
    ok(`ch${n} "${info.name}" loads and runs`, info.state === 'play', JSON.stringify({ cps: info.cps.length, relics: info.relics, shards: info.shards, ents: info.ents, size: info.W + 'x' + info.H }));
    ok(`ch${n} has 3 memories and ≥10 shards`, info.relics === 3 && info.shards >= 10);
    await page.screenshot({ path: `/tmp/chap${n}_start.png` });
    // every checkpoint respawn
    const bad = await ev(async (n) => { const g = window.__game, w = g.world, out = []; for (const k of w.cps) { w.cpPos = { x: k.x * 16 + 8, y: (k.y + 1) * 16, id: k.id }; w.respawnAll(false); for (let i = 0; i < 90; i++) w.step(1 / 60, { moveX: 0, moveY: 0, jumpPressed: false, jumpHeld: false, interactPressed: false, interactHeld: false, abilityPressed: false, swapPressed: false, followPressed: false }); const dead = w.chars.some((c) => c.dead || !c.ground || w.inSolid(c, w.solidRects(c))) || w.respawnT > 0; if (dead) out.push(k.id); w.events.length = 0; } return out; }, n);
    ok(`ch${n} every checkpoint respawns safely`, bad.length === 0, bad.length ? 'bad cp ids: ' + bad.join(',') : '');
    // exit
    await ev(() => { const g = window.__game, w = g.world; w.cpPos = { x: 0, y: 0, id: 0, start: true }; const e = w.exit; w.sol.x = e.x * 16 + 2; w.sol.y = e.y * 16 - 3; w.umbra.x = e.x * 16 + 12; w.umbra.y = e.y * 16 - 3; w.sol.vy = w.umbra.vy = 0; g.snapCam(); });
    await wait(1500); ok(`ch${n} reaching the exit wins`, (await ev(() => window.__game.state)) === 'win'); await page.screenshot({ path: `/tmp/chap${n}_exit.png` });
    await wait(12500); const st = await ev(() => window.__game.state); ok(`ch${n} chapter-complete screen`, st === 'win2', st);
    if (n < N) { await ev(() => window.__game.nextChapter()); await wait(1800); const c2 = await ev(() => ({ ch: window.__game.chapter, st: window.__game.state })); ok(`ch${n} → next chapter starts`, c2.ch === n + 1 && c2.st === 'play', JSON.stringify(c2)); }
    else { await ev(() => window.__game.finishGame()); await wait(600); ok('last chapter → ending choice', await ev(() => window.__game.story.ov && window.__game.story.ov.kind === 'choice')); }
  }
  console.log('errors:', errs.slice(0, 8)); console.log(fails ? fails + ' FAILED' : 'CHAPTERS E2E ALL PASS'); await b.close(); srv.close();
})();
