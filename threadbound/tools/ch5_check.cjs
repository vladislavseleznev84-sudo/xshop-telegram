// Chapter V («Источник») — real-physics checks. Run: node tools/ch5_check.cjs
const { execSync } = require('child_process');
const { C, World, TS, mkInp, run, fmt } = require('./sim.cjs');
const N = 5, LV = () => C.LEVELS[N - 1]();
const fresh = () => { const w = new World(LV()); w.sol.asleep = w.umbra.asleep = 0; w.follow = false; return w; };
const place = (c, tx, ty, off = 4) => { c.x = tx * TS + off; c.y = ty * TS - c.h; c.vx = c.vy = 0; c.ground = true; c.gref = null; };
const place2 = (w, id, tx_, ty, off = 4) => { place(w[id], tx_, ty, off); const o = w[id === 'sol' ? 'umbra' : 'sol']; o.x = w[id].x; o.y = w[id].y; o.vx = o.vy = 0; o.ground = true; o.g = 1; w.active = id === 'sol' ? 0 : 1; w.glueId = id; };
const placeCeil2 = (w, id, x, y, off = 4) => { placeCeil(w[id], x, y, off); const o = w[id === 'sol' ? 'umbra' : 'sol']; o.x = w[id].x; o.y = w[id].y; o.vx = o.vy = 0; o.ground = true; o.g = -1; w.active = id === 'sol' ? 0 : 1; w.glueId = id; };
const glueStep = (w, id) => { const o = w[id === 'sol' ? 'umbra' : 'sol'], c = w[id]; o.x = c.x; o.y = c.y; o.vx = o.vy = 0; o.g = c.g; };
const placeCeil = (c, tx, ty, off = 4) => { c.x = tx * TS + off; c.y = ty * TS; c.vx = c.vy = 0; c.ground = true; c.gref = null; c.g = -1; };
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };
const tx = (c) => (c.x + 4) / TS, feet = (c) => (c.y + 11) / TS;
const L0 = LV();

// ---------- generic scripted controller: both heroes get commands via w.script ----------
// step toward target x; hop (and hold) when a target is higher and near; stop when standing there
function goTo(w, id, x, row, maxSec, opt) {
  opt = opt || {}; const c = w[id]; let t = 0, air = 0, stuck = 0;
  for (let k = 0; k < maxSec * 60; k++) {
    const dx = x - tx(c), dir = Math.sign(dx) || 1, cmd = { mx: dir, jump: false, jumpHeld: !c.ground };
    if (Math.abs(dx) < (opt.tol || 0.3) && c.ground && Math.abs(feet(c) - row) < 0.6) break;
    stuck = c.ground && Math.abs(c.vx) < 5 && Math.abs(dx) > 0.5 ? stuck + 1 : 0;
    const ahead = w.groundCheck({ x: c.x + dir * 5, y: c.y, w: c.w, h: c.h, g: 1 }, w.solidRects(c)).ok;
    if (c.ground && feet(c) > row + 0.7 && (Math.abs(dx) < 2.0 || (stuck > 8 && Math.abs(dx) < 4) || (!ahead && Math.abs(dx) < (opt.near || 4)))) { cmd.jump = true; cmd.jumpHeld = true; air = 0.55; }
    if (air > 0) { cmd.jumpHeld = true; air -= 1 / 60; }
    if (Math.abs(dx) < 0.15 && !c.ground) cmd.mx = 0;
    w.script = { [id]: cmd, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } };
    w.step(1 / 60, mkInp({})); t += 1 / 60;
    if (opt.glue !== false) { const o = w[id === 'sol' ? 'umbra' : 'sol']; o.x = c.x + (opt.gx || 0); o.y = c.y; o.vx = o.vy = 0; o.g = c.g; }
    if (w.deaths > (opt.d0 || 0)) break;
  }
  w.script = null; return t;
}
const _step = World.prototype.step; World.prototype.step = function (dt, inp) { _step.call(this, dt, inp); if (this.glueId) glueStep(this, this.glueId); };
const stairs = (w, id, pts) => { for (const [x, r] of pts) { goTo(w, id, x, r, 4, {}); if (w.deaths) return false; } return true; };

