// Partner-AI checks (World.aiCmd): physics mirror fidelity, checkpoint-to-checkpoint following through all 5 chapters, targeted gimmick tests.
// usage: node tools/ai_check.cjs [--quick] [--ch=N] [--verbose]      (exit code 1 on failure)
const { C, World, TS, mkInp } = require('./sim.cjs');
const { analyse } = require('./reach.cjs');
const PH = C.PH, L_DEF0 = PH.L_DEF;
const argv = process.argv.slice(2), quick = argv.includes('--quick'), verbose = argv.includes('--verbose');
const onlyCh = (argv.find((a) => a.startsWith('--ch=')) || '').slice(5), onlySeg = (argv.find((a) => a.startsWith('--seg=')) || '').slice(6);
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };
const place = (c, tx, floorRow, off = 4) => { c.x = tx * TS + off; c.y = floorRow * TS - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = null; };
const fmt = (c) => `(${((c.x + 4) / TS).toFixed(1)},${((c.y + 11) / TS).toFixed(1)})${c.ground ? 'G' : ''}`;

// ───────── 1. the AI's physics mirror (_aiPhys) must match the engine (_moveChar) exactly ─────────
{
  let maxErr = 0, frames = 0;
  for (const n of [1, 3, 5]) for (const id of ['sol', 'umbra']) {
    PH.L_DEF = 1e6; const w = new World(C.LEVELS[n - 1]()); w.L = 1e6; w.sol.asleep = w.umbra.asleep = 0; w.follow = false; w.active = id === 'sol' ? 0 : 1;
    const c = w[id], o = id === 'sol' ? w.umbra : w.sol; let seed = 7 + n;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    let cmd = [0, false, false];
    for (let i = 0; i < 1500; i++) {
      if (i % 9 === 0) cmd = [[-1, -0.5, 0, 0.5, 1][Math.floor(rnd() * 5)], rnd() < 0.3, rnd() < 0.6];
      const s = w._aiState(c), rects = w.solidRects(c);
      // the engine applies gravity zones before moving; skip frames where that happens
      let gz = 1; for (const z of w.gravs) if (w.cx(c) > z.rx && w.cx(c) < z.rx + z.rw && w.cy(c) > z.ry && w.cy(c) < z.ry + z.rh) gz = z.dir || -1;
      o.x = c.x + 200; o.y = c.y - 200; o.vx = o.vy = 0; w.L = 1e6;
      w.step(1 / 60, mkInp({ moveX: cmd[0], jumpPressed: cmd[1], jumpHeld: cmd[2] }));
      if (c.dead || w.respawnT > 0 || gz !== s.g || c.gref) { if (w.respawnT > 0) w.respawnT = 0.0001; continue; }
      w._aiPhys(s, cmd[0], cmd[1], cmd[2], rects);
      if (Math.abs(c.vy - s.vy) > 1e-6 && Math.abs(c.vy - s.vy) > 50) continue; // spring kicked in during _hazards (handled by _aiHaz)
      maxErr = Math.max(maxErr, Math.abs(c.x - s.x), Math.abs(c.y - s.y)); frames++;
    }
  }
  PH.L_DEF = L_DEF0;
  ok('AI physics mirror matches the engine step', maxErr < 1e-6 && frames > 3000, `frames=${frames} maxErr=${maxErr.toExponential(1)}`);
}

