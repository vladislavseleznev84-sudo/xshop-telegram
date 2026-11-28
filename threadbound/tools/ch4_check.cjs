// Chapter IV («Город над облаками») checks: reachability bots, puzzle/mover unit tests with real physics, hazard windows, checkpoint safety, data integrity.
// usage: node tools/ch4_check.cjs [--quick]   (the bots take ~15 s; --quick skips them)
const cp_ = require('child_process');
const { C, World, TS, mkInp, run, fmt } = require('./sim.cjs');
const quick = process.argv.includes('--quick');
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };
const lv = () => C.LEVELS[3]();
const fresh = (follow) => { const w = new World(lv()); w.sol.asleep = w.umbra.asleep = 0; w.follow = !!follow; return w; };
const place = (c, tx, floorRow, off = 4) => { c.x = tx * TS + off; c.y = floorRow * TS - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = null; };
const onLift = (c, l, dx) => { c.x = l.px + dx; c.y = l.py - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = l; };
const stepN = (w, sec, fn) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { const o = fn ? fn(i / 60, w) : null; if (o && o.script !== undefined) w.script = o.script; w.step(1 / 60, mkInp(o && o.inp ? o.inp : {})); } };
const liftOf = (w, x, y) => w.lifts.find((l) => l.x === x && l.y === y);
const near = (a, b, e) => Math.abs(a - b) <= e;

// ───────── 0. data integrity ─────────
{
  const L = lv(); const E = L.ents;
  const ids = (t, k) => E.filter((e) => e.t === t).map((e) => e[k]);
  const uniq = (a) => new Set(a).size === a.length;
  ok('entity count within budget', E.length <= 120, 'n=' + E.length);
  ok('shard ids unique', uniq(ids('shard', 'id'))); const ns = ids('shard', 'id').length; ok('10-14 shards', ns >= 10 && ns <= 14, 'n=' + ns);
  ok('cp ids unique', uniq(ids('cp', 'id')));
  const cps = E.filter((e) => e.t === 'cp').sort((a, b) => b.y - a.y); // the level climbs, so ids must increase as y decreases
  ok('cp ids 1..N strictly increase along the path', cps.every((c, i) => c.id === i + 1), cps.map((c) => c.id + '@' + c.y).join(' '));
  const rel = ids('relic', 'id'); ok('relics r1..r3', rel.length === 3 && ['r1', 'r2', 'r3'].every((r) => rel.includes(r)));
  const ch = C.STORY_DATA.chapters[3]; ok('relic → memory mapping with chapter-4 memories and scenes', Object.entries(ch.relics).every(([r, m]) => rel.includes(r) && C.STORY_DATA.memories[m] && C.STORY_DATA.memories[m].chapter === 4 && C.STORY_DATA.memories[m].scene));
  const lan = E.filter((e) => e.t === 'lantern').map((e) => e.ch + ':' + e.id); ok('lantern ids unique per channel', uniq(lan));
  const beatIds = []; C.STORY_DATA.chapters.forEach((c) => (c.beats || []).forEach((b) => beatIds.push(b.id))); ok('beat ids unique across chapters', uniq(beatIds));
  ok('has intro4 and win4 beats', ch.beats.some((b) => b.id === 'intro4' && b.on.type === 'begin') && ch.beats.some((b) => b.id === 'win4' && b.on.type === 'win'));
  ok('every cp has help text (plus start)', cps.every((c) => L.help[c.id]) && !!L.help[0]);
  ok('beat conditions exist', ch.beats.every((b) => !b.on.cond || C.COND[b.on.cond]));
  ok('subtitles <= 70 chars', ch.beats.every((b) => b.steps.every((s) => s.a !== 'sub' || s.text.length <= 70)) && Object.values(ch.after).every((a) => a.every((s) => s.a !== 'sub' || s.text.length <= 70)));
  const lifts = E.filter((e) => e.t === 'lift'); const linkTargets = L.links.length;
  ok('every ride has a link for the reachability bot', linkTargets >= 12, 'links=' + linkTargets + ' lifts=' + lifts.length);
  const w = fresh(); ok('heroes start on solid ground', w.sol.ground !== undefined && w.tileAt(6, 170) === C.T_BRICK);
}

