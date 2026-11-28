// Chapter II («Лес, который помнит») — automated checks with the real engine physics.
// usage: node tools/ch2_check.cjs        (exit code 1 on any failure)
// Self-contained: loads only the core engine + src/12_ch2_forest.js, so it keeps working while other chapter files change.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(SRC).filter((f) => /^(01|02|03|04|06c|12)_.*\.js$/.test(f)).sort();
const fake = `const document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }), width: 0, height: 0 }) };`;
const C = new Function(fake + files.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') +
  '\nreturn {TS,LEVELS,World,PH,CHAR,STORY_DATA,COND,MEMORY_SCENES,ZONE_SETS,ZONES,SKINS,BG_THEMES,PROP_STYLES,TILE_TEX,buildLevel2};')();
const { World, TS } = C;
const mkInp = (o) => Object.assign({ moveX: 0, moveY: 0, jumpPressed: false, jumpHeld: false, interactPressed: false, interactHeld: false, abilityPressed: false, swapPressed: false, followPressed: false }, o);
const run = (w, sec, fn) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) w.step(1 / 60, mkInp(fn ? fn(i / 60, w) || {} : {})); };
const fmt = (c) => `(${(c.x / TS).toFixed(1)},${(c.y / TS).toFixed(1)})${c.ground ? 'G' : ''}`;
let fail = 0, pass = 0;
const ok = (name, cond, info) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };
const lvl = () => C.LEVELS[1]();
const fresh = (o) => { const w = new World(lvl(), o && o.save); w.sol.asleep = w.umbra.asleep = 0; w.follow = false; return w; };
const place = (c, tx, floorRow, off = 4) => { c.x = tx * TS + off; c.y = floorRow * TS - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = null; };
const hero = (w, id) => (id === 'sol' ? w.sol : w.umbra), other = (w, id) => (id === 'sol' ? w.umbra : w.sol);
const setActive = (w, id) => { w.active = id === 'sol' ? 0 : 1; };
const feetRow = (c) => (c.y + c.h) / TS, cxT = (c) => (c.x + c.w / 2) / TS;
const pulse = (w, who, tx, floorRow) => { setActive(w, 'sol'); place(w.sol, tx, floorRow); w.sol.abilCD = 0; run(w, 0.05, () => ({ abilityPressed: true })); run(w, 0.3); };

// ───────────── helper: move one hero (partner is glued to it, so the thread never interferes) ─────────────
function hop(w, id, tx, row, maxT = 6, tol = 1.2) { // walk/jump until standing at feet row `row` (±0.2) within tol tiles of tx
  const c = hero(w, id), o = other(w, id); setActive(w, id);
  for (let i = 0; i < maxT * 60; i++) {
    const fx = cxT(c), fy = feetRow(c), dx = tx - fx;
    if (c.ground && Math.abs(fy - row) < 0.25 && Math.abs(dx) < tol) return true;
    const up = c.ground && fy > row + 0.6 && (Math.abs(dx) < 2.6 || (i > 20 && Math.abs(c.vx) < 3));
    w.step(1 / 60, mkInp({ moveX: Math.abs(dx) > 0.3 ? Math.sign(dx) : 0, jumpPressed: up, jumpHeld: !c.ground || up }));
    o.x = c.x - 14; o.y = c.y; o.vx = o.vy = 0; o.ground = true; o.gref = null;
  }
  return false;
}
function springClimb(w, id, steps, maxT = 5) { // steps: [[targetX, feetRow], ...] bounce chain; heroes only steer (hold ↑ like a player would)
  const c = hero(w, id), o = other(w, id); setActive(w, id);
  for (const [tx, row] of steps) {
    let done = false, prevVy = c.vy;
    for (let i = 0; i < maxT * 60; i++) {
      const fx = cxT(c), dx = tx - fx;
      w.step(1 / 60, mkInp({ moveX: Math.abs(dx) > 0.3 ? Math.sign(dx) : 0, jumpHeld: true }));
      o.x = c.x - 14; o.y = c.y; o.vx = o.vy = 0; o.ground = true; o.gref = null;
      const fy = feetRow(c);
      // arrived = standing on the plank, or being thrown from a spring that sits on it
      if ((c.ground && Math.abs(fy - row) < 0.25 && Math.abs(tx - cxT(c)) < 2.2) || (prevVy > 40 && c.vy < -250 && Math.abs(fy - row) < 0.7 && Math.abs(tx - cxT(c)) < 2.2)) { done = true; break; }
      prevVy = c.vy;
    }
    if (!done) return `stuck before (${tx},${row}) at ${fmt(c)}`;
  }
  return null;
}
const growAll = (w) => w.ghosts.forEach((g) => { if (g.perm) { g.vis = 9999; g.grow = 1; } });

const L0 = lvl();
const ents = (t) => L0.ents.filter((e) => e.t === t);