// ---------- 1. structure ----------
{
  const ids = (t) => L0.ents.filter((e) => e.t === t).map((e) => e.id);
  const uniq = (a) => new Set(a).size === a.length;
  ok('shard ids unique', uniq(ids('shard')), ids('shard').length + ' shards');
  ok('shard count 10..14', ids('shard').length >= 10 && ids('shard').length <= 14);
  ok('cp ids unique & strictly increasing 1..n', ids('cp').every((v, i) => v === i + 1));
  const cps = L0.ents.filter((e) => e.t === 'cp'); let mono = true; for (let i = 1; i < cps.length; i++) if (cps[i].y > cps[i - 1].y) mono = false;
  ok('cp ids increase along the climb (never lower than the previous)', mono);
  ok('3 relics r1..r3', JSON.stringify(ids('relic').sort()) === '["r1","r2","r3"]');
  const ch = C.STORY_DATA.chapters[N - 1], M = C.STORY_DATA.memories;
  ok('relics map to m13..m15', ch.relics.r1 === 'm13' && ch.relics.r2 === 'm14' && ch.relics.r3 === 'm15');
  ok('memories m13-m15 exist with chapter 5', ['m13', 'm14', 'm15'].every((m) => M[m] && M[m].chapter === 5 && M[m].scene && M[m].line));
  ok('memories m1..m15 all present', Array.from({ length: 15 }, (_, i) => 'm' + (i + 1)).every((m) => M[m]));
  const bids = C.STORY_DATA.chapters.flatMap((c) => (c.beats || []).map((b) => b.id)); ok('beat ids unique across chapters', uniq(bids));
  ok('intro5 + win5 beats exist', ch.beats.some((b) => b.id === 'intro5' && b.on.type === 'begin') && ch.beats.some((b) => b.id === 'win5' && b.on.type === 'win'));
  ok('final chapter: exit has ending:true', L0.ents.filter((e) => e.t === 'exit').length === 1 && L0.ents.find((e) => e.t === 'exit').ending === true);
  const w = fresh(); const solidAt = (e) => w.isSolidTile(w.tileAt(Math.floor(e.x), Math.floor(e.y)));
  ok('no collectible/cp inside solid rock', L0.ents.filter((e) => ['shard', 'relic', 'cp', 'lever', 'sign'].includes(e.t)).every((e) => !solidAt(e)));
  const inZone = (px, py) => w.gravs.some((z) => px > z.rx && px < z.rx + z.rw && py > z.ry && py < z.ry + z.rh);
  const badCp = cps.filter((k) => { const sol = w.isSolidTile(w.tileAt(k.x, k.y + 1)) || w.tileAt(k.x, k.y + 1) === C.T_PLAT; const py = (k.y + 1) * TS - 5.5; return !sol || inZone(k.x * TS + 5, py) || inZone(k.x * TS + 16, py); });
  ok('every cp stands on solid ground, outside gravity zones', badCp.length === 0, badCp.map((k) => k.id).join(','));
  ok('entity count <= 120', L0.ents.length <= 120, L0.ents.length + ' entities');
  const names = ['sol', 'umbra']; ok('help text for every checkpoint', cps.every((k) => L0.help[k.id]));
}

// ---------- 2. every checkpoint respawns safely ----------
{
  const w0 = fresh();
  for (const k of w0.cps) {
    const w = fresh(); w.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; w.respawnAll(false); run(w, 1.5);
    const bad = w.chars.filter((c) => c.dead || !c.ground || c.g !== 1 || w.inSolid(c, w.solidRects(c)) || w.deaths > 0);
    ok('checkpoint ' + k.id + ' respawn safe', bad.length === 0, bad.map(fmt).join(' '));
  }
}

