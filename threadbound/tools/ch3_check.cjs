// Chapter III («Замёрзшее небо») — real-physics checks. Run: node tools/ch3_check.cjs
const { execSync } = require('child_process');
const { C, World, TS, mkInp, run, fmt } = require('./sim.cjs');
const N = 3, LV = () => C.LEVELS[N - 1]();
const fresh = () => { const w = new World(LV()); w.sol.asleep = w.umbra.asleep = 0; w.follow = false; return w; };
const place = (c, tx, ty, off = 4) => { c.x = tx * TS + off; c.y = ty * TS - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = null; };
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null; const sec = (name, fn) => { if (!ONLY || ONLY.test(name)) fn(); };
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };
const tx = (c) => (c.x + 4) / TS, feet = (c) => (c.y + 11) / TS;

// scripted driver: each hero follows a list of segments {to, jumpAt?, hold?}; both can run at once. Returns when all done or after maxSec.
function drive(w, plans, maxSec, opts) {
  opts = opts || {}; const st = {}; const ids = Object.keys(plans);
  for (const id of ids) st[id] = { i: 0, jumped: new Set(), air: 0, done: false, wait: 0 };
  w.script = {};
  let t = 0, deadAt = null; const dt = 1 / 60;
  for (let k = 0; k < maxSec * 60; k++) {
    for (const id of ids) {
      const c = w[id], s = st[id], seg = plans[id][s.i]; if (!seg) { s.done = true; w.script[id] = { mx: 0 }; continue; }
      if (seg.wait && t < seg.wait + (s.t0 || 0)) { if (s.t0 === undefined) s.t0 = t; }
      const x = tx(c), dir = Math.sign(seg.to - x) || 1; let cmd = { mx: dir, jump: false, jumpHeld: !c.ground };
      if (seg.stand) { cmd.mx = 0; }
      const ja = seg.jumpAt === undefined ? [] : [].concat(seg.jumpAt);
      for (const j of ja) if (!s.jumped.has(j) && c.ground && (dir > 0 ? x >= j : x <= j)) { s.jumped.add(j); cmd.jump = true; cmd.jumpHeld = true; s.air = 0.7; }
      if (s.air > 0) { cmd.jumpHeld = true; s.air -= dt; }
      if (seg.hold) cmd.jumpHeld = true;
      if (seg.rise !== undefined) { cmd.mx = seg.mx !== undefined ? seg.mx : 0; if (feet(c) < seg.rise) { s.i++; s.jumped.clear(); } }
      else if (seg.stand !== undefined) { if (seg.until(w, c, t)) { s.i++; s.jumped.clear(); } }
      else if (Math.abs(x - seg.to) < (seg.tol || 0.35) && (c.ground || seg.air)) { s.i++; s.jumped.clear(); }
      w.script[id] = cmd;
    }
    w.step(dt, mkInp(opts.inp ? opts.inp(w, t) : {})); t += dt;
    if (ids.length === 1 && !opts.noGlue) { const o = w[ids[0] === 'sol' ? 'umbra' : 'sol'], c = w[ids[0]]; o.x = c.x; o.y = c.y; o.vx = o.vy = 0; }
    if (opts.each) opts.each(w, t);
    if (w.deaths > (opts.deaths0 || 0) && !opts.allowDeath) { deadAt = t; break; }
    if (ids.every((id) => st[id].done)) break;
  }
  w.script = null;
  return { t, dead: deadAt !== null, done: ids.every((id) => st[id].done), st };
}
const survive = (r) => !r.dead && r.done;