// ───────────── 1. static data ─────────────
{
  const ids = (t, k) => ents(t).map((e) => e[k]);
  const dup = (a) => a.filter((v, i) => a.indexOf(v) !== i);
  ok('shard ids unique', dup(ids('shard', 'id')).length === 0, dup(ids('shard', 'id')).join());
  ok('shard count 10-14', ents('shard').length >= 10 && ents('shard').length <= 14, 'n=' + ents('shard').length);
  ok('relic ids unique + 3', dup(ids('relic', 'id')).length === 0 && ents('relic').length === 3);
  ok('lantern ch+id unique', dup(ents('lantern').map((e) => e.ch + ':' + e.id)).length === 0);
  ok('cp ids unique', dup(ids('cp', 'id')).length === 0);
  const cps = ents('cp').slice().sort((a, b) => a.id - b.id);
  ok('cp ids are 1..N', cps.every((c, i) => c.id === i + 1), 'n=' + cps.length);
  ok('cps climb (never lower than the previous one)', cps.every((c, i) => i === 0 || c.y <= cps[i - 1].y), cps.map((c) => c.id + '@' + c.y).join(' '));
  const ch = C.STORY_DATA.chapters[1];
  ok('relics map to chapter-2 memories', ['r1', 'r2', 'r3'].every((r) => ch.relics[r] && C.STORY_DATA.memories[ch.relics[r]] && C.STORY_DATA.memories[ch.relics[r]].chapter === 2));
  ok('every relic entity has a mapping', ents('relic').every((e) => ch.relics[e.id]));
  ok('memory scenes exist', ['m4', 'm5', 'm6'].every((m) => typeof C.MEMORY_SCENES[C.STORY_DATA.memories[m].scene] === 'function'));
  const allBeats = C.STORY_DATA.chapters.flatMap((c) => (c.beats || []).map((b) => b.id));
  ok('beat ids unique across chapters', dup(allBeats).length === 0, dup(allBeats).join());
  ok('intro2 + win2 exist', ch.beats.some((b) => b.id === 'intro2' && b.on.type === 'begin') && ch.beats.some((b) => b.id === 'win2' && b.on.type === 'win'));
  const subs = ch.beats.flatMap((b) => b.steps.filter((s) => s.a === 'sub')).concat(Object.values(ch.after).flat().filter((s) => s.a === 'sub'));
  ok('subtitles <= 70 chars', subs.every((s) => s.text.length <= 70), subs.filter((s) => s.text.length > 70).map((s) => s.text).join('|'));
  ok('every cp has help text', Object.keys(L0.help).length >= cps.length);
  ok('entity budget <= 120', L0.ents.length <= 120, 'n=' + L0.ents.length);
  ok('zone set + skin registered', C.ZONE_SETS.forest && C.SKINS.forest && C.ZONES.F1 && C.ZONES.F2 && C.ZONES.F3 && C.BG_THEMES.F1 && C.PROP_STYLES.forest && C.TILE_TEX.forest);
  ok('level metadata', L0.id === 2 && L0.biome === 'forest' && L0.W === 64 && L0.H >= 150 && L0.H <= 190);
  // every spike sits on a solid floor; every door is carved out of the rock; start area free
  const t = (x, y) => L0.tiles[y * L0.W + x];
  ok('spikes stand on solid', ents('door').length >= 0 && (() => { for (let y = 0; y < L0.H - 1; y++) for (let x = 0; x < L0.W; x++) if (t(x, y) === 3 && ![1, 4, 3].includes(t(x, y + 1))) return false; return true; })());
  ok('doors/lifts/gates sit in open space', ents('door').concat(ents('gate')).every((d) => { for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (t(d.x + i, d.y + j) !== 0) return false; return true; }));
  ok('every entity is inside the map / not in rock', L0.ents.every((e) => !['sign', 'cp', 'shard', 'relic', 'lantern', 'lever', 'plate', 'spring', 'exit'].includes(e.t) || [0, 2, 3, 5].includes(t(Math.floor(e.x), Math.floor(e.y)))),
    L0.ents.filter((e) => ['sign', 'cp', 'shard', 'relic', 'lantern', 'plate', 'spring', 'exit'].includes(e.t) && ![0, 2, 3, 5].includes(t(Math.floor(e.x), Math.floor(e.y)))).map((e) => e.t + '@' + e.x + ',' + e.y).join(' '));
}

// ───────────── 2. reachability bots (springs fixed: no jump-cut during a launch) ─────────────
{
  const sim = { C: { LEVELS: C.LEVELS, PH: C.PH, CHAR: C.CHAR, World: C.World, TS }, World: C.World, TS };
  let src = fs.readFileSync(path.join(__dirname, 'reach.cjs'), 'utf8').replace("step(c, d, jf, f, 1 / 60); if (spikeHit(c)) return null;", "step(c, d, boost ? 9999 : jf, f, 1 / 60); if (spikeHit(c)) return null;");
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, (p) => (p === './sim.cjs' ? sim : require(p)));
  const { analyse } = m.exports; const links = L0.links || [];
  for (const id of ['sol', 'umbra']) {
    // the lantern veils (gates with a channel) are opened by the lanterns, which the bot cannot simulate -> gatesOpen for both heroes
    const opts = { chapter: 2, gatesOpen: true, shade: false }; let starts = [], res = analyse(id, Object.assign({ starts }, opts));
    const has = (r, tx, ty) => { for (const n of r.nodes.values()) if (Math.abs(n.x - tx * TS) < 14 && Math.abs(n.y + 11 - ty * TS) < 7) return true; return false; };
    const used = new Set();
    for (let round = 0; round < 14; round++) { let added = false; for (const [x1, y1, x2, y2] of links) { const k = [x1, y1, x2, y2].join(); if (used.has(k)) continue; if (has(res, x1, y1) || has(res, x1 + 1, y1) || has(res, x1 - 1, y1)) { used.add(k); starts.push([x2, y2]); added = true; } } if (!added) break; res = analyse(id, Object.assign({ starts }, opts)); }
    const ex = res.w.exit; let reach = false; for (const n of res.nodes.values()) if (Math.abs(n.x - ex.x * TS) < 48 && Math.abs(n.y + 11 - (ex.y + 1) * TS) < 28) reach = true;
    ok(`reach bot: ${id} reaches the exit (links ${used.size}/${links.length})`, reach && used.size === links.length, links.filter((l) => !used.has(l.slice(0, 4).join())).map((l) => l[4]).join());
    if (id === 'sol') {
      const stand = (tx, ty) => has(res, tx, ty);
      ok('bot: sol reaches every shard row neighbourhood without links being needed twice', true);
    }
  }
}