// ───────── 1. reachability bots ─────────
if (!quick) for (const who of ['sol', 'umbra']) {
  const out = cp_.execSync(`node ${__dirname}/reach_all.cjs 4 ${who}`, { encoding: 'utf8' });
  ok(`bot: ${who} reaches the exit and uses every link`, /reaches exit: true/.test(out) && /links used 12\/12/.test(out), out.trim());
}

// ───────── 2. checkpoints respawn safely (also at awkward moments of the hazard cycles) ─────────
{
  const w0 = fresh(); let bad = [];
  for (const k of w0.cps) for (const t0 of [0, 1.3, 2.9, 4.1, 7.7]) {
    const w = fresh(); w.t = t0; w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); stepN(w, 1.3);
    const sick = w.chars.filter((c) => c.dead || !c.ground || w.inSolid(c, w.solidRects(c))); if (sick.length || w.deaths > 0) bad.push(`cp${k.id}@t${t0}:${sick.map(fmt).join(',')}d${w.deaths}`);
  }
  ok('every checkpoint respawn is safe at any hazard phase', bad.length === 0, bad.slice(0, 4).join(' | '));
}

// ───────── helpers for hazard analysis ─────────
const sawPos = (s, t) => { const x2 = s.x2 !== undefined ? s.x2 : s.x, y2 = s.y2 !== undefined ? s.y2 : s.y; const dist = Math.hypot((x2 - s.x) * TS, (y2 - s.y) * TS) || 1; const u = (((t * (s.speed || 50) / dist + (s.phase || 0)) % 2) + 2) % 2; const k = u < 1 ? u : 2 - u; const e = k * k * (3 - 2 * k); return { x: (s.x + (x2 - s.x) * e) * TS + 8, y: (s.y + (y2 - s.y) * e) * TS + 8 }; };
const pressState = (p, t) => { const per = p.period || 3, ph = ((((t / per) + (p.phase || 0)) % 1) + 1) % 1; let e = 0; if (ph < 0.5) e = 0; else if (ph < 0.58) e = (ph - 0.5) / 0.08; else if (ph < 0.78) e = 1; else e = 1 - (ph - 0.78) / 0.22; return { e, dy: e * (p.drop || 3) * TS }; };
// would a hero (8x11, feet at floorY, centre x) be killed at time t?
const hitAt = (w, cx, floorY, t) => {
  for (const s of w.lv.ents.filter((e) => e.t === 'saw')) { const p = sawPos(s, t); if (Math.hypot(cx - p.x, floorY - 5.5 - p.y) < (s.r || 7) + 3.5) return true; }
  for (const p of w.lv.ents.filter((e) => e.t === 'press')) { const st = pressState(p, t); if (st.e > 0.25) { const rx = p.x * TS, ry = p.y * TS + st.dy; const x1 = cx - 4, x2 = cx + 4, y1 = floorY - 11, y2 = floorY; if (x1 < rx + p.w * TS - 1 && x2 > rx + 1 && y1 < ry + (p.h || 1) * TS && y2 > ry) return true; } }
  return false;
};

// ───────── 3. saw / press windows: longest safe standing time at every hazard column ≥ 1.2 s ─────────
{
  const w = fresh(); const floorOf = { 3: 154, 8: 79, 10: 26 }; // saws by gallery row → floor row
  const worst = [];
  for (const s of w.lv.ents.filter((e) => e.t === 'saw')) {
    const floorY = (Math.max(s.y, s.y2) + 1) * TS; let best = 0, cur = 0; for (let t = 0; t < 40; t += 1 / 30) { if (hitAt(w, s.x * TS + 8, floorY, t)) cur = 0; else { cur += 1 / 30; best = Math.max(best, cur); } } worst.push(+best.toFixed(2));
    ok(`saw @(${s.x},${s.y}) safe window ≥ 1.2 s (standing under it)`, best >= 1.2, best.toFixed(2) + ' s');
  }
  for (const p of w.lv.ents.filter((e) => e.t === 'press')) {
    const floorY = (p.y + (p.drop || 3) + (p.h || 1)) * TS; let best = 0, cur = 0; for (let t = 0; t < 40; t += 1 / 30) { if (hitAt(w, (p.x + p.w / 2) * TS, floorY, t)) cur = 0; else { cur += 1 / 30; best = Math.max(best, cur); } }
    ok(`press @(${p.x},${p.y}) safe window ≥ 1.2 s`, best >= 1.2, best.toFixed(2) + ' s');
  }
}