// ───────── 0. static data ─────────
{
  const lv = LV(); const E = lv.ents;
  ok('level size 64 wide, height 150-190', lv.W === 64 && lv.H >= 150 && lv.H <= 190, lv.W + 'x' + lv.H);
  ok('entity count <= 120', E.length <= 120, 'n=' + E.length);
  const shards = E.filter((e) => e.t === 'shard'); ok('10-14 shards', shards.length >= 10 && shards.length <= 14, 'n=' + shards.length);
  const ids = (t) => E.filter((e) => e.t === t).map((e) => e.id); const uniq = (a) => new Set(a).size === a.length;
  ok('shard ids unique', uniq(ids('shard'))); ok('cp ids unique', uniq(ids('cp'))); ok('relic ids unique', uniq(ids('relic')));
  const cps = E.filter((e) => e.t === 'cp'); ok('cp ids are 1..n consecutive', cps.map((e) => e.id).sort((a, b) => a - b).every((v, i) => v === i + 1), cps.map((e) => e.id).join());
  // along the path: each next checkpoint is higher, or in the same hall further along its direction (halls alternate west/east)
  const dirOf = { 135: -1, 117: 1, 101: -1, 85: 1, 69: -1, 53: 1, 37: -1 }; let pathOk = true; const byId = cps.slice().sort((a, b) => a.id - b.id);
  for (let i = 1; i < byId.length; i++) { const a = byId[i - 1], b = byId[i]; const hall = Object.keys(dirOf).map(Number).find((f) => Math.abs(a.y + 1 - f) <= 2 && Math.abs(b.y + 1 - f) <= 2);
    if (hall !== undefined) { if (!((b.x - a.x) * dirOf[hall] > 0)) { pathOk = false; console.log('  cp order issue', a.id, b.id); } } else if (!(b.y < a.y - 1)) { pathOk = false; console.log('  cp not higher', a.id, b.id); } }
  ok('checkpoints increase along the path', pathOk);
  const S = C.STORY_DATA, chp = S.chapters[N - 1];
  ok('chapter story data present', chp && chp.beats && chp.beats.length >= 6 && chp.relics);
  const rel = E.filter((e) => e.t === 'relic'); ok('3 relics r1..r3', rel.length === 3 && ['r1', 'r2', 'r3'].every((id) => rel.some((r) => r.id === id)));
  ok('relic -> memory mapping', rel.every((r) => { const m = S.memories[chp.relics[r.id]]; return m && m.chapter === N && m.scene && m.line && m.title; }), rel.map((r) => r.id + '->' + chp.relics[r.id]).join());
  const allBeats = []; S.chapters.forEach((c) => (c.beats || []).forEach((b) => allBeats.push(b.id))); ok('beat ids unique across chapters', new Set(allBeats).size === allBeats.length);
  ok('intro3 / win3 beats', chp.beats.some((b) => b.id === 'intro3' && b.on.type === 'begin') && chp.beats.some((b) => b.id === 'win3' && b.on.type === 'win'));
  const subs = []; chp.beats.forEach((b) => b.steps.forEach((s) => { if (s.a === 'sub') subs.push(s.text); })); ok('subtitles <= 70 chars', subs.every((t) => t.length <= 70), 'max=' + Math.max(...subs.map((t) => t.length)));
  ok('help text for every checkpoint + start', Object.keys(lv.help || {}).length >= cps.length + 1, Object.keys(lv.help || {}).length + ' entries');
  ok('level registered & zone set/skin exist', C.LEVELS[N - 1] && C.ZONE_SETS.sky && C.SKINS.sky && lv.zoneSet === 'sky' && lv.skin === 'sky' && lv.biome === 'sky');
  ok('zone keys defined', C.ZONE_SETS.sky.keys.every((k) => C.ZONES[k[1]]));
  // nothing sits inside solid rock
  const w = fresh(); const solid = (x, y) => w.isSolidTile(w.tileAt(Math.floor(x), Math.floor(y))); const bad = [];
  for (const e of E) if (['sign', 'cp', 'shard', 'relic', 'lever', 'plate', 'mural'].includes(e.t) && solid(e.x, e.y)) bad.push(e.t + '@' + e.x + ',' + e.y); ok('no pickups/signs inside rock', bad.length === 0, bad.join(' '));
  const bad2 = []; for (const e of E) if (e.t === 'cp' && !(w.isSolidTile(w.tileAt(e.x, e.y + 1)) || w.tileAt(e.x, e.y + 1) === 2)) bad2.push(e.id); ok('every checkpoint stands on solid ground', bad2.length === 0, bad2.join());
}

// ───────── 1. reachability bots ─────────
for (const who of ['sol', 'umbra']) {
  const out = execSync(`node ${__dirname}/reach_all.cjs ${N} ${who}`).toString();
  ok(`reach bot: ${who} reaches the exit, all links used`, /reaches exit: true/.test(out) && !/UNREACHED/.test(out), out.trim().split('\n').pop());
}

// ───────── 2. ice ─────────
{ // slide distance after release from full speed, on the real C1 ice
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; const c = w[who]; place(c, 14, 172); place(who === 'sol' ? w.umbra : w.sol, 13, 172); w.L = 999;
    run(w, 1.0, () => ({ moveX: 1 })); const x1 = c.x; run(w, 2, () => ({ moveX: 0 })); const d = (c.x - x1) / TS; ok(`ice: ${who} released at full speed stops within 3 tiles`, d > 0.8 && d < 3.0, 'slide=' + d.toFixed(2)); }
  const lv = LV(); const tl = (x, y) => lv.tiles[y * lv.W + x];
  const iceRun = (y, x1, x2) => { let n = 0; for (let x = x1; x <= x2; x++) if (tl(x, y) === 6) n++; return n; };
  ok('ice runs before every pit are >= 6 tiles (C1, C5, C9)', iceRun(172, 13, 21) >= 6 && iceRun(117, 18, 26) >= 6 && iceRun(117, 29, 36) >= 6 && iceRun(53, 18, 30) >= 6);
  // C1: both heroes run over the ice and jump the thorn pit
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 16, 172); place(who === 'sol' ? w.umbra : w.sol, 14, 172); w.L = 999;
    const r = drive(w, { [who]: [{ to: 25.5, jumpAt: 21.1, tol: 0.8 }, { to: 29, tol: 0.5 }] }, 8); ok(`C1: ${who} jumps the pit from the ice`, !r.dead && tx(w[who]) > 24.5 && w[who].ground, fmt(w[who])); }
}