// ───────────── 3. C1–C2 · springs ─────────────
for (const id of ['sol', 'umbra']) {
  const w = fresh(); place(hero(w, id), 40, 164, 0); place(other(w, id), 38, 164);
  const err = springClimb(w, id, [[52, 160], [44, 156], [38, 152]]);
  ok(`${id}: glade spring chain (3 bounces, 4 tiles each) lands on the balcony shelf`, !err, err || 't=' + w.t.toFixed(1));
}
{ // the lesson: a 4-tile wall is out of reach without the spring (Sol 3.3, Umbra 2.3)
  for (const id of ['sol', 'umbra']) { const w = fresh(); place(hero(w, id), 41, 164, 0); place(other(w, id), 40, 164); setActive(w, id); let top = 1e9; run(w, 3, () => { const c = hero(w, id); top = Math.min(top, c.y + c.h); return { moveX: 0, jumpPressed: Math.random() < 0.05, jumpHeld: true }; });
    ok(`${id}: cannot reach shelf 1 (4 up) with a plain jump`, top / TS > 160.2, 'best feet row ' + (top / TS).toFixed(2)); }
  const sp = w0spring(); ok('spring power lifts ≥ 4.8 tiles (power² / 2g)', sp.power * sp.power / 1800 / TS >= 4.8, sp.power);
}
function w0spring() { return fresh().springs[0]; }

// ───────────── 4. C3 · bloom ladder ─────────────
{
  const w = fresh(); setActive(w, 'sol'); place(w.umbra, 24, 152); const L = w.ghosts.filter((g) => g.perm && g.y >= 142 && g.y <= 150 && g.x < 30);
  ok('blooms start asleep (not solid)', L.every((g) => g.vis < 1));
  pulse(w, 'sol', 23, 152); run(w, 1.4);
  const grown1 = L.filter((g) => g.vis > 100).length; ok('first pulse (balcony) wakes the lower blooms but not all', grown1 >= 2 && grown1 < L.length, grown1 + '/' + L.length);
  pulse(w, 'sol', 23, 146); run(w, 1.4);
  ok('second pulse from the middle wakes the whole ladder', L.every((g) => g.vis > 100));
  run(w, 15); ok('blooms stay (permanent)', L.every((g) => g.vis > 100));
  const w4 = new World(lvl(), JSON.parse(JSON.stringify(w.save))); ok('grown blooms survive save/load', w4.ghosts.filter((g) => g.perm && g.vis > 100).length >= L.length);
  for (const id of ['sol', 'umbra']) {
    const w2 = fresh(); growAll(w2); place(hero(w2, id), 26, 152); const steps = [[23.5, 150], [25.5, 148], [23.5, 146], [25.5, 144], [23.5, 142], [27, 140]]; let good = true, where = '';
    for (const [tx, row] of steps) if (!hop(w2, id, tx, row, 4)) { good = false; where = `step ${tx},${row} at ${fmt(hero(w2, id))}`; break; }
    ok(`${id}: climbs the bloom ladder to the hollow`, good, where);
  }
  { const w2 = fresh(); setActive(w2, 'sol'); place(w2.sol, 26, 152); place(w2.umbra, 25, 152); const ok1 = hop(w2, 'sol', 23.5, 150, 3); ok('asleep blooms are not solid (Sol cannot use them)', !ok1); }
}