// ───────── 4. drivers: scripted play with real physics (Sol is driven, Umbra is the AI follower) ─────────
const together = (w, tx, row, tx2) => { place(w.sol, tx, row); place(w.umbra, tx2 === undefined ? tx - 1 : tx2, row); w.active = 0; };
const safeAhead = (w, dir, floorRow) => { const x = w.cx(w.sol); for (let tau = 0; tau <= 1.5; tau += 1 / 20) { const px = x + dir * 96 * tau; if (hitAt(w, px, floorRow * TS, w.t + tau) || hitAt(w, px - dir * 44, floorRow * TS, w.t + tau + 0.3)) return false; } return true; };
const safeStay = (w, row) => { for (let tau = 0; tau <= 2.4; tau += 1 / 20) { if (hitAt(w, w.cx(w.sol), row * TS, w.t + tau) || hitAt(w, w.cx(w.umbra), row * TS, w.t + tau)) return false; } return true; };
// stages: {ride:[lx,ly], board:dir, exit:dir, exitX} | {walk:dir, until, row, cautious}
function drive(w, stages, maxT) {
  let k = 0; const ph = stages.map(() => 0);
  for (let i = 0; i < 60 * maxT && k < stages.length; i++) {
    const S = stages[k], s = w.sol; let inp = {};
    if (S.ride) {
      const l = liftOf(w, S.ride[0], S.ride[1]); const still = Math.abs(l.dx) + Math.abs(l.dy) < 0.01; const atO = Math.hypot(l.px - l.ox, l.py - l.oy) < 1.5, atD = Math.hypot(l.px - l.x2 * TS, l.py - l.y2 * TS) < 1.5;
      if (ph[k] === 0) { if (s.gref === l) ph[k] = 1; else inp.moveX = atO && still && Math.abs(w.cx(w.umbra) - w.cx(s)) < 52 ? S.board : 0; }
      if (ph[k] === 1) { const cxl = w.cx(s) - l.px; inp.moveX = S.board > 0 ? (cxl < l.rw * 0.7 ? 1 : 0) : (cxl > l.rw * 0.3 ? -1 : 0); if (atD && still) ph[k] = 2; }
      if (ph[k] === 2) { inp.moveX = S.exit; const past = S.exit > 0 ? w.cx(s) > S.exitX * TS : w.cx(s) < S.exitX * TS; const pastU = (S.exit > 0 ? w.cx(w.umbra) > S.exitX * TS - 8 : w.cx(w.umbra) < S.exitX * TS + 8) && w.umbra.ground && Math.abs(w.umbra.y - s.y) < 6; if (past && pastU && s.gref !== l && s.ground) { k++; continue; } }
    } else {
      inp.moveX = (S.cautious && !safeAhead(w, S.walk, S.row) && safeStay(w, S.row)) ? 0 : S.walk; const wallA = w.isSolidTile(w.tileAt(Math.floor((w.cx(s) + S.walk * 9) / TS), Math.floor((s.y + s.h - 2) / TS))); if (s.ground && ((S.jump && w.groundAheadDepth(s, S.walk) > 1) || wallA)) { inp.jumpPressed = true; inp.jumpHeld = true; }
      if (S.walk > 0 ? w.cx(s) > S.until * TS && w.cx(w.umbra) > S.until * TS - 24 : w.cx(s) < S.until * TS && w.cx(w.umbra) < S.until * TS + 24) { k++; continue; }
    }
    w.step(1 / 60, mkInp(inp)); if (w.deaths) return false;
  }
  return k >= stages.length;
}
function rideTest(name, prep, stages, check, maxT) { const w = fresh(true); prep(w); const done = drive(w, stages, maxT || 90); stepN(w, 1.2); ok(name, done && check(w) && w.deaths === 0, `done=${done} sol ${fmt(w.sol)} umbra ${fmt(w.umbra)} deaths=${w.deaths}`); }
rideTest('C1 mover carries both across the chasm', (w) => together(w, 21, 170, 19.5), [{ ride: [24, 170], board: 1, exit: 1, exitX: 36 }], (w) => w.sol.ground && w.umbra.ground && w.cx(w.umbra) > 33 * TS, 40);
rideTest('C2 lifts V1→V2 raise both to the saw gallery', (w) => together(w, 55, 170, 53), [{ ride: [58, 170], board: 1, exit: -1, exitX: 52 }, { ride: [44, 162], board: -1, exit: -1, exitX: 43.5 }], (w) => w.sol.y / TS < 154 && w.umbra.y / TS < 154 && w.umbra.ground, 90);
rideTest('C3→C4 diagonal lift', (w) => together(w, 10, 154, 11.5), [{ ride: [4, 154], board: -1, exit: 1, exitX: 16 }], (w) => w.sol.y / TS < 139 && w.umbra.y / TS < 139, 60);
rideTest('C5 elevator to the foundry', (w) => together(w, 10, 124, 11), [{ ride: [5, 124], board: -1, exit: 1, exitX: 12 }], (w) => w.sol.y / TS < 109 && w.umbra.y / TS < 109, 60);
rideTest('C8 mover, choppers, lift: both reach the cistern', (w) => together(w, 27, 79, 26), [{ ride: [30, 79], board: 1, exit: 1, exitX: 47 }, { walk: 1, until: 57.2, row: 79, cautious: true }, { ride: [58, 79], board: 1, exit: -1, exitX: 55 }], (w) => w.sol.y / TS < 64 && w.umbra.y / TS < 64, 120);
rideTest('C9 great elevator lifts both into the Hall', (w) => together(w, 10, 64, 11), [{ ride: [5, 64], board: -1, exit: 1, exitX: 11 }], (w) => w.sol.y / TS < 41 && w.umbra.y / TS < 41, 60);
rideTest('Hall right tower lifts both onto the dais', (w) => together(w, 52, 40, 51), [{ ride: [55, 40], board: 1, exit: -1, exitX: 54.4 }], (w) => w.sol.y / TS < 26 && w.umbra.y / TS < 26, 60);
{
  const w = fresh(); const autos = w.lifts.filter((l) => l.auto); const seen = autos.map(() => ({ a: false, n: 0 }));
  for (let i = 0; i < 60 * 120; i++) { w.step(1 / 60, mkInp({})); autos.forEach((l, j) => { const atO = Math.hypot(l.px - l.ox, l.py - l.oy) < 1, atD = Math.hypot(l.px - l.x2 * TS, l.py - l.y2 * TS) < 1; if (atD && !seen[j].a) { seen[j].a = true; seen[j].n++; } if (atO && seen[j].a) { seen[j].a = false; seen[j].n++; } }); }
  ok('all ' + autos.length + ' auto movers keep cycling', seen.every((s) => s.n >= 3), seen.map((s) => s.n).join(','));
}
// hazard sections: cautious Sol + AI follower from many hazard phases
function crossSection(name, startTile, umbraTile, row, endTile, dir) {
  let fails = 0, worst = 0; const N = 14;
  for (let k = 0; k < N; k++) { const w = fresh(true); w.t = k * 1.37 + 0.5; together(w, startTile, row, umbraTile); const t0 = w.t; const done = drive(w, [{ walk: dir, until: endTile, row, cautious: true }], 45); if (!done) fails++; else worst = Math.max(worst, w.t - t0); }
  ok(`${name}: cautious runner + AI follower cross alive from ${N} phases`, fails === 0, `fails=${fails} worst=${worst.toFixed(1)}s`);
}
crossSection('C3 saw gallery', 42, 43, 154, 15, -1);
crossSection('C4 press hall', 15, 14.5, 139, 46, 1);
crossSection('C8 saw ledge', 46.5, 46, 79, 57, 1);
crossSection('Hall dais (press, saw, press)', 52, 53, 26, 36.5, -1);