// ───────── 3. C2 ice steps (+hoist) ─────────
sec('C2', () => {
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; const c = w[who]; place(c, 37, 172); place(who === 'sol' ? w.umbra : w.sol, 37, 172);
    // steps (solid ice): tops y170,168,166,164,162 at x38,40,42,44,47
    const step = (face) => ({ to: face + 1.0, jumpAt: face - 0.4, tol: 0.9 });
    const r = drive(w, { [who]: [step(38), step(40), step(42), step(44), step(47), { to: 49, tol: 0.5 }] }, 25);
    ok(`C2: ${who} climbs the ice staircase up to y162`, !r.dead && feet(c) < 162.3 && feet(c) > 161.5 && c.ground, fmt(c) + ' t=' + r.t.toFixed(1)); }
  // hoist: Sol on the chimney floor (F159, x51), Umbra on R3 below it
  const w = fresh(); w.active = 0; place(w.sol, 52, 159); place(w.umbra, 49, 162); w.sol.x = 52 * TS + 4; run(w, 0.4); run(w, 6, () => ({ interactHeld: true }));
  ok('C2: hoist lifts Umbra from R3 (3 tiles) to the chimney floor', feet(w.umbra) < 159.3 && w.umbra.ground, fmt(w.umbra));
  const w2 = fresh(); place(w2.umbra, 49, 162); place(w2.sol, 49, 162); w2.active = 1; w2.umbra.x = 50.2 * TS; let best = 1e9; for (let i = 0; i < 90; i++) { w2.step(1 / 60, mkInp({ moveX: 1, jumpPressed: i % 25 === 3, jumpHeld: i % 25 < 14 })); w2.sol.x = w2.umbra.x; w2.sol.y = w2.umbra.y; best = Math.min(best, feet(w2.umbra)); }
  ok('C2: Umbra alone cannot make the 3-tile step (hoist is needed)', best > 159.6, 'best feet row ' + best.toFixed(2));
});

// ───────── 4. C3 updraft chimney ─────────
function chimney(who, bonus) {
  const w = fresh(); const c = w[who], o = who === 'sol' ? w.umbra : w.sol; w.active = who === 'sol' ? 0 : 1; place(c, 54, 159); place(o, 53, 159); w.follow = true;
  let stage = 0, relic = false; const fn = (w2) => { for (const e of w2.events) if (e.type === 'relic') relic = true; };
  for (let i = 0; i < 60 * 40; i++) {
    const x = tx(c), y = feet(c); let inp = {};
    if (!bonus) { if (stage === 0) { inp.moveX = 1; if (x > 57.2) stage = 1; } else if (stage === 1) { if (y < 147.6) stage = 2; } else if (stage === 2) { inp.moveX = -1; if (x < 53.5 && c.ground) stage = 3; } else if (stage === 3) { inp.moveX = -1; if (y < 135.6) stage = 4; } else if (stage === 4) { inp.moveX = -1; if (x < 49 && c.ground) return { ok: true, t: i / 60 }; } }
    else { if (stage === 0) { inp.moveX = 1; if (x > 57.2) stage = 1; } else if (stage === 1) { inp.moveX = x < 58.6 ? 1 : 0; if (y < 132) stage = 2; } else if (stage === 2) { inp.moveX = 1; if (relic) return { ok: true, t: i / 60 }; } }
    w.step(1 / 60, mkInp(inp)); fn(w); w.events.length = 0;
  }
  return { ok: false, at: fmt(c) + ' stage ' + stage };
}
for (const who of ['sol', 'umbra']) { const r = chimney(who, false); ok(`C3: ${who} rides both updrafts to the hall floor`, r.ok, r.ok ? 't=' + r.t.toFixed(1) + 's' : r.at); }
for (const who of ['sol', 'umbra']) { const r = chimney(who, true); ok(`C3: ${who} can reach the bonus niche (secret r3)`, r.ok, r.ok ? 't=' + r.t.toFixed(1) + 's' : r.at); }

// ───────── 5. C4 thermals (5-tile gaps) ─────────
sec('C4', () => {
  const E = [44, 34, 24];   // west edge (tile x) of the stone each hop starts from; gaps are 5 tiles wide (x39-43, 29-33, 19-23)
  const planFor = (off) => { const p = [{ to: 44.6, tol: 0.4 }]; E.forEach((e) => p.push({ to: e - 5 - 1.0, jumpAt: e + off, tol: 0.5 })); p.push({ to: 12, tol: 1 }); return p; };
  for (const who of ['sol', 'umbra']) for (const off of [1.0, 0.0]) {
    const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 47, 135); place(who === 'sol' ? w.umbra : w.sol, 47, 135);
    const r = drive(w, { [who]: planFor(off) }, 16); ok(`C4: ${who} floats across all three 5-tile gaps (jump ${off} tile before the edge)`, survive(r), fmt(w[who]) + (r.dead ? ' DEAD' : ''));
  }
  const w = fresh(); w.active = 1; w.winds.length = 0; place(w.umbra, 47, 135); place(w.sol, 47, 135); const r = drive(w, { umbra: planFor(0.0) }, 10);
  ok('C4: without the updraft the 5-tile gap is impossible (the wind is the mechanic)', r.dead || !r.done, fmt(w.umbra));
  const w2 = fresh(); w2.active = 0; place(w2.sol, 35, 135); place(w2.umbra, 36, 135); run(w2, 3); ok('C4: nobody is lifted/pushed while standing on a stone', Math.abs(tx(w2.sol) - 35.25) < 0.6 && w2.deaths === 0, fmt(w2.sol));
});