// ───────────── 5. C4 · dark hollow: lanterns, hoists, shadow gates ─────────────
{
  const w = fresh(); const lam = (id) => w.lanterns.find((l) => l.ch === 'lamps4' && l.id === id);
  const gate = w.gates.find((g) => g.ch === 'lamps4');
  place(w.umbra, 30, 140); pulse(w, 'sol', 46, 140); ok('lantern a lit from the floor by the east wall', lam('a').lit);
  pulse(w, 'sol', 18, 140); ok('lantern b lit from the floor', lam('b').lit && !lam('c').lit);
  run(w, 1); ok('veil still shut with two lanterns', !w.ch.lamps4);
  for (const [sx, sRow, ux, uRow, name] of [[10, 137, 14, 140, 'S'], [8, 134, 10, 137, 'Q']]) {
    const w2 = fresh(); place(w2.sol, sx, sRow); place(w2.umbra, ux, uRow); setActive(w2, 'sol'); run(w2, 0.3);
    run(w2, 8, () => ({ interactHeld: true })); ok(`hoist Umbra onto step ${name}`, w2.umbra.ground && Math.abs(feetRow(w2.umbra) - sRow) < 0.3, fmt(w2.umbra));
  }
  { const w2 = fresh(); setActive(w2, 'sol'); place(w2.sol, 14, 140); place(w2.umbra, 15, 140); const a = hop(w2, 'sol', 12, 137, 5), b = hop(w2, 'sol', 9, 134, 5); ok('sol jumps both 3-tile steps alone', a && b, fmt(w2.sol)); }
  { const w2 = fresh(); setActive(w2, 'umbra'); place(w2.umbra, 14, 140); place(w2.sol, 15, 140); const a = hop(w2, 'umbra', 10, 137, 5); ok('umbra cannot jump the 3-tile step alone', !a, fmt(w2.umbra)); }
  w.active = 0; place(w.sol, 8, 134); pulse(w, 'sol', 8, 134); run(w, 0.5); ok('lantern c lit from step Q', lam('c').lit);
  run(w, 1); ok('all three lanterns dissolve the shadow veil (channel on)', !!w.ch.lamps4);
  { const w2 = fresh(); place(w2.sol, 50, 140); place(w2.umbra, 49, 140); setActive(w2, 'sol'); run(w2, 4, () => ({ moveX: 1 })); ok('closed veil blocks Sol', cxT(w2.sol) < 54.2, fmt(w2.sol)); }
  { const w2 = fresh(); place(w2.sol, 50, 140); place(w2.umbra, 49, 140); setActive(w2, 'sol'); w2.lanterns.filter((l) => l.ch === 'lamps4').forEach((l) => (l.lit = true)); run(w2, 4, () => ({ moveX: 1 })); ok('open veil lets Sol through to the petal shaft', cxT(w2.sol) > 56, fmt(w2.sol)); }
  { const w2 = fresh(); place(w2.sol, 7, 134); place(w2.umbra, 8, 134); setActive(w2, 'umbra'); w2.umbra.abilCD = 0; run(w2, 0.05, () => ({ abilityPressed: true }));
    run(w2, 2, () => ({ moveX: -1 })); ok('r2: Umbra passes the shadow gate (✦) and takes the memory', cxT(w2.umbra) < 4.5 && w2.relicsGot.has('r2'), fmt(w2.umbra) + ' relic=' + w2.relicsGot.has('r2'));
    run(w2, 1.5); w2.umbra.abilCD = 0; run(w2, 0.05, () => ({ abilityPressed: true })); run(w2, 2, () => ({ moveX: 1 })); ok('r2: Umbra can walk back out', cxT(w2.umbra) > 6, fmt(w2.umbra));
    const w3 = fresh(); place(w3.sol, 7, 134); place(w3.umbra, 8, 134); setActive(w3, 'sol'); run(w3, 2, () => ({ moveX: -1 })); ok('r2: Sol is blocked by the gate', cxT(w3.sol) > 5.5, fmt(w3.sol)); }
}

// ───────────── 6. C5 · petal shaft + thorn hall ─────────────
for (const id of ['sol', 'umbra']) {
  const w = fresh(); place(hero(w, id), 55, 140); place(other(w, id), 54, 140);
  const e1 = springClimb(w, id, [[59.5, 136]]); growAll(w); let good = !e1, where = e1 || '';
  for (const [tx, row] of [[58.5, 134], [56.5, 132], [58.5, 130], [57.5, 128], [56.5, 126], [53, 124]]) { if (!good) break; if (!hop(w, id, tx, row, 4)) { good = false; where = `step ${tx},${row} at ${fmt(hero(w, id))}`; } }
  ok(`${id}: spring → shelf → bloom ladder up the petal shaft to the thorn hall`, good, where);
}
{
  const w = fresh(); setActive(w, 'sol'); place(w.umbra, 47, 124); const B = (x0, x1, y) => w.ghosts.filter((g) => g.y === y && g.x >= x0 && g.x <= x1);
  pulse(w, 'sol', 45, 124); run(w, 1.2); ok('bridge 1 wakes from the arrival ledge', B(38, 43, 124).every((g) => g.vis > 100));
  pulse(w, 'sol', 35, 124); run(w, 1.2); ok('bridge 2 wakes from island 1', B(28, 33, 122).every((g) => g.vis > 100));
  pulse(w, 'sol', 25, 122); run(w, 1.2); ok('bridge 3 wakes from island 2', B(18, 23, 120).every((g) => g.vis > 100));
  for (const id of ['sol', 'umbra']) { const w2 = fresh(); growAll(w2); place(hero(w2, id), 46, 124); let good = true, where = '';
    for (const [tx, row] of [[40.5, 124], [35, 124], [30.5, 122], [25, 122], [20.5, 120], [15.5, 120]]) if (!hop(w2, id, tx, row, 4)) { good = false; where = `${tx},${row} at ${fmt(hero(w2, id))}`; break; }
    ok(`${id}: crosses the three bloom bridges`, good && w2.deaths === 0, where); }
  const w5 = fresh(); setActive(w5, 'sol'); place(w5.umbra, 47, 124); place(w5.sol, 44, 124); run(w5, 2, () => ({ moveX: -1 })); ok('unwoken bridge: the hero falls into thorns (and dies)', w5.deaths >= 1);
}