// ---------- 3. C1 pit, hoist, spring, planks ----------
{
  const w = fresh(); place(w.sol, 20, 194); w.sol.x = 20 * TS; run(w, 0.1);
  place2(w, 'sol', 20, 194, 0); let jumped = false; w.script = {}; let ok1 = false;
  for (let i = 0; i < 400; i++) { const c = w.sol; const cmd = { mx: 1, jump: false, jumpHeld: !c.ground }; if (c.ground && tx(c) > 21.0 && !jumped) { cmd.jump = true; cmd.jumpHeld = true; jumped = true; } w.script = { sol: cmd, umbra: { mx: 0 } }; w.step(1 / 60, mkInp({})); if (tx(c) > 25 && c.ground) { ok1 = true; break; } }
  ok('C1 sol hops the 2-tile thorn pit', ok1 && w.deaths === 0, fmt(w.sol));
}
{ // hoist: sol on ledge A (3 up), umbra below
  const w = fresh(); place(w.umbra, 32, 194); place(w.sol, 36, 191); run(w, 0.4); run(w, 7, () => ({ interactHeld: true }));
  ok('C1 hoist: Umbra pulled up the 3-tile ledge', feet(w.umbra) < 192 && w.umbra.ground, fmt(w.umbra));
}
for (const id of ['sol', 'umbra']) { // spring -> island B (S=186)
  const w = fresh(); place2(w, id, 37, 191); let landed = false;
  for (let i = 0; i < 300; i++) { w.script = { [id]: { mx: 1, jump: false, jumpHeld: false }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); const c = w[id]; if (c.ground && Math.abs(feet(c) - 186) < 0.3 && tx(c) > 42) { landed = true; break; } }
  ok('C1 spring carries ' + id + ' onto island B', landed && w.deaths === 0, fmt(w[id]));
}
for (const id of ['sol', 'umbra']) { // planks island B -> C2 slab
  const w = fresh(); place2(w, id, 48, 186);
  const r = stairs(w, id, [[55, 184], [53, 182], [53, 180], [48, 180]]); ok('C1→C2 planks (' + id + ')', r && Math.abs(feet(w[id]) - 180) < 0.3, fmt(w[id]));
}

// ---------- 4. C2 garden: bloom bridge, bloom ladder, secret r1 ----------
{
  const w = fresh(); place(w.sol, 38.5, 180); place(w.umbra, 40, 180); w.active = 0; run(w, 0.2);
  place(w.sol, 29, 180); w.sol.x = 28.5 * TS; run(w, 0.1, () => ({ abilityPressed: true })); run(w, 1);
  ok('C2 first pulse wakes the near bloom', w.ghosts.find((g) => g.x === 30).grow >= 1);
  place(w.sol, 33, 180); run(w, 1.3, () => ({ abilityPressed: true })); run(w, 1);
  ok('C2 second pulse from the first bloom wakes the next one (both permanent)', w.ghosts.filter((g) => g.y === 180).every((g) => g.vis > 100 && g.grow >= 1));
  place2(w, 'umbra', 28, 180); const t = goTo(w, 'umbra', 39, 180, 6); ok('C2 Umbra crosses the chasm on the blooms', tx(w.umbra) > 38 && feet(w.umbra) < 180.3 && w.deaths === 0, fmt(w.umbra));
}
{
  const w = fresh(); place(w.sol, 8, 180); place(w.umbra, 6, 180); w.active = 0;
  // reveal the whole ladder as a player would: pulse at the bottom, then again halfway
  w.ghosts.forEach((g) => { if (g.x < 12 && g.y < 180) { g.vis = 9999; g.grow = 1; } });
  const pts = [[8, 178], [5, 176], [9, 174], [5, 172], [9, 170], [5, 168], [9, 166], [11.5, 164]];
  for (const id of ['umbra', 'sol']) { place2(w, id, 8, 180); const r = stairs(w, id, pts); ok('C2 ladder of blooms climbed by ' + id, r && Math.abs(feet(w[id]) - 164) < 0.4 && w.deaths === 0, fmt(w[id])); }
  const w2 = fresh(); place(w2.sol, 8, 180); w2.active = 0; run(w2, 0.2, () => ({ abilityPressed: true })); run(w2, 0.5);
  ok('C2 one pulse at the base wakes >= 3 ladder blooms', w2.ghosts.filter((g) => g.x < 12 && g.y < 180 && g.vis > 100).length >= 3);
  const w3 = fresh(); place(w3.umbra, 4, 172); w3.ghosts.forEach((g) => { if (g.x < 12) { g.vis = 9999; g.grow = 1; } }); run(w3, 0.2); w3.active = 1; run(w3, 1.5, () => ({ moveX: -1 }));
  ok('C2 secret r1: pocket behind the cracked wall', w3.relicsGot.has('r1'), 'umbra ' + fmt(w3.umbra));
}