// ───────── helpers for plank zig-zags ─────────
// plank i sits at column c_i (3 tiles: c..c+2); heroes hop from one to the next; `startX` = where the hero walks to before the first jump
function zigPlan(cols, startX, endTo) {
  const plan = []; let prevX = startX;
  cols.forEach((c, i) => { const cx = c + 1.5, dir = Math.sign(cx - prevX) || 1; const jumpAt = i === 0 ? prevX : (dir > 0 ? cols[i - 1] + 2.3 : cols[i - 1] + 0.7);
    plan.push({ to: cx, jumpAt, tol: 0.9 }); prevX = cx; });
  if (endTo !== undefined) plan.push({ to: endTo.to, jumpAt: endTo.jumpAt, tol: 0.5 });
  return plan;
}
const zigCols = (xl, xr, n) => Array.from({ length: n }, (_, i) => (i % 2 === 0 ? xl : xr));

// ───────── 6. C5→C6 connector, both heroes (7 planks, east end) ─────────
sec('C5', () => {
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 49, 117); place(who === 'sol' ? w.umbra : w.sol, 49, 117);
    const plan = zigPlan(zigCols(54, 58, 7), 52.3, { to: 48, jumpAt: 54.3 });
    const r = drive(w, { [who]: plan }, 40); ok(`C5: ${who} climbs the 7 planks to the lake hall (row 101)`, survive(r) && feet(w[who]) < 101.3 && feet(w[who]) > 100.5, fmt(w[who]) + ' t=' + r.t.toFixed(1)); }
  // both pits of the ice gauntlet, from the start rock, with the real ice under the hero's feet
  for (const who of ['sol', 'umbra']) for (const off of [0.0, 0.5]) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 14, 117); place(who === 'sol' ? w.umbra : w.sol, 14, 117);
    const r = drive(w, { [who]: [{ to: 29.5, jumpAt: 27 - off - 0.25, tol: 0.7 }, { to: 39.8, jumpAt: 37 - off - 0.25, tol: 0.7 }, { to: 48, tol: 0.5 }] }, 14);
    ok(`C5: ${who} clears both ice pits (jump ${off} tile before the edge)`, survive(r) && w[who].ground, fmt(w[who]) + (r.dead ? ' DEAD' : '')); }
  // sliding into the first pit is avoidable: run on the ice, release 3.5 tiles before the pit → stops before it
  { const w = fresh(); w.active = 0; place(w.sol, 18, 117); place(w.umbra, 18, 117); run(w, 0.9, () => ({ moveX: 1 })); let x = tx(w.sol); while (x < 23) { run(w, 1 / 60, () => ({ moveX: 1 })); x = tx(w.sol); w.umbra.x = w.sol.x; w.umbra.y = w.sol.y; } run(w, 2.5, () => ({ moveX: 0 }));
    ok('C5: releasing the stick 4 tiles before the pit stops you on the ice', w.deaths === 0 && tx(w.sol) < 26.9, fmt(w.sol)); }
});