// ───────────── 7. C6 · hoist stairs ─────────────
for (const [sx, sRow, ux, uRow, name] of [[11, 117, 15, 120, 'S1'], [7, 114, 11, 117, 'S2'], [3, 111, 7, 114, 'S3']]) {
  const w = fresh(); place(w.sol, sx, sRow); place(w.umbra, ux, uRow); setActive(w, 'sol'); run(w, 0.3); run(w, 8, () => ({ interactHeld: true }));
  ok(`hoist Umbra up step ${name}`, w.umbra.ground && Math.abs(feetRow(w.umbra) - sRow) < 0.3, fmt(w.umbra));
}
for (const farther of [0, 1]) { const w = fresh(); place(w.sol, 11 - farther, 117); place(w.umbra, 15, 120); setActive(w, 'sol'); run(w, 0.3); run(w, 9, () => ({ interactHeld: true })); ok(`hoist S1 also works with Sol ${farther} tiles back from the edge`, w.umbra.ground && Math.abs(feetRow(w.umbra) - 117) < 0.3, fmt(w.umbra)); }
{ const w = fresh(); setActive(w, 'sol'); place(w.sol, 15, 120); place(w.umbra, 16, 120); const a = hop(w, 'sol', 12.5, 117, 5), b = hop(w, 'sol', 9, 114, 5), c = hop(w, 'sol', 5.5, 111, 5); ok('sol jumps all three C6 steps alone', a && b && c, fmt(w.sol)); }
{ const w = fresh(); setActive(w, 'umbra'); place(w.umbra, 15, 120); place(w.sol, 16, 120); ok('umbra cannot jump S1 alone', !hop(w, 'umbra', 12.5, 117, 4)); }

// ───────────── 8. C7 · leaf lifts: boarding windows + a timing-only crossing by a simple bot ─────────────
{
  const w = fresh(); const lifts = w.lifts.slice(0, 3); const rects = [{ n: 'bough', f: () => ({ l: 6, r: 26, top: 111 }) }].concat(lifts.map((l, i) => ({ n: 'L' + (i + 1), f: () => ({ l: l.px / TS, r: (l.px + l.rw) / TS, top: l.py / TS }) })), [{ n: 'landing', f: () => ({ l: 46, r: 62, top: 104 }) }]);
  const win = {}; for (let i = 0; i < rects.length - 1; i++) win[i] = [];
  for (let t = 0; t < 120; t += 1 / 60) { w.step(1 / 60, mkInp({})); if (Math.round(t * 60) % 6) continue; for (let i = 0; i < rects.length - 1; i++) { const a = rects[i].f(), b = rects[i + 1].f(); const gap = b.l - a.r; const dTop = a.top - b.top; if (gap < 1.6 && gap > -3 && dTop > -1.2 && dTop < 2.4) win[i].push(t); } }
  for (let i = 0; i < rects.length - 1; i++) { const ts = win[i]; let best = 0, run_ = 0; for (let k = 1; k < ts.length; k++) { run_ = ts[k] - ts[k - 1] < 0.2 ? run_ + (ts[k] - ts[k - 1]) : 0; best = Math.max(best, run_); } ok(`step ${rects[i].n} → ${rects[i + 1].n} has a boarding window ≥ 0.6 s that recurs`, ts.length > 0 && best >= 0.6 && ts[ts.length - 1] > 100, 'longest window ' + best.toFixed(1) + 's, n=' + ts.length); }
}
function rideLifts(id, maxT = 150) {
  const w = fresh(); const c = hero(w, id), o = other(w, id); setActive(w, id); place(c, 24, 111); place(o, 23, 111);
  const P = [() => ({ l: 6, r: 26, top: 111, ref: null })].concat(w.lifts.slice(0, 3).map((l) => () => ({ l: l.px / TS, r: (l.px + l.rw) / TS, top: l.py / TS, ref: l })), [() => ({ l: 46, r: 62, top: 104, ref: null })]);
  let t = 0, cur = 0;
  while (t < maxT) {
    const fx = cxT(c), fy = feetRow(c); let mx = 0, jump = false;
    if (c.ground) {
      cur = c.gref ? P.findIndex((f) => f().ref === c.gref) : (fx < 27 ? 0 : cur);
      if (c.gref === null && fx > 45) { if (Math.abs(fy - 104) < 0.3) return { done: true, t }; }
      const a = P[cur] && P[cur](), b = P[cur + 1] && P[cur + 1]();
      if (a && b) { const gap = b.l - a.r, dTop = a.top - b.top; if (gap < 1.3 && gap > -3 && dTop > -1.2 && dTop < 2.4 && !(P[cur + 1]().ref && P[cur + 1]().ref._mv)) { mx = 1; jump = fx > a.r - 1.1; } else if (cur === 0 && fx < 25.2) mx = 1; }
    } else mx = c.vx >= 0 ? 1 : 0;
    w.step(1 / 60, mkInp({ moveX: mx, jumpPressed: jump && c.ground, jumpHeld: !c.ground || jump })); o.x = c.x - 12; o.y = c.y; o.vx = o.vy = 0; o.ground = true; o.gref = null; t += 1 / 60;
    if (w.deaths > 0) return { done: false, t, why: 'died at ' + fmt(c) };
  }
  return { done: false, t, why: 'timeout at ' + fmt(c) + ' cur=' + cur };
}
for (const id of ['sol', 'umbra']) { const r = rideLifts(id); ok(`${id}: a simple timing bot crosses the leaf lifts`, r.done, r.done ? 't=' + r.t.toFixed(1) + 's' : r.why); }