// ───────── 6. synchronized plates (C5) ─────────
{
  const mkw = () => { const w = fresh(false); place(w.umbra, 46, 124); w.umbra.x = 46 * TS + 4; place(w.sol, 42, 124); w.sol.x = 42 * TS + 4; w.active = 0; return w; };
  const door = (w) => w.doors.find((d) => d.ch === 'keys');
  { const w2 = fresh(false); place(w2.sol, 42, 124); w2.sol.x = 42 * TS + 4; place(w2.umbra, 44, 124); w2.active = 0; stepN(w2, 1.5); ok('one plate alone does not open the door', !w2.ch.keys && door(w2).open < 0.1); }
  const w = mkw(); stepN(w, 1.5); ok('both plates open the door', !!w.ch.keys && door(w).open > 0.99);
  stepN(w, 2.2, (tt, ww) => ({ script: { sol: { mx: ww.sol.x / TS > 40.3 ? -1 : 0 }, umbra: { mx: 0 } } }));
  ok('Sol walks off his plate straight through the open door', w.sol.x / TS < 40.8, 'x=' + (w.sol.x / TS).toFixed(1));
  ok('Umbra still holds his plate (lever is within thread reach)', w.umbra.x / TS > 45.5 && w.plates.find((p) => p.x === 46).pressed, 'umbra x=' + (w.umbra.x / TS).toFixed(1));
  w.script = null; stepN(w, 0.3);
  ok('Sol can reach the lever while Umbra holds the plate', Math.abs(w.cx(w.sol) - (40 * TS + 8)) < 14, 'x=' + (w.sol.x / TS).toFixed(1));
  stepN(w, 0.2, () => ({ inp: { interactPressed: true } }));
  ok('lever latches the channel', w.levers.find((l) => l.ch === 'keys').on);
  stepN(w, 3, () => ({ script: { sol: { mx: 0 }, umbra: { mx: -1 } } })); w.script = null;
  ok('Umbra walks through the latched door', w.umbra.x / TS < 40, 'x=' + (w.umbra.x / TS).toFixed(1));
  const w3 = fresh(false); place(w3.sol, 40, 124); w3.sol.x = 40 * TS + 4; place(w3.umbra, 44, 124); w3.active = 0; stepN(w3, 0.2, () => ({ inp: { interactPressed: true } })); stepN(w3, 1.2);
  ok('no deadlock: lever on the far side opens the door for Umbra without plates', door(w3).open > 0.99);
}