// ───────── 7. C6 the thin-ice lake: leapfrog over crumbling stretches, timed lever, door ─────────
sec('C6', () => {
  const w = fresh(); w.active = 0; place(w.sol, 44, 101); place(w.umbra, 45, 101); let bad = false;
  const go = (who, x) => { const r = drive(w, { [who]: [{ to: x, tol: 0.35 }] }, 8, { noGlue: true, deaths0: w.deaths }); if (r.dead || !r.done) { bad = true; console.log('  stuck', who, x, fmt(w[who])); } };
  const wait = (sec) => { w.script = null; run(w, sec); };
  go('sol', 38.5); wait(3.2); go('umbra', 38);          // stretch A: Sol first, Umbra after the ice has come back
  go('sol', 35.5); go('umbra', 36.5); go('sol', 30); wait(3.2); go('umbra', 29.5);    // stretch B
  ok('C6: leapfrog over stretches A and B (rope 7 tiles) — nobody dies, both on island 2', !bad && w.deaths === 0 && tx(w.sol) > 25.5 && tx(w.sol) < 30.5 && tx(w.umbra) > 25.5 && tx(w.umbra) < 30.5, fmt(w.sol) + ' ' + fmt(w.umbra));
  // pull the timed lever on island 2 (hero Sol at the lever)
  place(w.sol, 29, 101); w.active = 0; w.step(1 / 60, mkInp({ interactPressed: true })); ok('C6: lever is timed and turns the door channel on', w.ch.thaw === true && w.levers.find((l) => l.ch === 'thaw').mode === 'timed');
  const t0 = w.t; go('sol', 20); wait(3.0); go('umbra', 20.5); go('sol', 12.5); go('umbra', 12.5);
  const used = w.t - t0; ok('C6: both pass stretch C and the door well inside the 14 s window', !bad && w.deaths === 0 && tx(w.sol) < 13.5 && tx(w.umbra) < 13.5 && used < 12, 'used ' + used.toFixed(1) + 's ' + fmt(w.sol) + ' ' + fmt(w.umbra));
  const w2 = fresh(); w2.active = 0; place(w2.sol, 28, 101); place(w2.umbra, 28, 101); w2.step(1 / 60, mkInp({ interactPressed: true })); run(w2, 15.5); ok('C6: the door closes again when the time is up', !w2.ch.thaw && w2.doors.find((d) => d.ch === 'thaw').open < 0.5);
  // thin ice gives way under a hero who stops, and returns
  const w3 = fresh(); w3.active = 0; place(w3.sol, 41, 101); w3.sol.x = 41.2 * TS; place(w3.umbra, 41, 101); const k = w3.crumbles.find((c) => c.x === 40); run(w3, 0.2); const t0c = k.st; run(w3, 1.0); const fell = k.st >= 1 || w3.deaths > 0; // (st 1 = cracking, 2 = gone) ok('C6: a thin-ice tile gives way under a hero who stops', t0c === 0 && fell, 'st=' + k.st);
  const w3b = fresh(); const k2 = w3b.crumbles[0]; k2.st = 2; k2.tm = 2.4; run(w3b, 3); ok('C6: and the ice comes back after a few seconds (no softlock)', k2.st === 0);
  // islands are safe resting places
  const w4 = fresh(); w4.active = 0; place(w4.sol, 36, 101); place(w4.umbra, 37, 101); run(w4, 3); ok('C6: ice islands are safe resting places', w4.deaths === 0 && w4.sol.ground, fmt(w4.sol));
  // planks up to the storm hall
  for (const who of ['sol', 'umbra']) { const w5 = fresh(); w5.active = who === 'sol' ? 0 : 1; place(w5[who], 8, 101); place(who === 'sol' ? w5.umbra : w5.sol, 8, 101);
    const r = drive(w5, { [who]: zigPlan(zigCols(10, 6, 7), 9.3, { to: 14, jumpAt: 8.4 }) }, 40); ok(`C6: ${who} climbs the 7 planks to the storm hall (row 85)`, survive(r) && feet(w5[who]) < 85.3 && feet(w5[who]) > 84.5, fmt(w5[who]) + ' t=' + r.t.toFixed(1)); }
});

// ───────── 8. C7 the storm ─────────
sec('C7', () => {
  const plan = (off) => [{ to: 25.5, jumpAt: 22 - off - 0.25, tol: 0.7 }, { to: 29.5, tol: 0.5 }, { to: 33, jumpAt: 30.9, tol: 0.9 }, { to: 36.8, jumpAt: 34 - off - 0.25, tol: 0.8 }];
  for (const who of ['sol', 'umbra']) for (const off of [0, 0.5]) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 16, 85); place(who === 'sol' ? w.umbra : w.sol, 16, 85);
    const r = drive(w, { [who]: plan(off) }, 14); ok(`C7: ${who} jumps pit 1, drops into the shelter, climbs out and jumps pit 2 (${off} tile early)`, survive(r) && w[who].ground && tx(w[who]) > 36, fmt(w[who]) + (r.dead ? ' DEAD' : '')); }
  // Sol climbs the 3-tile bluff, then both can jump pit 3 from the bluff
  { const w = fresh(); w.active = 0; place(w.sol, 36, 85); place(w.umbra, 36, 85); const r = drive(w, { sol: [{ to: 40.5, jumpAt: 37.4, tol: 1.0 }] }, 6); ok('C7: Sol hops onto the bluff (3 tiles)', survive(r) && feet(w.sol) < 82.3 && feet(w.sol) > 81.5, fmt(w.sol)); }
  { const w = fresh(); w.active = 1; place(w.umbra, 36, 85); place(w.sol, 36, 85); let best = 1e9; for (let i = 0; i < 100; i++) { w.step(1 / 60, mkInp({ moveX: 1, jumpPressed: i % 28 === 3, jumpHeld: i % 28 < 15 })); w.sol.x = w.umbra.x; w.sol.y = w.umbra.y; best = Math.min(best, feet(w.umbra)); } ok('C7: Umbra alone cannot climb the 3-tile bluff (needs the thread)', best > 82.4, 'best ' + best.toFixed(2)); }
  { const w = fresh(); w.active = 0; place(w.umbra, 37, 85); place(w.sol, 39, 82); w.sol.x = 39 * TS + 4; run(w, 0.4); run(w, 7, () => ({ interactHeld: true })); ok('C7: hoist lifts Umbra onto the bluff', feet(w.umbra) < 82.3 && w.umbra.ground, fmt(w.umbra)); }
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 42, 82); place(who === 'sol' ? w.umbra : w.sol, 42, 82); const r = drive(w, { [who]: [{ to: 45.5, tol: 0.5 }, { to: 48.8, jumpAt: 45.6, tol: 0.7 }, { to: 51, tol: 0.5 }] }, 8); ok(`C7: ${who} walks off the bluff and jumps pit 3`, survive(r), fmt(w[who])); }
  // the wind never pushes a hero standing on the floor (no drifting into the thorns), in the shelter either
  { const w = fresh(); w.active = 0; place(w.sol, 24, 85); place(w.umbra, 25, 85); run(w, 4); ok('C7: a hero waiting beside the pit is not blown into it', w.deaths === 0 && Math.abs(tx(w.sol) - 24.25) < 0.7, fmt(w.sol)); }
  { const w = fresh(); w.active = 0; place(w.sol, 29, 87); place(w.umbra, 30, 87); run(w, 4); ok('C7: the shelter pocket is calm', w.deaths === 0 && Math.abs(tx(w.sol) - 29.25) < 0.5, fmt(w.sol)); }
  // planks to the ruins (7 planks, east end)
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 49, 85); place(who === 'sol' ? w.umbra : w.sol, 49, 85); const r = drive(w, { [who]: zigPlan(zigCols(54, 58, 7), 52.3, { to: 48, jumpAt: 54.3 }) }, 40);
    ok(`C7: ${who} climbs the 7 planks to the ruins hall (row 69)`, survive(r) && feet(w[who]) < 69.3 && feet(w[who]) > 68.5, fmt(w[who]) + ' t=' + r.t.toFixed(1)); }
});