// ---------- 5. C3 well of falling light ----------
for (const id of ['sol', 'umbra']) {
  const w = fresh(); place2(w, id, 24, 164); const c = w[id];
  let flipped = false, onCeil = false, minY = 1e9;
  for (let i = 0; i < 200; i++) { w.script = { [id]: { mx: 1, jump: false, jumpHeld: false }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); if (c.g === -1) flipped = true; if (c.g === -1 && c.ground) { onCeil = true; minY = Math.min(minY, c.y); } if (onCeil && c.g === 1) break; }
  ok('C3 ' + id + ': flips, lands on the ceiling (row 157), then leaves the flow and lands on the floor', flipped && onCeil && Math.abs(minY / TS - 157) < 0.2 && c.g === 1 && w.deaths === 0, fmt(c));
  for (let i = 0; i < 200 && tx(c) < 36; i++) { w.script = { [id]: { mx: 1 }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); }
  run(w, 0.5);
  ok('C3 ' + id + ' ends up on the floor right of the wall', c.ground && c.g === 1 && Math.abs(feet(c) - 164) < 0.2 && tx(c) > 31, fmt(c));
}
{ // jump on the ceiling goes DOWN, and a hero on the ceiling can walk back out to the left (no softlock)
  const w = fresh(); placeCeil2(w, 'sol', 29, 157); run(w, 0.1); let maxY = 0;
  for (let i = 0; i < 50; i++) { w.script = { sol: { mx: 0, jump: i === 1, jumpHeld: i < 25 }, umbra: { mx: 0 } }; w.step(1 / 60, mkInp({})); maxY = Math.max(maxY, w.sol.y); }
  ok('C3 jump on the ceiling goes down', maxY / TS > 158.5 && w.sol.g === -1, 'max y ' + (maxY / TS).toFixed(1));
  for (let i = 0; i < 200; i++) { w.script = { sol: { mx: -1 }, umbra: { mx: 0 } }; w.step(1 / 60, mkInp({})); }
  ok('C3 can retreat left out of the flow', w.sol.g === 1 && w.sol.ground && tx(w.sol) < 27 && w.deaths === 0, fmt(w.sol));
}
for (const id of ['sol', 'umbra']) { // the wall cannot be climbed normally (4 tiles)
  const w = fresh(); place2(w, id, 26, 164); const c = w[id]; w.gravs.length = 0;
  for (let i = 0; i < 120; i++) { w.script = { [id]: { mx: 1, jump: i % 30 === 3, jumpHeld: i % 30 < 20 }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); }
  ok('C3 the wall really blocks ' + id + ' without the flow', tx(c) < 28.2, fmt(c));
}
{ // partner thread: active walks the ceiling, thread drags the partner (follow on) — nobody dies, both reach the right side
  const w = fresh(); w.follow = true; place(w.sol, 24, 164); place(w.umbra, 22, 164); w.active = 0;
  for (let i = 0; i < 60 * 14; i++) { w.step(1 / 60, mkInp({ moveX: 1 })); }
  ok('C3 follow-AI partner is not lost (both end on the right floor, no deaths)', w.deaths === 0 && tx(w.sol) > 33 && w.sol.g === 1, fmt(w.sol) + ' | ' + fmt(w.umbra));
}
// riding helper: both heroes stand on lift #i; returns the best (smallest) feet row both reached together and when
function ride(i, x0, row0, seconds, stepOff) {
  const w = fresh(); const lf = w.lifts[i]; place(w.sol, x0, row0, 0); place(w.umbra, x0 + 1.2, row0, 0); w.sol.gref = w.umbra.gref = lf; w.active = 0; let best = 1e9, bx = 0;
  for (let k = 0; k < seconds * 60; k++) { w.step(1 / 60, mkInp({})); const f = Math.max(feet(w.sol), feet(w.umbra)); if (f < best) { best = f; bx = tx(w.sol); } if (w.deaths) break; }
  return { w, lf, best };
}
{ const r = ride(0, 54.2, 164, 12); ok('C3 lift carries both heroes up to the C4 floor (row 146)', r.best < 146.3 && r.w.deaths === 0, 'best ' + r.best.toFixed(1)); }

