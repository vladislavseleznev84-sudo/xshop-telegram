// Screenshot set for the report (iPhone 14 landscape size, real gameplay states)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const out = process.argv[2]; const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms); const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
  await page.goto('file://' + process.cwd() + '/dist/index.html'); await wait(1800); await shot('01_menu');
  await page.touchscreen.tap(422, 177); await wait(7400); await shot('02_intro');
  const place = (sx, sy, ux, uy, extra) => ev(([sx, sy, ux, uy, extra]) => { const g = window.__game, w = g.world; g.story.pending = []; g.story.seq = null; g.story.hug = null; w.script = null; g.lock = 0; w.sol.asleep = w.umbra.asleep = 0; g.subs = []; g.story.cards = []; g.toasts = [];
    w.sol.x = sx * 16; w.sol.y = sy * 16 - 11; w.umbra.x = ux * 16; w.umbra.y = uy * 16 - 11; w.sol.vx = w.sol.vy = w.umbra.vx = w.umbra.vy = 0; if (extra) (new Function('g', 'w', extra))(g, w); g.snapCam(); g.rope.ready = false; }, [sx, sy, ux, uy, extra]);
  // hoist: Sol on the ledge reels Umbra up
  await place(36.5, 147, 33, 150, 'w.follow=false'); await wait(300); await ev(() => { window.__hold = setInterval(() => { TBInput._keys && 0; }, 1000); });
  await page.keyboard.down('e'); await wait(1100); await shot('03_hoist'); await page.keyboard.up('e'); await wait(600);
  // lantern hall: pulse
  await place(30, 113, 28, 113, 'w.follow=true'); await wait(400); await page.keyboard.press('q'); await wait(350); await shot('04_pulse_ghost_stairs');
  await place(36, 113, 34, 113, "w.lanterns.forEach(l=>{if(l.ch==='lamps6')l.lit=true})"); await wait(1500); await shot('05_lantern_hall_lit');
  // shadow gate
  await place(54, 113, 55, 113, 'w.active=1'); await wait(300); await page.keyboard.press('q'); await wait(500); await page.keyboard.down('ArrowRight'); await wait(450); await page.keyboard.up('ArrowRight'); await shot('06_shadow_gate');
  // lift ride
  await place(46, 113, 47.2, 113, "w.active=0;w.levers.forEach(l=>{if(l.ch==='lift7')l.on=true}); w.sol.gref=w.lifts[0]; w.umbra.gref=w.lifts[0]"); await wait(4500); await shot('07_lift');
  // crumbling bridge
  await place(25, 89, 23.5, 89, 'w.active=0;w.follow=true'); await page.keyboard.down('ArrowRight'); await wait(650); await shot('08_crumbling_bridge'); await page.keyboard.up('ArrowRight'); await wait(2500);
  // gate of light
  await place(30, 75, 28, 75, "w.lanterns.forEach(l=>{if(l.ch==='lamps9')l.lit=true})"); await wait(2600); await shot('09_gate_of_light');
  // upper shaft near exit
  await place(57.5, 19, 54, 21, ''); await wait(800); await shot('10_light_shaft');
  // memory vignette
  await ev(() => { const g = window.__game; g.story.openMemory('m1'); }); await wait(3500); await shot('11_memory'); await ev(() => window.__game.story.closeOverlay());
  // win + hug
  await place(57, 15, 58.2, 15, ''); await wait(6200); await shot('12_finale_hug'); await wait(5500); await shot('13_chapter_complete');
  console.log('errors', errs); await b.close();
})();