// ───────── 9. C8 the frozen ruins: ice-blooms (Sol), shadow gate + lever (Umbra) ─────────
sec('C8', () => {
  const hops = [[40.5, 37.5, 40.3], [37.5, 33.5, 36.4], [33.5, 29.5, 32.4], [29.5, 25.5, 28.4], [25.5, 21.5, 24.4], [21.5, 17.5, 20.4]];   // [from, to, jumpAt]
  const w = fresh(); w.active = 0; place(w.sol, 41, 69); place(w.umbra, 42, 69); let bad = false, n = 0; const pulse = () => { w.script = null; w.step(1 / 60, mkInp({ abilityPressed: true })); run(w, 1.3); };
  // 0. before any light the blooms are not there: Sol cannot hop onto the first one
  { const w0 = fresh(); w0.active = 0; place(w0.sol, 41, 69); place(w0.umbra, 41, 69); const r = drive(w0, { sol: [{ to: 37.5, jumpAt: 40.3, tol: 0.8 }] }, 4); ok('C8: the blooms are invisible and solid-less until Sol pulses (first hop falls)', r.dead || !r.done); }
  for (const [from, to, j] of hops) { pulse(); const r = drive(w, { sol: [{ to: to, jumpAt: j, tol: 0.8 }] }, 4, { noGlue: false, deaths0: w.deaths }); if (r.dead || !r.done) { bad = true; console.log('  hop failed', from, to, fmt(w.sol)); break; } n++; place(w.umbra, Math.floor(tx(w.sol)), Math.round(feet(w.sol))); }
  ok('C8: Sol pulses at every stop and crosses the five blooms to the west floor', !bad && n === 6 && tx(w.sol) < 18.5 && feet(w.sol) > 68.5, 'hops ' + n + ' ' + fmt(w.sol));
  ok('C8: the blooms are permanent', w.ghosts.filter((g) => g.perm).every((g) => g.vis > 100));
  // Umbra then simply walks across the grown blooms
  const w2 = fresh(); w2.ghosts.forEach((g) => { g.vis = 9999; g.grow = 1; }); w2.active = 1; place(w2.umbra, 41, 69); place(w2.sol, 41, 69); let ok2 = true; for (const [from, to, j] of hops) { const r = drive(w2, { umbra: [{ to: to, jumpAt: j, tol: 0.8 }] }, 4); if (r.dead || !r.done) { ok2 = false; console.log('  umbra hop failed', from, to, fmt(w2.umbra)); break; } }
  ok('C8: Umbra crosses the grown blooms (Sol makes the path for both)', ok2, fmt(w2.umbra));
  // shadow gate: only Umbra's shade passes; the lever behind it opens the gate for everybody
  { const w3 = fresh(); w3.active = 0; place(w3.sol, 17, 69); place(w3.umbra, 18, 69); w3.sol.x = 16.4 * TS; run(w3, 2.5, () => ({ moveX: -1 })); ok('C8: Sol is stopped by the shadow gate', tx(w3.sol) > 15.8, fmt(w3.sol));
    w3.active = 1; place(w3.umbra, 17, 69); place(w3.sol, 17, 69); w3.step(1 / 60, mkInp({ abilityPressed: true })); run(w3, 1.3, () => ({ moveX: -1 })); ok('C8: Umbra (✦ shade) walks through the gate', tx(w3.umbra) < 14.2, fmt(w3.umbra));
    place(w3.umbra, 13, 69); w3.umbra.x = 13 * TS + 4; w3.step(1 / 60, mkInp({ interactPressed: true })); run(w3, 0.3); ok('C8: the lever behind the gate opens it for all', w3.ch.rune8 === true);
    w3.active = 0; place(w3.sol, 17, 69); w3.follow = false; run(w3, 2.5, () => ({ moveX: -1 })); ok('C8: Sol now walks through the open gate', tx(w3.sol) < 12.5, fmt(w3.sol)); }
  // planks up to the summit hall (7 planks, west end, right column first)
  for (const who of ['sol', 'umbra']) { const w5 = fresh(); w5.active = who === 'sol' ? 0 : 1; place(w5[who], 8, 69); place(who === 'sol' ? w5.umbra : w5.sol, 8, 69);
    const r = drive(w5, { [who]: zigPlan(zigCols(10, 6, 7), 9.3, { to: 14, jumpAt: 8.4 }) }, 40); ok(`C8: ${who} climbs the 7 planks to the summit hall (row 53)`, survive(r) && feet(w5[who]) < 53.3 && feet(w5[who]) > 52.5, fmt(w5[who]) + ' t=' + r.t.toFixed(1)); }
});