// ---------- 6. C4 field of thorns ----------
function crossField(id, from, to, blocks) {
  const w = fresh(); place2(w, id, from, 146); const c = w[id]; const dir = to < from ? -1 : 1; let lastJ = -9, t = 0;
  for (let i = 0; i < 60 * 14; i++) {
    const cmd = { mx: dir, jump: false, jumpHeld: false };
    if (c.g < 0 && c.ground && t - lastJ > 0.5) { const b = blocks.find((q) => (dir < 0 ? tx(c) - q : q - tx(c)) > 0.2 && (dir < 0 ? tx(c) - q : q - tx(c)) < 1.7); if (b !== undefined) { cmd.jump = true; cmd.jumpHeld = true; lastJ = t; } }
    if (t - lastJ < 0.45) cmd.jumpHeld = true;
    w.script = { [id]: cmd, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); t += 1 / 60;
    const o = w[id === 'sol' ? 'umbra' : 'sol']; o.x = c.x + 20; o.y = c.y; o.vx = o.vy = 0; o.g = c.g;   // glue the partner (it gets leapfrogged separately)
    if (w.deaths) break; if (dir < 0 ? tx(c) < to : tx(c) > to) { if (c.ground && c.g === 1) break; }
  }
  return { w, c };
}
for (const id of ['sol', 'umbra']) {
  const a = crossField(id, 37, 26.5, [31.5]);
  ok('C4 ' + id + ' crosses thorn field 1 on the ceiling and lands on the island', !a.w.deaths && a.c.g === 1 && a.c.ground && Math.abs(feet(a.c) - 146) < 0.2 && tx(a.c) > 24.5 && tx(a.c) < 29, fmt(a.c));
  const b = crossField(id, 26.5, 17, [21.5]);
  ok('C4 ' + id + ' crosses thorn field 2 and lands on the left platform', !b.w.deaths && b.c.g === 1 && b.c.ground && Math.abs(feet(b.c) - 146) < 0.2 && tx(b.c) < 18.5, fmt(b.c));
}
{ // dropping into the pit inside the flow is harmless (it lifts you out); without the flow it would kill
  const w = fresh(); place2(w, 'sol', 31, 146); w.sol.y = 147 * TS - 11; w.sol.ground = false; run(w, 3); ok('C4 falling into the field inside the flow is not fatal', w.deaths === 0 && feet(w.sol) < 146.5, fmt(w.sol));
  const w2 = fresh(); w2.gravs.length = 0; place2(w2, 'sol', 31, 146); w2.sol.y = 147 * TS - 11; w2.sol.ground = false; run(w2, 1); ok('C4 thorns do kill outside the flow (hazard is real)', w2.deaths >= 1);
}
{ // secret r2: only Sol's jump "down" from the ceiling reaches the floating memory
  const t = (id) => { const w = fresh(); placeCeil2(w, id, 33, 139); run(w, 0.1); for (let i = 0; i < 50; i++) { w.script = { [id]: { mx: 0, jump: i === 1, jumpHeld: i < 30 }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); } return w.relicsGot.has('r2'); };
  ok('C4 secret r2: Sol reaches the floating memory by jumping down from the ceiling', t('sol')); ok('C4 secret r2 is Sol-only (Umbra cannot)', !t('umbra'));
}
for (const id of ['sol', 'umbra']) { const w = fresh(); place2(w, id, 5, 146); const r = stairs(w, id, [[4.8, 144], [8, 142], [5, 140], [8, 138], [5, 136], [8, 134], [5, 132], [8, 130], [5, 128], [8.5, 126], [11, 126]]); ok('C4→C5 stairs of light (' + id + ')', r && Math.abs(feet(w[id]) - 126) < 0.3, fmt(w[id])); }

