const { C, World, TS, mkInp, run, fmt } = require('./sim.cjs');
const fresh = () => { const w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0; w.follow = false; return w; };
const place = (c, tx, ty) => { c.x = tx * TS + 4; c.y = ty * TS - c.h; c.vx = c.vy = 0; c.ground = true; };
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };
// 1 plate + door
{ const w = fresh(); place(w.umbra, 44, 127); place(w.sol, 38, 127); run(w, 1.5); ok('plate opens door', w.ch.door4 && w.doors[0].open > 0.9, 'open=' + w.doors[0].open.toFixed(2));
  // sol walks through the door to lever side
  w.active = 0; run(w, 4, () => ({ moveX: -1 })); ok('sol passes door', w.sol.x / TS < 39, 'sol x=' + (w.sol.x / TS).toFixed(1));
  place(w.sol, 38, 127); run(w, 0.2, () => ({ interactPressed: true })); ok('lever latches', w.levers[0].on); place(w.umbra, 48, 127); run(w, 1); ok('door stays open w/o plate', w.doors[0].open > 0.9); }
// 2 pulse lights lanterns, reveals ghost
{ const w = fresh(); place(w.sol, 33, 113); w.sol.x = 34 * TS; w.sol.y = 113 * TS - 11; run(w, 0.2); run(w, 0.1, () => ({ abilityPressed: true })); run(w, 0.5);
  ok('pulse lights lantern a', w.lanterns.find((l) => l.id === 'a' && l.ch === 'lamps6').lit); ok('pulse reveals ghost', w.ghosts[0].vis > 5, 'vis=' + w.ghosts[0].vis.toFixed(1)); }
// 3 gate: umbra shade passes, sol blocked
{ const w = fresh(); w.active = 1; place(w.umbra, 53, 113); place(w.sol, 54, 113); run(w, 0.2, () => ({ abilityPressed: true })); run(w, 2, () => ({ moveX: 1 })); ok('umbra passes shadow gate', w.umbra.x / TS > 57, 'x=' + (w.umbra.x / TS).toFixed(1));
  w.active = 0; place(w.sol, 54, 113); run(w, 2, () => ({ moveX: 1 })); ok('sol blocked by gate', w.sol.x / TS < 56, 'x=' + (w.sol.x / TS).toFixed(1)); }