// ───────── 10. C9 the summit run: ice + headwind + pit, timed door ─────────
sec('C9', () => {
  for (const who of ['sol', 'umbra']) for (const off of [0, 0.5]) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 15, 53); place(who === 'sol' ? w.umbra : w.sol, 15, 53);
    const r = drive(w, { [who]: [{ to: 33.8, jumpAt: 31 - off - 0.25, tol: 0.7 }, { to: 38, tol: 0.4 }] }, 10); ok(`C9: ${who} jumps the ice pit in the headwind (${off} tile early)`, survive(r) && w[who].ground, fmt(w[who]) + (r.dead ? ' DEAD' : '')); }
  // the bridge of thin ice x39-44 (three tiles of crumble): reachable and passable at a run, rest on ice islands
  { const w = fresh(); w.active = 0; w.follow = true; place(w.sol, 16, 53); place(w.umbra, 14, 53); run(w, 0.3); w.step(1 / 60, mkInp({ interactPressed: true })); ok('C9: the sprint lever is timed and on', w.ch.sprint === true);
    let tBoth = null, died = false, jumpedPit = false;
    for (let i = 0; i < 60 * 16; i++) { const s = w.sol; const jump = s.ground && tx(s) > 30.4 && tx(s) < 31.2 && !jumpedPit; if (jump) jumpedPit = true; w.step(1 / 60, mkInp({ moveX: 1, jumpPressed: jump, jumpHeld: !s.ground || jump })); if (w.deaths) { died = true; break; } if (tx(w.sol) > 49.3 && tx(w.umbra) > 49.3 && tBoth === null) tBoth = i / 60; if (tBoth !== null) break; }
    ok('C9: Sol leads, the follower AI keeps up — both through the door before it closes (14 s)', !died && tBoth !== null && tBoth < 12, died ? 'died ' + fmt(w.sol) + ' ' + fmt(w.umbra) : 'both through at ' + (tBoth === null ? 'never ' + fmt(w.umbra) : tBoth.toFixed(1)) + 's'); }
  { const w = fresh(); w.active = 0; place(w.sol, 16, 53); place(w.umbra, 16, 53); w.step(1 / 60, mkInp({ interactPressed: true })); run(w, 15.5); ok('C9: the door closes again when the time is up', !w.ch.sprint && w.doors.find((d) => d.ch === 'sprint').open < 0.5); }
  // thin-ice bridge, hero crossing steadily
  { const w = fresh(); w.active = 0; place(w.sol, 37, 53); place(w.umbra, 37, 53); const r = drive(w, { sol: [{ to: 46.5, tol: 0.5 }] }, 6); ok('C9: crossing the thin-ice bridge at a run is safe', survive(r), fmt(w.sol)); }
  // planks up to the altar (7 planks, east end)
  for (const who of ['sol', 'umbra']) { const w = fresh(); w.active = who === 'sol' ? 0 : 1; place(w[who], 50, 53); place(who === 'sol' ? w.umbra : w.sol, 50, 53); w.ch.sprint = true; const r = drive(w, { [who]: zigPlan(zigCols(54, 58, 7), 52.3, { to: 48, jumpAt: 54.3 }) }, 40);
    ok(`C9: ${who} climbs the 7 planks to the altar hall (row 37)`, survive(r) && feet(w[who]) < 37.3 && feet(w[who]) > 36.5, fmt(w[who]) + ' t=' + r.t.toFixed(1)); }
});