if (!onlyCh) {
// ───────── 2. targeted gimmick tests on synthetic rooms (floor top = row 25, heroes stand in row 24) ─────────
function mk(fn, W = 40, H = 30) {
  const tiles = new Uint8Array(W * H); const ents = [];
  const fill = (x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) tiles[y * W + x] = v; };
  fill(0, 0, W - 1, 0, 1); fill(0, H - 1, W - 1, H - 1, 1); fill(0, 0, 0, H - 1, 1); fill(W - 1, 0, W - 1, H - 1, 1); fill(1, 25, W - 2, H - 2, 1);
  fn({ fill, E: (o) => ents.push(o) });
  PH.L_DEF = 1e6; const w = new World({ id: 98, W, H, tiles, ents, start: { sol: { x: 3 * TS, y: 24 * TS }, umbra: { x: 5 * TS, y: 24 * TS } }, name: 't', biome: 'cave', zoneSet: 'cave', startRow: 24 }); PH.L_DEF = L_DEF0;
  w.L = 1e6; w.sol.asleep = w.umbra.asleep = 0; return w;
}
// partner (pid) at (px,prow), active at (ax,arow); run; returns {arrived, dead, minX, maxX}
function follow(name, w, pid, px, prow, ax, arow, sec, extra) {
  const p = w[pid], a = pid === 'sol' ? w.umbra : w.sol; w.active = a === w.sol ? 0 : 1; w.follow = true;
  place(p, px, prow + 1); place(a, ax, arow + 1);
  let arrived = null, near = 0, minX = 1e9, maxX = -1e9, used = {};
  PH.L_DEF = 1e6;
  for (let i = 0; i < sec * 60 && !w.deaths; i++) { w.step(1 / 60, mkInp({})); w.L = 1e6; for (const e of w.events) used[e.type] = (used[e.type] || 0) + 1; w.events.length = 0;
    minX = Math.min(minX, w.cx(p) / TS); maxX = Math.max(maxX, w.cx(p) / TS);
    near = p.ground && Math.abs(w.cx(p) - w.cx(a)) / TS <= 4.2 && Math.abs(p.y - a.y) / TS <= 1.2 ? near + 1 : 0; if (near >= 30) { arrived = i / 60; break; } }
  PH.L_DEF = L_DEF0;
  const r = { arrived, dead: w.deaths > 0, minX, maxX, used, at: fmt(p) };
  const good = !r.dead && arrived !== null && (!extra || extra(r, w));
  ok(name, good, `${r.dead ? 'DIED' : arrived !== null ? 'arrived ' + arrived.toFixed(1) + 's' : 'not arrived'} at ${r.at}`);
  return r;
}
for (const pid of ['umbra', 'sol']) {
  // spring chain: floor → spring → mid block (top row 20) → spring → high ledge (top row 14): 11 tiles up, impossible by jumping
  follow(`${pid}: spring chain (2 springs, 11 tiles up)`, mk(({ fill, E }) => { fill(17, 20, 23, 24, 1); fill(26, 14, 38, 24, 1); E({ t: 'spring', x: 14, y: 24, power: 430 }); E({ t: 'spring', x: 22, y: 19, power: 430 }); }),
    pid, 5, 24, 32, 13, 40, (r) => r.used.spring >= 2);
  // auto mover over a thorn chasm
  follow(`${pid}: rides an auto mover across a thorn chasm`, mk(({ fill, E }) => { fill(12, 25, 27, 27, 0); fill(12, 28, 27, 28, 3); E({ t: 'lift', auto: true, x: 12, y: 25, w: 3, x2: 25, y2: 25, speed: 40, pause: 1.5, phase: 1 }); }),
    pid, 4, 24, 33, 24, 45);
  // vertical lift up a shaft (6 tiles)
  follow(`${pid}: rides an auto lift up a shaft`, mk(({ fill, E }) => { fill(20, 18, 38, 24, 1); E({ t: 'lift', auto: true, x: 17, y: 25, w: 3, x2: 17, y2: 18, speed: 40, pause: 1.5 }); fill(17, 25, 19, 25, 0); }),
    pid, 4, 24, 30, 17, 45);
  // saw gallery: three saws sweeping the corridor floor up and down
  follow(`${pid}: crosses a saw gallery inside the safe windows`, mk(({ E }) => { E({ t: 'saw', x: 12, y: 19, x2: 12, y2: 24, speed: 45 }); E({ t: 'saw', x: 18, y: 19, x2: 18, y2: 24, speed: 45, phase: 0.6 }); E({ t: 'saw', x: 24, y: 24, x2: 28, y2: 24, speed: 30, phase: 0.3 }); }),
    pid, 4, 24, 34, 24, 45);
  // press hall: three pistons slamming to the floor, different phases
  follow(`${pid}: crosses a press hall, never waits under a press`, mk(({ E }) => { for (const [x, ph] of [[12, 0], [17, 0.33], [22, 0.66]]) E({ t: 'press', x, y: 19, w: 2, h: 1, drop: 5, period: 2.4, phase: ph }); }),
    pid, 4, 24, 32, 24, 45);
  // ice slide toward a thorn pit: the active hero stands at the pit's edge; the partner must brake early and stop before it
  follow(`${pid}: ice run toward a thorn pit brakes in time`, mk(({ fill }) => { fill(2, 25, 22, 25, 6); fill(23, 25, 26, 27, 0); fill(23, 27, 26, 27, 3); }),
    pid, 3, 24, 21, 24, 30, (r) => r.maxX < 22.9);
  // headwind corridor (fx -300 = 75 px/s against the 96 px/s run) with a pit in it
  follow(`${pid}: walks a headwind corridor and jumps the pit in it`, mk(({ fill, E }) => { E({ t: 'wind', x: 8, y: 15, w: 24, h: 10, fx: -300, fy: 0 }); fill(18, 25, 19, 27, 0); fill(18, 27, 19, 27, 3); }),
    pid, 4, 24, 34, 24, 45);
}
{ // wait (follow off) in a tailwind blowing toward thorns: the partner must lean into it and not be blown in
  const w = mk(({ fill, E }) => { E({ t: 'wind', x: 5, y: 15, w: 26, h: 10, fx: 300, fy: 0 }); fill(27, 24, 30, 24, 3); });
  place(w.umbra, 24, 25); place(w.sol, 3, 25); w.active = 0; w.follow = false; let maxX = 0;
  PH.L_DEF = 1e6; for (let i = 0; i < 300; i++) { w.step(1 / 60, mkInp({})); w.L = 1e6; maxX = Math.max(maxX, w.cx(w.umbra) / TS); } PH.L_DEF = L_DEF0;
  ok('stay mode: holds position against a tailwind blowing toward thorns', w.deaths === 0 && maxX < 25.5, 'maxX=' + maxX.toFixed(2));
}
{ // wait (follow off) on a saw path: the partner steps aside instead of being cut
  const w = mk(({ E }) => E({ t: 'saw', x: 12, y: 24, x2: 22, y2: 24, speed: 30, phase: 0 }));
  place(w.umbra, 18, 25); place(w.sol, 4, 25); w.active = 0; w.follow = false;
  PH.L_DEF = 1e6; for (let i = 0; i < 600; i++) { w.step(1 / 60, mkInp({})); w.L = 1e6; } PH.L_DEF = L_DEF0;
  ok('stay mode: steps out of a saw path and survives', w.deaths === 0 && !w._aiInSweep(w._aiNav(w.umbra), w.umbra), fmt(w.umbra));
}
{ // stay mode: does not wander off when nothing threatens it
  const w = mk(() => {}); place(w.umbra, 18, 25); place(w.sol, 4, 25); w.active = 0; w.follow = false; const x0 = w.umbra.x;
  PH.L_DEF = 1e6; for (let i = 0; i < 300; i++) w.step(1 / 60, mkInp({ moveX: i < 60 ? 1 : 0 })); PH.L_DEF = L_DEF0;
  ok('stay mode: stands still', Math.abs(w.umbra.x - x0) < 0.5 && w.deaths === 0, fmt(w.umbra));
}
{ // social: follows to a comfortable distance (not on top of the hero), then stands still facing it — no jitter
  const w = mk(() => {}); w.active = 0; w.follow = true; place(w.sol, 25, 25); place(w.umbra, 5, 25); let moves = 0, last = null; PH.L_DEF = 1e6;
  for (let i = 0; i < 600; i++) { w.step(1 / 60, mkInp({})); if (i > 300) { const m = Math.sign(Math.round(w.umbra.vx)); if (last !== null && m !== last) moves++; last = m; } } PH.L_DEF = L_DEF0;
  const d = Math.abs(w.cx(w.sol) - w.cx(w.umbra)) / TS;
  ok('social: settles 1–3.5 tiles from the hero, faces it, no jitter', d >= 0.9 && d <= 3.6 && moves === 0 && Math.abs(w.umbra.vx) < 1 && w.umbra.face === 1, 'dist=' + d.toFixed(2) + ' dirChanges=' + moves);
}
{ // thread: while the active hero reels, the partner goes limp (no input)
  const w = mk(() => {}); w.active = 0; w.follow = true; place(w.sol, 20, 25); place(w.umbra, 8, 25); w.L = 112; PH.L_DEF = L_DEF0; let fought = 0;
  for (let i = 0; i < 120; i++) { w.step(1 / 60, mkInp({ interactHeld: true })); if (w.umbra.cmd && w.umbra.cmd.mx !== 0) fought++; }
  ok('thread: limp while being reeled in', fought === 0, 'frames with input=' + fought);
}
}
// ───────── 3. checkpoint pairs: partner at cp k, stationary active hero at cp k+1, thread made unlimited ─────────
const SOLVE = (w) => { // the player is assumed to have solved the room: every channel on, every ghost/bloom shown (gates stay shut: Umbra's shade)
  const chs = new Set(); for (const k of ['levers', 'plates', 'sensors', 'lanterns', 'doors', 'lifts']) for (const e of w[k]) if (e.ch) chs.add(e.ch);
  const orig = w._channels.bind(w); w._channels = () => { orig(); for (const ch of chs) w.ch[ch] = true; };
  w._channels(); w.ghosts.forEach((g) => (g.vis = 9999, g.grow = 1));
};
const BAD_LINK = /hoist|grav|gate|shadow/i;
function classify(n, id, from, to) { // independent reachability bot (tools/reach.cjs): can this hero alone get from `from` to `to` (gravity zones walled off)?
  const orig = C.LEVELS[n - 1];
  C.LEVELS[n - 1] = () => { const L = orig(); L.start = { sol: { x: from[0] * TS, y: from[1] * TS }, umbra: { x: from[0] * TS, y: from[1] * TS } };
    for (const e of L.ents) if (e.t === 'grav') for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) L.tiles[y * L.W + x] = 1;
    return L; };
  try {
    const links = (orig().links || []).filter((l) => !BAD_LINK.test(l[4] || ''));
    const has = (res, tx, ty) => { for (const nd of res.nodes.values()) if (Math.abs(nd.x - tx * TS) < 20 && Math.abs(nd.y + 11 - ty * TS) < 7) return true; return false; };
    const starts = [], used = new Set(); let res = analyse(id, { chapter: n, starts });
    for (let round = 0; round < 8; round++) { let added = false;
      for (const [x1, y1, x2, y2] of links) { const k = [x1, y1, x2, y2].join(); if (used.has(k)) continue; if (has(res, x1, y1) || has(res, x1 + 1, y1) || has(res, x1 - 1, y1)) { used.add(k); starts.push([x2, y2]); added = true; } }
      if (!added) break; res = analyse(id, { chapter: n, starts }); }
    return has(res, to[0], to[1] + 1);
  } finally { C.LEVELS[n - 1] = orig; }
}
function pairRun(n, pid, from, to, maxSec) {
  PH.L_DEF = 1e6;
  try {
    const w = new World(C.LEVELS[n - 1]()); w.sol.asleep = w.umbra.asleep = 0; w.follow = true; w.L = 1e6; SOLVE(w);
    const p = w[pid], a = pid === 'sol' ? w.umbra : w.sol; w.active = a === w.sol ? 0 : 1;
    place(p, from[0], from[1] + 1); place(a, to[0], to[1] + 1);
    let near = 0, rescues = 0, arrived = null; const t0 = Date.now();
    for (let i = 0; i < maxSec * 60; i++) {
      w.step(1 / 60, mkInp({}));
      for (const e of w.events) if (e.type === 'rescue') rescues++; w.events.length = 0;
      if (w.deaths) break;
      const dx = Math.abs(w.cx(p) - w.cx(a)) / TS, dy = Math.abs(p.y + p.h - a.y - a.h) / TS;
      near = p.ground && dx <= 4.2 && dy <= 1.2 ? near + 1 : 0;
      if (near >= 30) { arrived = i / 60; break; }
    }
    return { arrived, dead: w.deaths > 0, rescues, at: fmt(p), ms: Date.now() - t0, stats: w.aiStats };
  } finally { PH.L_DEF = L_DEF0; }
}
const table = [], cpuTot = { calls: 0, ms: 0, max: 0 };
for (let n = 1; n <= 5; n++) {
  if (argv.includes('--targeted') || (onlyCh && +onlyCh !== n)) continue;
  const L = C.LEVELS[n - 1](), cps = L.ents.filter((e) => e.t === 'cp').sort((a, b) => a.id - b.id);
  const pts = [[Math.floor((L.start.sol.x + 4) / TS), Math.round(L.start.sol.y / TS), 'start'], ...cps.map((c) => [c.x, c.y, 'cp' + c.id])];
  for (const pid of ['umbra', 'sol']) for (let k = 0; k + 1 < pts.length; k++) {
    if ((quick && k % 3) || (onlySeg && pts[k][2] !== onlySeg)) continue;
    const from = pts[k], to = pts[k + 1], solo = classify(n, pid, from, to);
    const r = pairRun(n, pid, from, to, 45);
    for (const q of ['calls', 'ms']) cpuTot[q] += r.stats ? r.stats[q] : 0; cpuTot.max = Math.max(cpuTot.max, r.stats ? r.stats.max : 0);
    table.push({ n, pid, seg: from[2] + '→' + to[2], solo, ...r });
    if (verbose || (solo && r.arrived === null) || r.dead) console.log(`  ch${n} ${pid.padEnd(5)} ${(from[2] + '→' + to[2]).padEnd(11)} ${solo ? 'solo' : 'wait'} ${r.dead ? 'DIED' : r.arrived !== null ? 'arrived ' + r.arrived.toFixed(1) + 's' : 'not arrived'} at ${r.at} rescues=${r.rescues} (${r.ms}ms)`);
  }
}
if (table.length) {
  console.log('\n chapter | hero  | solo pairs | arrived | rate  | thread/gated pairs (waited) | deaths | rescues');
  const rows = []; for (let n = 1; n <= 5; n++) for (const pid of ['umbra', 'sol']) rows.push([n, pid]);
  const agg = (f) => { const s = table.filter(f), so = s.filter((r) => r.solo), ar = so.filter((r) => r.arrived !== null);
    return { s, so, ar, rate: so.length ? ar.length / so.length : 1, deaths: s.filter((r) => r.dead).length, resc: s.reduce((a, r) => a + r.rescues, 0), waitArr: s.filter((r) => !r.solo && r.arrived !== null).length }; };
  for (const [n, pid] of rows) { const g = agg((r) => r.n === n && r.pid === pid); if (!g.s.length) continue;
    console.log(`   ${n}     | ${pid.padEnd(5)} | ${String(g.so.length).padStart(10)} | ${String(g.ar.length).padStart(7)} | ${(g.rate * 100).toFixed(0).padStart(4)}% | ${String(g.s.length - g.so.length).padStart(5)} (arrived anyway: ${g.waitArr})${' '.repeat(5)} | ${g.deaths}      | ${g.resc}`); }
  const all = agg(() => true), um = agg((r) => r.pid === 'umbra'), so = agg((r) => r.pid === 'sol');
  console.log(`  total: ${all.ar.length}/${all.so.length} solo pairs arrived (${(all.rate * 100).toFixed(1)}%), deaths ${all.deaths}, rescues ${all.resc};  AI cpu: ${(cpuTot.ms / Math.max(1, cpuTot.calls) * 1000).toFixed(1)} µs/frame avg, worst frame ${cpuTot.max.toFixed(2)} ms`);
  ok('cp pairs: zero partner deaths', all.deaths === 0, 'deaths=' + all.deaths);
  ok('cp pairs: arrival ≥ 95% on solo-reachable pairs', all.rate >= 0.95, (all.rate * 100).toFixed(1) + '%');
  ok('cp pairs: Umbra arrival ≥ 95%', um.rate >= 0.95, (um.rate * 100).toFixed(1) + '% (' + um.ar.length + '/' + um.so.length + ')');
  ok('cp pairs: Sol arrival ≥ 95%', so.rate >= 0.95, (so.rate * 100).toFixed(1) + '% (' + so.ar.length + '/' + so.so.length + ')');
}
console.log(fail ? fail + ' FAILED' : 'AI ALL PASS');
process.exitCode = fail ? 1 : 0;