// 4 lift
{ const w = fresh(); place(w.sol, 46, 113); place(w.umbra, 47, 113); w.sol.gref = w.lifts[0]; w.levers.find((l) => l.ch === 'lift7').on = true; run(w, 9.4); ok('lift rises with riders', w.lifts[0].py / TS < 90 && w.sol.y / TS < 89, 'lift y=' + (w.lifts[0].py / TS).toFixed(1) + ' sol y=' + (w.sol.y / TS).toFixed(1)); }
// 5 crumble
{ const w = fresh(); place(w.sol, 27, 89); w.sol.x = 27 * TS + 6; w.sol.y = 89 * TS - 11; run(w, 0.3); const k = w.crumbles[0]; run(w, 0.9); ok('crumble falls then dies', k.st >= 1 || w.deaths > 0, 'st=' + k.st + ' deaths=' + w.deaths); }
// 6 hoist at last step: umbra on step5 (x26-27 top 116), sol on plank row 113 near x=28
{ const w = fresh(); place(w.umbra, 26, 116); w.umbra.x = 26.5 * TS; place(w.sol, 29, 113); w.sol.y = 113 * TS - 11; w.sol.x = 29.5 * TS; run(w, 0.5); run(w, 7, () => ({ interactHeld: true })); ok('hoist through plank bridge', w.umbra.y / TS < 113, 'umbra y=' + (w.umbra.y / TS).toFixed(1) + ' x=' + (w.umbra.x / TS).toFixed(1)); }
// 7 hoist C4 first step (x34..36 top 124): sol on it, umbra below at floor 127
{ const w = fresh(); place(w.umbra, 38, 127); w.sol.x = 35.2 * TS; w.sol.y = 124 * TS - 11; w.sol.ground = true; run(w, 0.4); run(w, 6, () => ({ interactHeld: true })); ok('hoist C4 step1', w.umbra.y / TS < 124 && w.umbra.ground, 'umbra ' + fmt(w.umbra)); }
// 8 hoist from far: sol 5 tiles away from ledge edge
{ const w = fresh(); place(w.umbra, 33, 150); w.sol.x = 39 * TS; w.sol.y = 147 * TS - 11; w.sol.ground = true; run(w, 0.4); run(w, 8, () => ({ interactHeld: true })); ok('hoist with sol 4 tiles back from edge', w.umbra.y / TS < 147, 'umbra ' + fmt(w.umbra)); }
// 9 swing: sol hangs from ledge where umbra anchors, no explosion
{ const w = fresh(); w.follow = false; place(w.umbra, 38, 147); w.sol.x = 36 * TS; w.sol.y = 147 * TS - 11; w.sol.ground = true; w.active = 0; run(w, 0.3); run(w, 3, () => ({ moveX: -1 })); const d = Math.hypot(w.cx(w.sol) - w.cx(w.umbra), w.cy(w.sol) - w.cy(w.umbra)); ok('sol hangs on thread (no teleport)', d <= w.L + 6 && w.sol.y / TS > 147, 'dist=' + d.toFixed(0) + ' L=' + w.L.toFixed(0) + ' sol ' + fmt(w.sol)); }
// 10 respawn after spikes
{ const w = fresh(); place(w.sol, 24, 150); w.sol.y = 151 * TS; place(w.umbra, 24, 150); w.umbra.x = 20 * TS; w.umbra.y = 149 * TS - 11; run(w, 0.5); ok('spikes kill', w.deaths >= 1); run(w, 2); ok('respawn alive at start', w.respawnT <= 0 && w.sol.y / TS < 150 && w.sol.dead === 0, fmt(w.sol)); }
// 11 lift never strands: powered lift with nobody on it comes back down
{ const w = fresh(); w.levers.find((l) => l.ch === 'lift7').on = true; place(w.sol, 53, 113); place(w.umbra, 54, 113); let sawTop = false, backDown = false;
  for (let i = 0; i < 60 * 30; i++) { w.step(1 / 60, mkInp({})); const l = w.lifts[0]; if (l.py / TS < 89.2) sawTop = true; if (sawTop && l.py / TS > 112.8) backDown = true; }
  ok('lift shuttles (no softlock on continue)', sawTop && backDown); }
// 12 rescue: partner on safe ground pulls the other out of thorns once
{ const w = fresh(); place(w.umbra, 22, 150); w.sol.x = 24.2 * TS; w.sol.y = 151.2 * TS; w.sol.vy = 100; w.sol.ground = false; let resc = 0; for (let i = 0; i < 40; i++) { w.step(1 / 60, mkInp({})); resc += w.events.filter((e) => e.type === 'rescue').length; w.events.length = 0; }
  ok('rescue from spikes', resc >= 1 && w.deaths === 0, 'rescues=' + resc + ' deaths=' + w.deaths + ' sol ' + fmt(w.sol)); }
// 13 every checkpoint respawns both heroes on solid ground, alive, not inside walls
{ const w0 = fresh(); for (const k of w0.cps) { const w = fresh(); w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); run(w, 1.2);
  const bad = w.chars.filter((c) => c.dead || !c.ground || w.inSolid(c, w.solidRects(c)) || w.deaths > 0); ok('checkpoint ' + k.id + ' respawn safe', bad.length === 0, bad.map(fmt).join(' ')); } }
// 14 save → load restores checkpoint, levers, lamps, shards
{ const w = fresh(); w.levers[0].on = true; w._lanternSave(); w.lanterns[0].lit = true; w._lanternSave(); w.save.cp = 4; w.shardsGot.add('s1'); w.save.shards = [...w.shardsGot];
  const js = JSON.parse(JSON.stringify(w.save)); const w2 = new World(C.buildLevel1(), js); run(w2, 0.5);
  ok('save/load', w2.cpPos.id === 4 && w2.levers[0].on && w2.lanterns[0].lit && w2.shards.find((s) => s.id === 's1').got && Math.abs(w2.sol.x / TS - 37.5) < 2, 'sol ' + fmt(w2.sol)); }
console.log(fail ? fail + ' FAILED' : 'ALL PASS');