// ───────── 11. C10 the altar, the tower and the exit ─────────
sec('C10', () => {
  // standing on the altar stone / dais puts the active hero inside the story zone of the revelation
  const lv = LV(); const beat = C.STORY_DATA.chapters[N - 1].beats.find((b) => b.id === 'altar3'); const z = beat.on.zone;
  const w = fresh(); const inZone = (c) => { const tX = w.cx(c) / TS, tY = w.cy(c) / TS; return tX >= z[0] && tX <= z[2] + 1 && tY >= z[1] && tY <= z[3] + 1; };
  place(w.sol, 28, 35); place(w.umbra, 36, 35); ok('C10: the altar zone covers both ends of the dais', inZone(w.sol) && inZone(w.umbra));
  place(w.sol, 32, 33); ok('C10: ...and the altar stone', inZone(w.sol));
  place(w.sol, 20, 37); ok('C10: but not the far hall', !inZone(w.sol));
  // crossing the dais + altar stone (Umbra's 2-tile steps)
  for (const who of ['sol', 'umbra']) { const w2 = fresh(); w2.active = who === 'sol' ? 0 : 1; place(w2[who], 46, 37); place(who === 'sol' ? w2.umbra : w2.sol, 46, 37);
    const r = drive(w2, { [who]: [{ to: 40.2, jumpAt: 41.6, tol: 0.8 }, { to: 32.5, jumpAt: 35.6, tol: 0.8 }, { to: 28.5, tol: 0.6 }, { to: 22.2, tol: 0.8 }, { to: 14, tol: 1 }] }, 20);
    ok(`C10: ${who} crosses the dais and the altar stone`, survive(r) && feet(w2[who]) > 36.5, fmt(w2[who]) + ' t=' + r.t.toFixed(1)); }
  // the tower: 10 planks to the gate of light; both heroes standing on the top plank win
  for (const who of ['sol', 'umbra']) { const w3 = fresh(); w3.active = who === 'sol' ? 0 : 1; place(w3[who], 14, 37); place(who === 'sol' ? w3.umbra : w3.sol, 14, 37);
    const r = drive(w3, { [who]: zigPlan(zigCols(10, 6, 10), 13.6) }, 50); ok(`C10: ${who} climbs the 10 planks of the tower`, survive(r) && feet(w3[who]) < 17.3 && feet(w3[who]) > 16.5, fmt(w3[who]) + ' t=' + r.t.toFixed(1)); }
  { const w4 = fresh(); w4.active = 0; place(w4.sol, 6, 17); place(w4.umbra, 7, 17); w4.sol.x = 6.4 * TS; w4.umbra.x = 7.6 * TS; run(w4, 1); ok('C10: both heroes on the top plank reach the exit gate (win)', w4.won === true); }
  // secrets are collectable with the intended hero
  { const w5 = fresh(); w5.active = 0; place(w5.sol, 60, 159); place(w5.umbra, 59, 159); let got = null; for (let i = 0; i < 200; i++) { w5.step(1 / 60, mkInp({ moveX: 1 })); for (const e of w5.events) if (e.type === 'relic') got = e.id; w5.events.length = 0; w5.umbra.x = w5.sol.x; w5.umbra.y = w5.sol.y; } ok('C10/r1: walking through the cracked wall at the chimney foot finds the memory', got === 'r1', String(got) + ' ' + fmt(w5.sol)); }
  { const w6 = fresh(); w6.active = 1; place(w6.umbra, 8, 135); place(w6.sol, 8, 135); w6.step(1 / 60, mkInp({ abilityPressed: true })); let got = null; for (let i = 0; i < 90; i++) { w6.step(1 / 60, mkInp({ moveX: -1 })); for (const e of w6.events) if (e.type === 'relic') got = e.id; w6.events.length = 0; w6.sol.x = w6.umbra.x; w6.sol.y = w6.umbra.y; } ok('C10/r2: Umbra\'s shade slips through the gate and finds the memory', got === 'r2', String(got) + ' ' + fmt(w6.umbra));
    const w7 = fresh(); w7.active = 0; place(w7.sol, 8, 135); place(w7.umbra, 8, 135); run(w7, 2.5, () => ({ moveX: -1 })); ok('C10/r2: Sol cannot enter the gated nook', tx(w7.sol) > 5); }
});

// ───────── 12. checkpoints: respawn is safe for both heroes ─────────
sec('CP', () => {
  const w0 = fresh(); for (const k of w0.cps) { const w = fresh(); w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); run(w, 1.4);
    const bad = w.chars.filter((c) => c.dead || !c.ground || w.inSolid(c, w.solidRects(c)) || w.deaths > 0); ok(`checkpoint ${k.id} (${k.x},${k.y + 1}) respawn is safe`, bad.length === 0, bad.map(fmt).join(' ')); }
  // exit is reachable & is the last thing: win requires both heroes near
  const w = fresh(); ok('exit gate exists near the top', !!w.exit && w.exit.y < 20, w.exit ? w.exit.x + ',' + w.exit.y : 'none');
  // save → load restores checkpoint, levers (latched) and blooms
  { const w1 = fresh(); w1.save.cp = 5; w1.shardsGot.add('s2'); w1.save.shards = [...w1.shardsGot]; w1.ghosts.forEach((g) => { g.vis = 9999; }); w1.save.blooms = w1.ghosts.filter((g) => g.perm).map((g) => g.x + ':' + g.y); const js = JSON.parse(JSON.stringify(w1.save)); const w2 = new World(LV(), js); run(w2, 0.5);
    ok('save/load restores checkpoint, shards and grown blooms', w2.cpPos.id === 5 && w2.shards.find((s) => s.id === 's2').got && w2.ghosts.filter((g) => g.perm).every((g) => g.vis > 100)); }
});

console.log(fail ? fail + ' FAILED' : 'ALL PASS');
process.exitCode = fail ? 1 : 0;