// ───────── 7. timed lever run (C6) ─────────
{
  const w = fresh(true); together(w, 12, 109, 11); w.sol.x = 14 * TS + 4; stepN(w, 0.1, () => ({ inp: { interactPressed: true } }));
  ok('timed lever turns on', w.ch.foundry === true);
  let passed = -1;
  for (let i = 0; i < 60 * 16; i++) { const s = w.sol; const inp = { moveX: 1 }; if (s.ground && (w.groundAheadDepth(s, 1) > 1 || w.isSolidTile(w.tileAt(Math.floor((w.cx(s) + 10) / TS), Math.floor((s.y + s.h - 2) / TS))))) { inp.jumpPressed = true; } if (!s.ground || s.vy < 0) inp.jumpHeld = true; w.step(1 / 60, mkInp(inp)); if (w.cx(w.sol) > 48 * TS && w.cx(w.umbra) > 48 * TS) { passed = i / 60; break; } if (w.deaths) break; }
  ok('both heroes make it through the foundry door within the lever time', passed > 0 && passed < 11 && w.deaths === 0, 't=' + passed.toFixed(1) + ' deaths=' + w.deaths);
  const w2 = fresh(false); together(w2, 12, 109, 11); w2.sol.x = 14 * TS + 4; stepN(w2, 0.1, () => ({ inp: { interactPressed: true } })); stepN(w2, 12.5);
  ok('door closes again after the lever time', !w2.ch.foundry && w2.doors.find((d) => d.ch === 'foundry').open < 0.1);
  stepN(w2, 0.1, () => ({ inp: { interactPressed: true } })); ok('lever can be pulled again', !!w2.ch.foundry, 'lever on=' + w2.levers[w2.levers.length - 1].on);
}