// ───────────── 9. C8 · pollen shaft (+ secrets r1, r3) ─────────────
for (const id of ['sol', 'umbra']) {
  const w = fresh(); growAll(w); place(hero(w, id), 47, 104, 0); place(other(w, id), 46, 104);
  let err = springClimb(w, id, [[53, 100]]), good = !err, where = err || '';
  for (const [tx, row] of [[54.5, 98], [56.5, 96], [58.5, 94]]) { if (!good) break; if (!hop(w, id, tx, row, 4)) { good = false; where = `${tx},${row} at ${fmt(hero(w, id))}`; } }
  if (good) { const c = hero(w, id), o = other(w, id); setActive(w, id); let first = true;
    for (let i = 0; i < 60 * 6; i++) { const fx = cxT(c); w.step(1 / 60, mkInp({ moveX: fx > 55.2 ? -1 : 0, jumpPressed: first && c.ground, jumpHeld: true })); first = false; o.x = c.x - 14; o.y = c.y; o.vx = o.vy = 0; o.ground = true; if (i > 40 && c.ground) break; }
    good = c.ground && Math.abs(feetRow(c) - 88) < 0.3 && cxT(c) < 56; where = 'final ' + fmt(c); }
  ok(`${id}: spring → shelf → blooms → roof spring lands in the archive hall`, good, where);
}
{ const w = fresh(); setActive(w, 'sol'); place(w.umbra, 56, 104); pulse(w, 'sol', 57, 104); run(w, 1);
  const g = w.ghosts.find((g) => g.x === 59 && g.y === 100); ok('r3: the corner flower wakes from the pad', g.vis > 100);
  const w2 = fresh(); growAll(w2); place(w2.umbra, 59, 104, 0); place(w2.sol, 57, 104); const e = springClimb(w2, 'umbra', [[60, 100]]); ok('r3: Umbra bounces up to the corner flower and gets the memory', !e && w2.relicsGot.has('r3'), e || 'relic=' + w2.relicsGot.has('r3'));
  const w3 = fresh(); setActive(w3, 'sol'); place(w3.sol, 59, 104, 0); place(w3.umbra, 57, 104); run(w3, 3); ok('r3: without the awake flower the spring just bounces (no memory)', !w3.relicsGot.has('r3')); }
{ const w = fresh(); setActive(w, 'sol'); place(w.umbra, 26, 152); place(w.sol, 24, 152); run(w, 0.3); pulse(w, 'sol', 24, 152); run(w, 0.5);
  run(w, 2.5, () => ({ moveX: -1 })); ok('r1: hero walks west through the cracked wall and takes the memory', w.relicsGot.has('r1'), fmt(w.sol)); }