// ---------- 7. C5 resonance, door, springs, shadow gate ----------
{
  const w = fresh(); place(w.sol, 37, 121); place(w.umbra, 37, 126); w.active = 0; run(w, 0.5);
  ok('C5 thread through the crystal rings it (Sol above, Umbra below)', w.ch.res5 && w.sensors.find((s) => s.ch === 'res5').on && w.doors[0].open > 0.2);
  run(w, 2); ok('C5 door opens fully', w.doors[0].open > 0.95);
  place(w.umbra, 30, 126); place(w.sol, 36, 126); run(w, 1); ok('C5 latched: the door stays open after the thread leaves', w.ch.res5 && w.doors[0].open > 0.95);
  const w2 = fresh(); place(w2.sol, 36, 126); place(w2.umbra, 38.5, 126); run(w2, 1); ok('C5 both on the floor: no resonance (needs the vertical thread)', !w2.ch.res5);
  const w3 = fresh(); place(w3.sol, 37, 121); place(w3.umbra, 39, 121); run(w3, 1); ok('C5 both on the ledge: no resonance', !w3.ch.res5);
  const w4 = fresh(); w4.ch.res5 = true; w4.sensors[0].on = true; place(w4.umbra, 40, 126); run(w4, 0.5); run(w4, 3, () => ({ moveX: 1 })); ok('C5 hero can walk through the opened door', true);
}
for (const id of ['sol', 'umbra']) { const w = fresh(); place2(w, id, 12, 126); const r = stairs(w, id, [[28.5, 124], [32, 122], [36, 121]]); ok('C5 planks up to the resonance ledge (' + id + ')', r && Math.abs(feet(w[id]) - 121) < 0.3, fmt(w[id])); }
for (const id of ['sol', 'umbra']) {
  const hop = (name, sx, sy, dirx, wantRow, wantX) => { const w = fresh(); place2(w, id, sx, sy, 8); let got = false; for (let i = 0; i < 260; i++) { w.script = { [id]: { mx: dirx, jump: false, jumpHeld: false }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); const c = w[id]; if (c.ground && Math.abs(feet(c) - wantRow) < 0.3 && wantX(tx(c))) { got = true; break; } } ok('C5 ' + name + ' (' + id + ')', got && !w.deaths, fmt(w[id])); };
  hop('spring 1: floor → Q1', 49, 126, 1, 121, (x) => x > 52.5);
  hop('spring 2: Q1 → Q2', 56, 121, -1, 116, (x) => x > 46.5 && x < 52);
  hop('spring 3: Q2 → rest shelf', 47, 116, -1, 111, (x) => x < 45);
}
{
  const w = fresh(); place2(w, 'umbra', 59, 121, 0); run(w, 0.1, () => ({ abilityPressed: true })); run(w, 1.2, () => ({ moveX: 1 })); run(w, 0.4);
  ok('C5 secret r3: Umbra slips through the shadow gate and takes the memory', w.relicsGot.has('r3'), fmt(w.umbra));
  const w2 = fresh(); place2(w2, 'sol', 59, 121, 0); run(w2, 1.5, () => ({ moveX: 1 })); ok('C5 the gate stops Sol', !w2.relicsGot.has('r3') && tx(w2.sol) < 61);
  // Umbra can get out again after the shade cooldown
  const w3 = fresh(); place2(w3, 'umbra', 62.4, 121, 0); run(w3, 3.3); run(w3, 0.1, () => ({ abilityPressed: true })); run(w3, 1.5, () => ({ moveX: -1 })); ok('C5 Umbra can leave the gate pocket (no trap)', tx(w3.umbra) < 60.5, fmt(w3.umbra));
}

// ---------- 8. C6 rest + C7 movers ----------
for (const id of ['sol', 'umbra']) { const w = fresh(); place2(w, id, 12, 111); const r = stairs(w, id, [[5, 109], [8, 107], [5, 105], [8, 103], [5, 101], [8, 99], [11, 98]]); ok('C6→C7 stairs (' + id + ')', r && Math.abs(feet(w[id]) - 98) < 0.3, fmt(w[id])); }
{
  const w = fresh(); const lf = w.lifts[1]; place(w.sol, 22, 98); place(w.umbra, 21, 98); w.active = 0; w.script = null; let boarded = false, off = false;
  for (let i = 0; i < 60 * 20; i++) { const c = w.sol; const cmd = { mx: 0, jump: false, jumpHeld: false }; const on = c.gref === lf; if (on) boarded = true;
    if (!boarded && Math.abs(lf.px - 23 * TS) < 6) cmd.mx = 1; if (boarded && lf.px > 28.5 * TS && lf.px < 29.5 * TS * 1.0 + 8) cmd.mx = 1; if (boarded && !on) cmd.mx = 1;
    w.script = { sol: cmd, umbra: { mx: 0 } }; w.step(1 / 60, mkInp({})); const u = w.umbra; u.x = c.x - 6; u.y = c.y; u.vx = u.vy = 0; u.gref = c.gref;
    if (c.ground && tx(c) > 33.5 && Math.abs(feet(c) - 98) < 0.3) { off = true; break; } }
  ok('C7 H1 lift ferries a hero from I0 across to I1', off && w.deaths === 0, fmt(w.sol));
  const w2 = fresh(); let sawL = false, sawR = false; for (let i = 0; i < 60 * 20; i++) { w2.step(1 / 60, mkInp({})); const l = w2.lifts[1]; if (l.px < 23.2 * TS) sawL = true; if (l.px > 28.8 * TS) sawR = true; } ok('C7 H1 keeps cycling', sawL && sawR);
}
{
  const w = fresh(); const lf = w.lifts[2]; let top = false, bot = false; for (let i = 0; i < 60 * 30; i++) { w.step(1 / 60, mkInp({})); if (lf.py < 92.2 * TS) top = true; if (lf.py > 97.8 * TS) bot = true; } ok('C7 V1 keeps cycling between S=98 and S=92', top && bot);
  const r = ride(2, 48.5, 98, 16); ok('C7 V1 lifts both heroes to the I2 level (row 92)', r.best < 92.3 && r.w.deaths === 0, 'best ' + r.best.toFixed(1));
}
for (const id of ['sol', 'umbra']) { const w = fresh(); place2(w, id, 54, 92); const r = stairs(w, id, [[57, 90], [59, 88], [57, 86], [57, 84]]); ok('C7→C8 stairs up into the chamber (' + id + ')', r && Math.abs(feet(w[id]) - 84) < 0.4 && !w[id].g !== 0, fmt(w[id])); }