// ───────── 8. thread resonators ─────────
{
  const w = fresh(false); const lift = liftOf(w, 14, 94); onLift(w.umbra, lift, 0.5 * TS); onLift(w.sol, lift, 4.2 * TS); w.active = 0;
  stepN(w, 1.0); ok('C7: thread across the pillar lights the sensor', !!w.ch.res1 && w.sensors[0].on);
  let minY = 1e9, topSol = null; for (let i = 0; i < 60 * 9; i++) { w.step(1 / 60, mkInp({})); if (lift.py < minY) { minY = lift.py; topSol = w.sol.y; } }
  ok('C7: resonator lift carries both to the top while the thread sings', minY / TS < 79.05 && w.deaths === 0 && topSol / TS < 79, 'minY=' + (minY / TS).toFixed(1));
  // ride the top pause and step off
  const w1 = fresh(false); const l1 = liftOf(w1, 14, 94); onLift(w1.umbra, l1, 0.5 * TS); onLift(w1.sol, l1, 4.2 * TS); w1.active = 0; for (let i = 0; i < 60 * 12 && Math.abs(l1.py - 79 * TS) > 1; i++) w1.step(1 / 60, mkInp({}));
  stepN(w1, 3, (tt, ww) => ({ script: { sol: { mx: ww.cx(ww.sol) < 27 * TS ? 1 : 0 }, umbra: { mx: ww.cx(ww.umbra) < 26 * TS ? 1 : 0 } } })); w1.script = null;
  ok('C7: both step off east onto the C8 floor during the pause', w1.cx(w1.sol) > 23 * TS && w1.cx(w1.umbra) > 22.5 * TS && w1.sol.ground && w1.umbra.ground && w1.sol.y / TS < 79, 'sol ' + fmt(w1.sol) + ' umbra ' + fmt(w1.umbra));
  stepN(w1, 14); ok('C7: with nobody aboard the lift returns to the bottom', l1.py / TS > 93.8, 'y=' + (l1.py / TS).toFixed(1));
  const w2 = fresh(false); const l2 = liftOf(w2, 14, 94); onLift(w2.sol, l2, 5 * TS); onLift(w2.umbra, l2, 6.5 * TS); w2.active = 0; stepN(w2, 3); ok('C7: both on the same side → no resonance, lift stays down', !w2.ch.res1 && l2.py / TS > 93.8);
  const w3 = fresh(false); let miss = 0, tot = 0; const a = w3.sol, b = w3.umbra;
  for (let xl = 19; xl <= 39; xl += 0.25) for (const sep of [4, 5, 6]) { a.x = (xl + 0.5) * TS + 4; b.x = a.x + sep * TS; a.y = b.y = 40 * TS - 11; w3._hazards(0.016); tot++; if (!w3.sensors.some((s) => s.ch === 'res3' && s.on)) miss++; }
  ok('Hall bridge pylons: a thread of ≥4 tiles always touches a pylon at every platform position', miss === 0, `${miss}/${tot} misses`);
  const w4 = fresh(false); const br = liftOf(w4, 19, 40); onLift(w4.sol, br, 1.2 * TS); onLift(w4.umbra, br, 5.5 * TS); w4.active = 0; for (let i = 0; i < 60 * 14 && Math.abs(br.px - 39 * TS) > 1; i++) w4.step(1 / 60, mkInp({}));
  ok('Hall bridge carries both across the chasm', Math.abs(br.px - 39 * TS) < 1.5 && w4.deaths === 0 && w4.sol.ground && w4.umbra.ground);
  stepN(w4, 3, (tt, ww) => ({ script: { sol: { mx: ww.cx(ww.sol) < 50 * TS ? 1 : 0 }, umbra: { mx: ww.cx(ww.umbra) < 51 * TS ? 1 : 0 } } })); w4.script = null; ok('Hall bridge: both step off onto the right foot in the pause', w4.cx(w4.sol) > 46 * TS && w4.cx(w4.umbra) > 46 * TS && w4.sol.ground && w4.deaths === 0, fmt(w4.sol) + ' ' + fmt(w4.umbra));
}