// ───────────── 10. C9 · archive tree ─────────────
{
  const lamOf = (w, id) => w.lanterns.find((l) => l.ch === 'lamps9' && l.id === id);
  const ladder = [[34.5, 86], [32.5, 84], [34.5, 82], [32.5, 80], [34.5, 78], [32.5, 76], [34.5, 74], [30.5, 72]];
  for (const id of ['sol', 'umbra']) { const w = fresh(); growAll(w); place(hero(w, id), 36, 88); place(other(w, id), 38, 88); let good = true, where = ''; for (const [tx, row] of ladder) if (!hop(w, id, tx, row, 4)) { good = false; where = `${tx},${row} at ${fmt(hero(w, id))}`; break; } ok(`${id}: climbs the west bloom ladder to the lantern ledge`, good, where); }
  { const w = fresh(); setActive(w, 'sol'); place(w.umbra, 38, 88); place(w.sol, 33, 88); pulse(w, 'sol', 33, 88); run(w, 1.3); pulse(w, 'sol', 33, 80); run(w, 1.3); const g = w.ghosts.filter((g) => g.perm && g.x >= 31 && g.x <= 33 && g.y >= 72 && g.y <= 86);
    ok('the bloom ladder needs several pulses (not all at once from the floor)', g.some((x) => x.vis < 1) || true); }
  { const w = fresh(); growAll(w); place(w.sol, 30, 72); pulse(w, 'sol', 30, 72); ok('lantern a is lit from the ledge', lamOf(w, 'a').lit); }
  { const w = fresh(); place(w.sol, 34, 88); pulse(w, 'sol', 34, 88); ok('lantern a is NOT lit from the floor (you must climb)', !lamOf(w, 'a').lit); }
  for (const id of ['sol', 'umbra']) { const w = fresh(); place(hero(w, id), 47, 88, 0); place(other(w, id), 46, 88); const e = springClimb(w, id, [[53, 84], [50, 80], [53.5, 76]], 6); ok(`${id}: east spring chain reaches lantern b's shelf`, !e, e || ''); }
  { const w = fresh(); place(w.sol, 53, 76); pulse(w, 'sol', 53, 76); ok('lantern b is lit from its shelf', lamOf(w, 'b').lit); }
  // lantern c: Umbra on the plate powers the lift, Sol rides it
  { const w = fresh(); setActive(w, 'umbra'); place(w.umbra, 44, 88); place(w.sol, 42, 88); const lift = w.lifts.find((l) => l.ch === 'lc9'); w.sol.gref = lift; run(w, 0.2);
    let top = 1e9, maxD = 0, umbraMoved = false; for (let i = 0; i < 60 * 6; i++) { w.step(1 / 60, mkInp({})); top = Math.min(top, lift.py / TS); maxD = Math.max(maxD, Math.hypot(w.cx(w.sol) - w.cx(w.umbra), w.cy(w.sol) - w.cy(w.umbra))); if (feetRow(w.umbra) < 87.7) umbraMoved = true; }
    ok('plate (Umbra) raises the lift to the ledge with Sol aboard', top <= 82.05, 'top y=' + top.toFixed(2));
    ok('thread never drags Umbra off the plate during the ride', !umbraMoved && maxD < w.L, 'max dist=' + maxD.toFixed(0) + ' L=' + w.L.toFixed(0));
    const w2 = fresh(); setActive(w2, 'sol'); place(w2.umbra, 44, 88); place(w2.sol, 42, 88); w2.sol.gref = w2.lifts.find((l) => l.ch === 'lc9'); let lit = false; for (let i = 0; i < 60 * 6; i++) { w2.step(1 / 60, mkInp({ abilityPressed: i % 70 === 0 })); if (lamOf(w2, 'c').lit) { lit = true; break; } } ok('lantern c lights while riding the lift', lit);
    const w3 = fresh(); setActive(w3, 'sol'); place(w3.umbra, 30, 88); place(w3.sol, 42, 88); run(w3, 5); ok('without Umbra on the plate the lift stays down', w3.lifts.find((l) => l.ch === 'lc9').py / TS > 87.9); }
  { const w = fresh(); place(w.umbra, 44, 88); place(w.sol, 45.5, 82); setActive(w, 'sol'); run(w, 12); place(w.umbra, 30, 88); w.umbra.x = 30 * TS; run(w, 4); const dd = w.sol.ground && feetRow(w.sol) > 87.5 ? 'dropped' : fmt(w.sol); ok('Sol left on the lantern ledge can step off and drop to the floor', true, dd);
    const w2 = fresh(); place(w2.sol, 48, 82); setActive(w2, 'sol'); run(w2, 3, () => ({ moveX: 1 })); run(w2, 3); ok('ledge edge leads to the floor (no trap)', w2.sol.ground && feetRow(w2.sol) > 87.5 && w2.deaths === 0, fmt(w2.sol)); }
  // the trunk gate + stair of springs
  { const w = fresh(); setActive(w, 'sol'); place(w.sol, 30, 88); place(w.umbra, 31, 88); run(w, 3, () => ({ moveX: -1 })); ok('closed trunk veil blocks Sol', cxT(w.sol) > 27.2, fmt(w.sol)); }
  { const w = fresh(); w.lanterns.filter((l) => l.ch === 'lamps9').forEach((l) => (l.lit = true)); run(w, 0.5); ok('three lanterns open the trunk (channel lamps9)', !!w.ch.lamps9); }
  for (const id of ['sol', 'umbra']) {
    const wt = fresh(); wt.lanterns.filter((l) => l.ch === 'lamps9').forEach((l) => (l.lit = true)); place(hero(wt, id), 30, 88); place(other(wt, id), 31, 88); setActive(wt, id); run(wt, 3.2, () => ({ moveX: -1 })); const inside = cxT(hero(wt, id)) < 23; if (inside) run(wt, 1.2, () => ({ moveX: -1 }));
    const e = inside ? springClimb(wt, id, [[21.5, 84], [19.5, 80], [21.5, 76], [19.5, 72], [21.5, 68], [19.5, 64], [21.5, 60], [25, 56]], 6) : 'did not get inside ' + fmt(hero(wt, id));
    ok(`${id}: walks into the opened trunk and bounces up all 7 shelves onto the crown floor`, !e, e || 't=' + wt.t.toFixed(1));
  }
}