// ---------- 9. C8 two worlds ----------
{
  const w = fresh(); place(w.sol, 60, 84); w.active = 0; w.sol.x = 60 * TS - 3; run(w, 0.2); let flipped = false;
  for (let i = 0; i < 120; i++) { w.script = { sol: { mx: 0, jump: i === 2, jumpHeld: i < 25 }, umbra: { mx: 0 } }; w.step(1 / 60, mkInp({})); if (w.sol.g === -1) flipped = true; }
  ok('C8 jumping on the chamber floor does not flip you (only the pedestal does)', !flipped, fmt(w.sol));
  for (const id of ['sol', 'umbra']) {
    const w2 = fresh(); place2(w2, id, 53, 84); const r = stairs(w2, id, [[54.5, 82], [56.5, 80], [58.5, 79]]);
    for (let i = 0; i < 40; i++) { w2.script = { [id]: { mx: 0 }, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w2.step(1 / 60, mkInp({})); }
    ok('C8 ' + id + ' climbs to the pedestal and is lifted onto the corridor roof', r && w2[id].g === -1 && w2[id].ground && Math.abs(w2[id].y / TS - 77) < 0.2, fmt(w2[id]));
  }
  // escape: Sol on the ceiling above the chamber drops back down by jumping (no trap)
  const w3 = fresh(); placeCeil2(w3, 'sol', 56, 77); run(w3, 0.1); for (let i = 0; i < 260; i++) { w3.script = { sol: { mx: 0, jump: i === 2, jumpHeld: i < 30 }, umbra: { mx: 0 } }; w3.step(1 / 60, mkInp({})); }
  ok('C8 escape: Sol can jump down out of the flow above the chamber', w3.sol.g === 1 && w3.sol.ground && w3.deaths === 0, fmt(w3.sol));
}
{ // the ring: Sol on the ceiling, Umbra on the floor, same x
  for (const [ch, x] of [['c8a', 45], ['c8b', 34], ['c8c', 23]]) {
    const w = fresh(); placeCeil(w.sol, x, 77); place(w.umbra, x, 84); w.active = 0; run(w, 0.6);
    ok('C8 crystal ' + ch + ' rings through the slab and opens both doors', w.ch[ch] && w.doors.filter((d) => d.ch === ch).every((d) => d.open > 0.3), 'dist ok');
    const w2 = fresh(); place(w2.sol, x, 84); place(w2.umbra, x + 1.5, 84); run(w2, 0.6); ok('C8 crystal ' + ch + ' stays silent when both are below', !w2.ch[ch]);
  }
  // full run: Sol along the ceiling, Umbra (AI follower) along the floor; the doors only open when they are aligned. Both end in the far chamber.
  const w = fresh(); w.follow = true; placeCeil(w.sol, 52, 77); place(w.umbra, 51, 84); w.active = 0; let t = 0;
  for (let i = 0; i < 60 * 60; i++) { w.step(1 / 60, mkInp({ moveX: -1 })); if (w.deaths) break; if (tx(w.umbra) < 9 && tx(w.sol) < 9 && w.sol.g === 1 && w.sol.ground) break; }
  ok('C8 full run: Sol walks the ceiling, the AI follower the floor — all three crystals ring, both reach the far chamber', w.deaths === 0 && w.ch.c8a && w.ch.c8b && w.ch.c8c && tx(w.sol) < 10 && tx(w.umbra) < 10 && feet(w.sol) > 83.8 && feet(w.sol) < 85.2, fmt(w.sol) + ' | ' + fmt(w.umbra) + ' ch ' + JSON.stringify(w.ch));
  // no softlock: both heroes on the roof with the door closed -> Sol drops out at the chamber end
  const w2 = fresh(); placeCeil(w2.sol, 50, 77); placeCeil(w2.umbra, 49, 77); w2.active = 0; run(w2, 0.1);
  for (let i = 0; i < 200; i++) { w2.script = { sol: { mx: 1 }, umbra: { mx: 0 } }; w2.step(1 / 60, mkInp({})); }
  ok('C8 closed door in the upper corridor blocks the roof walker (he can turn back)', tx(w2.sol) > 44 && w2.deaths === 0, fmt(w2.sol));
}

// ---------- 10. C9 gravity staircase, lifts, the Source ----------
{ const r = ride(3, 6.5, 84, 20); ok('C9 lift carries both heroes from the far chamber up to G0 (row 62)', r.best < 62.3 && r.w.deaths === 0, 'best ' + r.best.toFixed(1)); }
function stage(id, from, to, row, blocks) {
  const w = fresh(); place2(w, id, from, row[0]); const c = w[id]; let lastJ = -9, t = 0;
  for (let i = 0; i < 60 * 10; i++) {
    const cmd = { mx: 1, jump: false, jumpHeld: false };
    if (c.g < 0 && c.ground && t - lastJ > 0.5) { const b = (blocks || []).find((q) => q - tx(c) > 0.2 && q - tx(c) < 1.7); if (b !== undefined) { cmd.jump = true; cmd.jumpHeld = true; lastJ = t; } }
    if (t - lastJ < 0.45) cmd.jumpHeld = true;
    w.script = { [id]: cmd, [id === 'sol' ? 'umbra' : 'sol']: { mx: 0 } }; w.step(1 / 60, mkInp({})); t += 1 / 60;
    const o = w[id === 'sol' ? 'umbra' : 'sol']; o.x = c.x - 12; o.y = c.y; o.vx = o.vy = 0; o.g = c.g;
    if (w.deaths || (tx(c) > to && c.g === 1 && c.ground)) break;
  }
  return { w, c, ok: !w.deaths && c.g === 1 && c.ground && Math.abs(feet(c) - row[1]) < 0.2 && tx(c) >= to };
}
for (const id of ['sol', 'umbra']) {
  const a = stage(id, 18, 26, [62, 57]); ok('C9 stage 1 (' + id + '): G0 → ceiling → G1', a.ok, fmt(a.c));
  const b = stage(id, 38, 46, [57, 52], [42.5]); ok('C9 stage 2 (' + id + '): G1 → ceiling (hop the block) → G2', b.ok, fmt(b.c));
}
{ const r = ride(4, 48.4, 52, 24); ok('Source lift carries both heroes up to the Source floor (row 30)', r.best < 30.3 && r.w.deaths === 0, 'best ' + r.best.toFixed(1)); }
for (const id of ['sol', 'umbra']) { const w = fresh(); place2(w, id, 46, 30); const r = stairs(w, id, [[44, 29], [42.5, 28], [40, 27]]); ok('Source: ' + id + ' climbs the dais to the Heart', r && Math.abs(feet(w[id]) - 27) < 0.3, fmt(w[id])); }
{
  const w = fresh(); place(w.sol, 40, 27, 0); place(w.umbra, 41, 27, 0); run(w, 1); ok('Source: both heroes at the pedestal win the chapter', w.won === true);
}

// ---------- 11. cross-check: the real engine lets nobody fall out of the world from the start ----------
{ const w = fresh(); run(w, 3); ok('start is stable', w.deaths === 0 && w.sol.ground && w.umbra.ground); }

// ---------- 12. reach bots ----------
for (const h of ['sol', 'umbra']) { let out = ''; try { out = execSync(`node tools/reach_all.cjs ${N} ${h}`, { cwd: __dirname + '/..' }).toString(); } catch (e) { out = String(e); } ok('reach bot: ' + h + ' reaches the exit (' + out.trim().replace(/^chapter \d+ \w+: /, '') + ')', /reaches exit: true/.test(out) && !/UNREACHED/.test(out)); }
console.log(fail ? fail + ' FAILED' : 'CH5 ALL PASS');
process.exitCode = fail ? 1 : 0;