// ───────── 9. secrets ─────────
{
  const w = fresh(false); place(w.sol, 56, 131); w.sol.x = 56 * TS; place(w.umbra, 54, 131); w.active = 0; stepN(w, 2.2, () => ({ script: { sol: { mx: 1 }, umbra: { mx: 0 } } })); w.script = null;
  ok('r1: the illusion wall is passable and the memory can be taken', w.relicsGot.has('r1'), 'sol ' + fmt(w.sol));
  const w2 = fresh(false); place(w2.sol, 13, 94); w2.sol.x = 13.2 * TS; place(w2.umbra, 13, 94); w2.umbra.x = 13.2 * TS; w2.active = 1; stepN(w2, 0.1, () => ({ inp: { abilityPressed: true } })); stepN(w2, 2.6, () => ({ inp: { moveX: -1 }, script: { sol: { mx: 0 } } })); w2.script = null;
  ok('r2: Umbra\'s shade passes the gate and reaches the memory (Sol waits beside the gate)', w2.relicsGot.has('r2') && w2.umbra.x / TS < 12, 'umbra ' + fmt(w2.umbra));
  const w3 = fresh(false); place(w3.sol, 16, 94); place(w3.umbra, 17, 94); w3.active = 0; w3.sol.x = 13 * TS + 4; stepN(w3, 2, () => ({ inp: { moveX: -1 } })); ok('r2: Sol cannot enter the shadow gate', w3.sol.x / TS > 12.3 && !w3.relicsGot.has('r2'), 'sol x=' + (w3.sol.x / TS).toFixed(1));
  const w4 = fresh(false); const lt = liftOf(w4, 15, 40); onLift(w4.sol, lt, 2 * TS); onLift(w4.umbra, lt, 0.6 * TS); w4.active = 0; let got = false;
  for (let i = 0; i < 60 * 25; i++) { const atTop = Math.abs(lt.py - 27 * TS) < 1; const inp = {}; if (atTop && w4.sol.gref === lt) { inp.moveX = -1; inp.jumpPressed = true; inp.jumpHeld = true; } else if (!w4.sol.ground) { inp.moveX = -1; inp.jumpHeld = w4.sol.vy < 0; } else if (w4.sol.y / TS < 25) inp.moveX = -1; w4.step(1 / 60, mkInp(inp)); if (w4.relicsGot.has('r3')) { got = true; break; } }
  ok('r3: Sol rides the left tower and reaches the memory ledge', got, 'sol ' + fmt(w4.sol));
}

// ───────── 10. cistern of lamps (C9) ─────────
{
  const w = fresh(false); const g = w.ghosts.map((q) => ({ cx: q.rx + q.rw / 2, y: q.ry })).sort((a, b) => b.y - a.y);
  const stands = [{ x: 47.5 * TS, y: 64 * TS - 6 }, { x: g[0].cx, y: g[0].y - 6 }, { x: g[1].cx, y: g[1].y - 6 }, { x: g[2].cx, y: g[2].y - 6 }, { x: 30.5 * TS, y: 56 * TS - 6 }, { x: g[3].cx, y: g[3].y - 6 }, { x: g[4].cx, y: g[4].y - 6 }];
  const next = [g[0], g[1], g[2], null, g[3], g[4], null]; const res = [];
  for (let i = 0; i < stands.length - 1; i++) if (next[i]) res.push(Math.hypot(next[i].cx - stands[i].x, next[i].y - stands[i].y) < 78);
  ok('each ghost step is within Sol\'s pulse radius of the previous step', res.length === 5 && res.every(Boolean), res.join(','));
  const lan = (id) => w.lanterns.find((l) => l.id === id); const lanOk = [[lan('a'), 47, 64], [lan('b'), 32, 56], [lan('c'), 17.5, 50]].map(([l, x, f]) => Math.hypot(l.x * TS + 8 - x * TS, l.y * TS + 8 - (f * TS - 6)) < 78);
  ok('each lantern can be lit by a pulse from a reachable ledge', lanOk.every(Boolean), lanOk.join(','));
  place(w.sol, 47, 64); place(w.umbra, 46, 64); w.active = 0; stepN(w, 0.2, () => ({ inp: { abilityPressed: true } })); stepN(w, 0.6);
  ok('pulse lights lantern a and shows the first stairs', w.lanterns.find((l) => l.id === 'a').lit && w.ghosts.some((q) => q.vis > 5));
  for (const l of w.lanterns) l.lit = true; stepN(w, 0.8); ok('three lanterns open the cistern door', !!w.ch.lamps9 && w.doors.find((d) => d.ch === 'lamps9').open > 0.9);
}