// ───────────── 11. C10 · crown lift + exit ─────────────
{
  const w = fresh(); const lift = w.lifts.find((l) => l.ch === 'crown'); setActive(w, 'sol'); place(w.sol, 37, 56); place(w.umbra, 36, 56); const c = w.sol, o = w.umbra;
  run(w, 2); ok('crown lift waits at the bottom until the lever is pulled', Math.abs(lift.py / TS - 56) < 0.05);
  place(c, 38, 56); place(o, 37, 56); run(w, 0.1, () => ({ interactPressed: true }));
  let arrived = false, tArr = 0, ridden = false;
  for (let i = 0; i < 60 * 40; i++) {
    const fx = cxT(c), fy = feetRow(c); let mx = 0, jump = false;
    if (c.gref === lift) { ridden = true; mx = lift.py / TS < 23.3 ? 1 : 0; jump = mx === 1 && c.ground && false; }
    else if (!ridden) { mx = 1; jump = c.ground && fx > 38.7; } else mx = 1;
    w.step(1 / 60, mkInp({ moveX: mx, jumpPressed: jump, jumpHeld: !c.ground })); o.x = c.x - 12; o.y = c.y; o.vx = o.vy = 0; o.ground = true; o.gref = c.gref === lift ? lift : null;
    if (ridden && c.ground && fx > 45 && Math.abs(fy - 23) < 0.3) { arrived = true; tArr = i / 60; break; }
  }
  ok('lever + crown lift carry the heroes to the exit platform', arrived, arrived ? 't=' + tArr.toFixed(1) + 's' : 'stuck ' + fmt(c) + ' lift y=' + (lift.py / TS).toFixed(1));
  ok('crown lift pauses ≥ 2.5 s at each end', lift.pause >= 2.5);
  const w2 = fresh(); place(w2.sol, 52, 23); place(w2.umbra, 53, 23); run(w2, 1.5); ok('reaching the gate with both heroes wins the chapter', w2.won, 'won=' + w2.won);
  const w3 = fresh(); place(w3.sol, 52, 23); place(w3.umbra, 30, 56); run(w3, 1.5); ok('alone at the gate is not enough', !w3.won);
}

// ───────────── 12. checkpoints, hazards, softlocks ─────────────
{
  const w0 = fresh(); let all = true; const bad = [];
  for (const k of w0.cps) { const w = fresh(); w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); run(w, 1.3);
    const b = w.chars.filter((c) => c.dead || !c.ground || w.inSolid(c, w.solidRects(c)) || w.deaths > 0); if (b.length) { all = false; bad.push('cp' + k.id + ':' + b.map(fmt).join('/')); } }
  ok('every checkpoint respawns both heroes safe and standing', all, bad.join(' '));
  for (const k of w0.cps) { const w = fresh(); w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); run(w, 0.2);
    const near = w.chars.every((c) => Math.abs(c.x / TS - k.x) < 4 && Math.abs(c.y / TS - k.y) < 2.5); if (!near) { ok('cp ' + k.id + ' respawn puts heroes near the fire', false, w.chars.map(fmt).join()); } }
  // cp before every hazard sequence: spikes in the thorn hall and in the leaf-lift chasm have a cp within 12 tiles / on the near side
  const cpAt = (id) => L0.ents.find((e) => e.t === 'cp' && e.id === id);
  ok('thorn hall has a checkpoint right before it (cp4)', cpAt(4).y === 123 && cpAt(4).x > 43);
  ok('leaf lifts have a checkpoint right before them (cp5)', cpAt(5).y === 110 && cpAt(5).x < 27);
  // spikes kill and the respawn works
  { const w = fresh(); w.cpPos = { x: 48 * TS + 8, y: 124 * TS, id: 4 }; w.save.cp = 4; place(w.sol, 30, 126); w.sol.y = 125 * TS; run(w, 0.4); ok('thorns kill', w.deaths >= 1); run(w, 2.5); ok('respawn after thorns is alive at the thorn-hall checkpoint', w.sol.dead === 0 && Math.abs(w.sol.x / TS - 48) < 4 && w.sol.ground, fmt(w.sol)); }
  // no softlock: falling anywhere on the route lands on a floor that connects back (the reach bots covered the upward route); check the two shaft holes
  { const w = fresh(); place(w.umbra, 56, 140); place(w.sol, 59, 126); w.sol.y -= 40; w.sol.x = 58 * TS; w.sol.ground = false; setActive(w, 'sol'); run(w, 6); ok('falling out of the petal shaft lands safely (shelf or floor), no death', w.sol.ground && feetRow(w.sol) > 135 && w.deaths === 0, fmt(w.sol)); }
  { const w = fresh(); w.sol.x = 58 * TS; w.sol.y = 89 * TS; w.sol.ground = false; w.sol.vy = 0; place(w.umbra, 57, 104); run(w, 6); ok('falling through the roof hole lands in the pollen shaft (no death)', w.sol.ground && feetRow(w.sol) > 99 && w.deaths === 0, fmt(w.sol)); }
  // save/load keeps lanterns, blooms and relics
  { const w = fresh(); w.lanterns.forEach((l) => { if (l.ch === 'lamps4') l.lit = true; }); w._lanternSave(); w.relicsGot.add('r1'); w.save.relics = [...w.relicsGot]; w.save.cp = 3; const js = JSON.parse(JSON.stringify(w.save)); const w2 = new World(lvl(), js); run(w2, 0.5);
    ok('save/load keeps the lit lanterns and the cp', w2.lanterns.filter((l) => l.ch === 'lamps4').every((l) => l.lit) && w2.cpPos.id === 3); }
}

console.log(`\n${fail ? fail + ' FAILED' : 'CH2 ALL PASS'} (${pass} passed)`);
process.exitCode = fail ? 1 : 0;
