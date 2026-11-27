// Unit tests for chapter mechanics on a synthetic level
const { C, World, TS, mkInp, run, fmt } = require('./sim.cjs');
function mk(fn, W = 40, H = 30) {
  const tiles = new Uint8Array(W * H); const ents = [];
  const fill = (x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) tiles[y * W + x] = v; };
  fill(0, 0, W - 1, 0, 1); fill(0, H - 1, W - 1, H - 1, 1); fill(0, 0, 0, H - 1, 1); fill(W - 1, 0, W - 1, H - 1, 1); fill(1, 25, W - 2, H - 2, 1); // floor at row 25
  const api = { fill, E: (o) => ents.push(o), tiles };
  fn(api);
  const lv = { id: 99, W, H, tiles, ents, start: { sol: { x: 3 * 16, y: 24 * 16 }, umbra: { x: 5 * 16, y: 24 * 16 } }, name: 't', biome: 'cave', zoneSet: 'cave', startRow: 24 };
  const w = new World(lv); w.sol.asleep = w.umbra.asleep = 0; w.follow = false; return w;
}
const place = (c, tx, ty, off = 0) => { c.x = tx * TS + off; c.y = ty * TS - c.h; c.vx = c.vy = 0; c.ground = true; };
let fail = 0; const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fail++; };
// spring
{ const w = mk(({ E }) => E({ t: 'spring', x: 10, y: 24, power: 400 })); place(w.sol, 8, 25); place(w.umbra, 9, 25); let top = 1e9; w.active = 0; for (let i = 0; i < 120; i++) { w.step(1 / 60, mkInp(i === 5 ? { moveX: 1 } : { moveX: i > 5 && i < 40 ? 1 : 0 })); top = Math.min(top, w.sol.y); }
  ok('spring launches high', (25 * TS - 11 - top) > 70, 'rise=' + (25 * TS - 11 - top).toFixed(0) + 'px'); }
// auto mover carries rider
{ const w = mk(({ E }) => E({ t: 'lift', auto: true, x: 10, y: 20, w: 4, x2: 18, y2: 20, speed: 40, pause: 0.5 })); place(w.sol, 11, 20, 4); place(w.umbra, 12, 20, 4); w.sol.gref = w.umbra.gref = w.lifts[0]; run(w, 4); ok('mover carries rider', w.sol.x / TS > 14 && w.sol.ground, fmt(w.sol)); }
// wind
{ const w = mk(({ E }) => E({ t: 'wind', x: 5, y: 15, w: 20, h: 10, fx: 300, fy: 0 })); place(w.sol, 8, 25); place(w.umbra, 10, 25); run(w, 1.5); ok('wind pushes', w.sol.x / TS > 9.6, fmt(w.sol)); }
// saw
{ const w = mk(({ E }) => E({ t: 'saw', x: 10, y: 24, x2: 16, y2: 24, speed: 30, r: 7 })); place(w.sol, 10, 25); w.sol.x = 10 * TS + 4; run(w, 1); ok('saw kills', w.deaths >= 1); }
// press
{ const w = mk(({ E }) => E({ t: 'press', x: 10, y: 20, w: 2, h: 1, drop: 4, period: 2, phase: 0 })); place(w.sol, 10, 25); w.sol.x = 10 * TS + 8; let died = 0; for (let i = 0; i < 240; i++) { w.step(1 / 60, mkInp({})); if (w.deaths > died) died = w.deaths; } ok('press kills when it slams', died >= 1); }
// sensor + thread -> door
{ const w = mk(({ E }) => { E({ t: 'sensor', x: 10, y: 22, w: 1, h: 3, ch: 'snx' }); E({ t: 'door', x: 20, y: 22, w: 1, h: 3, ch: 'snx' }); }); place(w.sol, 7, 25); place(w.umbra, 13, 25); run(w, 1.0); ok('thread through sensor opens door', w.ch.snx && w.doors[0].open > 0.5); place(w.umbra, 8, 25); run(w, 2); ok('door closes when thread leaves', !w.ch.snx && w.doors[0].open < 0.5); }
// gravity zone
{ const w = mk(({ E, fill }) => { fill(5, 10, 20, 10, 1); E({ t: 'grav', x: 6, y: 11, w: 12, h: 14, dir: -1 }); }); place(w.sol, 10, 25); w.sol.x = 10 * TS; w.sol.y = 20 * TS; w.sol.ground = false; run(w, 2); ok('gravity flips: stands on ceiling', w.sol.g === -1 && w.sol.ground && w.sol.y / TS < 12, fmt(w.sol) + ' g=' + w.sol.g);
  w.active = 0; w.sol.cmd = null; let mxy = 0; for (let i = 0; i < 40; i++) { w.step(1 / 60, mkInp({ jumpPressed: i === 1, jumpHeld: i < 20 })); mxy = Math.max(mxy, w.sol.y); } ok('jump goes down when flipped', mxy / TS > 12.5, 'max y=' + (mxy / TS).toFixed(1)); }
// timed lever
{ const w = mk(({ E }) => { E({ t: 'lever', x: 10, y: 24, ch: 'tm', mode: 'timed', time: 2 }); E({ t: 'door', x: 20, y: 22, w: 1, h: 3, ch: 'tm' }); }); place(w.sol, 10, 25); w.sol.x = 10 * TS + 4; run(w, 0.1, () => ({ interactPressed: true })); run(w, 0.8); ok('timed lever opens door', w.ch.tm); run(w, 2.5); ok('timed lever closes again', !w.ch.tm); }
// sync plates
{ const w = mk(({ E }) => { E({ t: 'plate', x: 10, y: 24, ch: 'sy', all: true }); E({ t: 'plate', x: 14, y: 24, ch: 'sy', all: true }); }); place(w.sol, 10, 25); w.sol.x = 10 * TS + 4; place(w.umbra, 3, 25); run(w, 0.5); ok('one sync plate is not enough', !w.ch.sy); place(w.umbra, 14, 25); w.umbra.x = 14 * TS + 4; run(w, 0.5); ok('both sync plates open it', !!w.ch.sy); }
// bloom
{ const w = mk(({ E }) => E({ t: 'ghost', perm: true, x: 10, y: 20, w: 3 })); place(w.sol, 10, 25); place(w.umbra, 12, 25); w.active = 0; run(w, 0.1, () => ({ abilityPressed: true })); run(w, 1); ok('bloom becomes permanent', w.ghosts[0].vis > 100 && w.ghosts[0].grow >= 1, 'vis=' + w.ghosts[0].vis + ' grow=' + w.ghosts[0].grow); run(w, 12); ok('bloom stays after 12s', w.ghosts[0].vis > 100); }
// ice
{ const w1 = mk(({ fill }) => fill(5, 25, 30, 25, 6)); const w0 = mk(() => {}); for (const w of [w1, w0]) { place(w.sol, 8, 25); w.active = 0; run(w, 1, () => ({ moveX: 1 })); w.stopX = w.sol.x; run(w, 1, () => ({ moveX: 0 })); }
  ok('ice makes sliding longer', (w1.sol.x - w1.stopX) > (w0.sol.x - w0.stopX) + 12, 'ice slide=' + (w1.sol.x - w1.stopX).toFixed(0) + ' normal=' + (w0.sol.x - w0.stopX).toFixed(0)); }
console.log(fail ? fail + ' FAILED' : 'MECH ALL PASS');