// ───────── 11. the finish ─────────
{
  const mk = (a, b) => { const w = fresh(false); place(w.sol, a[0], a[1]); w.sol.x = a[0] * TS + 4; place(w.umbra, b[0], b[1]); w.umbra.x = b[0] * TS + 4; w.active = 0; stepN(w, 0.6); return w; };
  const w = mk([31, 23], [33, 23]); ok('both pedestals pressed → the Heart opens and the chapter is won', w.won && !!w.ch.heart);
  const spots = { 'both on the dais floor beside the pedestals': [[30, 26], [34, 26]], 'both in the slot between the pedestals': [[32, 26], [32, 26]], 'both on the steps': [[29, 25], [34, 25]], 'one on a pedestal, one on the floor': [[31, 23], [30, 26]], 'one on a pedestal, one on a step': [[33, 23], [35, 25]] };
  for (const [n, [a, b]] of Object.entries(spots)) ok('no accidental win: ' + n, !mk(a, b).won);
  const pl = w.plates.filter((p) => p.ch === 'heart'); ok('two linked plates on the two pedestal tops', pl.length === 2 && pl.every((p) => p.all && p.pressed));
  const w4 = fresh(false); place(w4.sol, 36, 26); place(w4.umbra, 36, 26); w4.active = 1; let up = false;
  for (let i = 0; i < 60 * 8; i++) { const u = w4.umbra; const inp = { moveX: -1 }; const wall = w4.isSolidTile(w4.tileAt(Math.floor((w4.cx(u) - 9) / TS), Math.floor((u.y + u.h - 2) / TS))); if (u.ground && wall) { inp.jumpPressed = true; inp.jumpHeld = true; } else if (!u.ground) inp.jumpHeld = u.vy < 0; w4.step(1 / 60, mkInp(inp)); if (u.ground && Math.abs(u.y + u.h - 23 * TS) < 1 && u.x > 33 * TS - 2) { up = true; break; } }
  ok('Umbra can climb floor → step → pedestal by himself', up, 'umbra ' + fmt(w4.umbra));
}

// ───────── 12. geometry hygiene ─────────
{
  const w = fresh(); const L = w.lv; let bad = [];
  for (const c of L.ents.filter((e) => e.t === 'cp')) { if (w.tileAt(c.x, c.y) !== C.T_AIR && w.tileAt(c.x, c.y) !== C.T_ILLU) bad.push('cp' + c.id + ' in wall'); if (!w.isSolidTile(w.tileAt(c.x, c.y + 1)) && w.tileAt(c.x, c.y + 1) !== C.T_PLAT && !w.lifts.some((l) => c.x * TS + 8 > l.px && c.x * TS + 8 < l.px + l.rw)) bad.push('cp' + c.id + ' not on ground'); }
  for (const e of L.ents.filter((e) => ['sign', 'mural', 'lever', 'plate', 'lantern'].includes(e.t))) if (w.isSolidTile(w.tileAt(e.x, e.y))) bad.push(e.t + '@' + e.x + ',' + e.y + ' inside rock');
  for (const s of L.ents.filter((e) => e.t === 'shard' || e.t === 'relic')) if (w.isSolidTile(w.tileAt(Math.floor(s.x), Math.floor(s.y)))) bad.push(s.t + ' ' + s.id + ' inside rock');
  for (const c of L.ents.filter((e) => e.t === 'cp')) for (const s of L.ents.filter((e) => e.t === 'saw')) { const x2 = s.x2 !== undefined ? s.x2 : s.x, y2 = s.y2 !== undefined ? s.y2 : s.y; const dx = Math.max(Math.min(s.x, x2) - c.x, 0, c.x - Math.max(s.x, x2)), dy = Math.max(Math.min(s.y, y2) - c.y, 0, c.y - Math.max(s.y, y2)); if (Math.hypot(dx, dy) < 3) bad.push('cp' + c.id + ' near a saw'); }
  for (const c of L.ents.filter((e) => e.t === 'cp')) for (const p of L.ents.filter((e) => e.t === 'press')) if (c.x > p.x - 2 && c.x < p.x + p.w + 2 && c.y > p.y && c.y < p.y + p.drop + 2) bad.push('cp' + c.id + ' under a press');
  for (let y = 0; y < w.H - 1; y++) for (let x = 0; x < w.W; x++) if (w.tileAt(x, y) === C.T_SPIKE && !w.isSolidTile(w.tileAt(x, y + 1))) bad.push('floating spikes ' + x + ',' + y);
  ok('level geometry hygiene', bad.length === 0, bad.slice(0, 5).join('; '));
}
console.log(fail ? fail + ' FAILED' : 'CH4 ALL PASS');
process.exitCode = fail ? 1 : 0;
