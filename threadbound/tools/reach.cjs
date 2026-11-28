// Reachability analysis: which standing spots can each hero reach alone (rope ignored)?
const { C, World, TS } = require('./sim.cjs'); const PH = C.PH;
function analyse(id, opts) {
  opts = opts || {}; const extraStarts = opts.starts || [];
  const w = new World(C.LEVELS[(opts.chapter || 1) - 1]());
  w.doors.forEach((d) => (d.open = 1)); w.ghosts.forEach((g) => (g.vis = 99)); w.crumbles.forEach((k) => (k.st = 0));
  if (opts.gatesOpen) w.gates.forEach((g) => (g.ch = 'x', w.ch.x = true));
  const jv = C.CHAR[id].jump; const rects = () => w.solidRects({ id, shade: opts.shade ? 1 : 0 });
  const R = rects();
  const spikeHit = (c) => { const x1 = Math.floor((c.x + 1) / TS), x2 = Math.floor((c.x + c.w - 1) / TS), y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h - 1) / TS); for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) if (w.tileAt(tx, ty) === 3 && c.y + c.h > ty * TS + 8) return true; return false; };
  const mk = (x, y) => ({ id, w: 8, h: 11, x, y, vx: 0, vy: 0, ground: false, gref: null });
  const key = (c) => Math.round((c.x + 4) / 4) + ',' + Math.round((c.y + c.h) / 2);
  const nodes = new Map(); const queue = [];
  const addNode = (c) => { if (spikeHit(c)) return; const k = key(c); if (!nodes.has(k)) { nodes.set(k, { x: c.x, y: c.y }); queue.push({ x: c.x, y: c.y }); } };
  const step = (c, dir, jumpFrames, f, dt) => {
    const mx = dir; const tv = mx * PH.RUN; const acc = c.ground ? PH.ACC_G : PH.ACC_A;
    if (c.vx < tv) c.vx = Math.min(tv, c.vx + acc * dt); else if (c.vx > tv) c.vx = Math.max(tv, c.vx - acc * dt);
    if (f === 0 && jumpFrames > 0 && c.ground) { c.vy = -jv; c.ground = false; }
    c.vy += (c.vy > 0 ? PH.GRAV_FALL : PH.GRAV) * dt; if (c.vy < -90 && f >= jumpFrames) c.vy += PH.CUT * dt; if (c.vy > PH.MAXFALL) c.vy = PH.MAXFALL;
    c.ground = false; const n = Math.ceil(Math.max(Math.abs(c.vx), Math.abs(c.vy)) * dt / 4) || 1;
    for (let i = 0; i < n; i++) { w.moveX(c, c.vx * dt / n, R); w.moveY(c, c.vy * dt / n, R); }
    if (!c.ground) { const g = w.groundCheck(c, R); if (g.ok && c.vy >= 0) c.ground = true; }
  };
  const flight = (c0, dir1, jf, switchF, dir2, boost) => {
    const c = Object.assign({}, c0); c.vx = dir1 * 40 * 0 + c0.vx; c.ground = true; if (boost) { c.vy = -boost; c.ground = false; }
    for (let f = 0; f < 150; f++) { const d = f >= switchF ? dir2 : dir1; if (boost) { if (f > 2 && c.ground) { c.vx = 0; return c; } if (f === 0) { step(c, d, 9999, 99, 1 / 60); continue; } } step(c, d, boost ? 9999 : jf, f, 1 / 60); if (spikeHit(c)) return null; if (c.y > w.H * TS) return null; if (f > 2 && c.ground) { c.vx = 0; return c; } }
    return null;
  };
  // start
  const st = mk(w.lv.start.sol.x, w.lv.start.sol.y - 11 + TS); st.ground = true; addNode(st);
  extraStarts.forEach(([tx, ty]) => { const c = mk(tx * TS, ty * TS - 11); c.ground = true; addNode(c); });
  let guard = 0;
  while (queue.length && guard++ < 40000) {
    const n = queue.pop(); const c0 = mk(n.x, n.y); c0.ground = true;
    // walk both ways (and drop off edges)
    for (const dir of [-1, 1]) {
      const c = Object.assign({}, c0); c.vx = 0;
      for (let f = 0; f < 400; f++) { step(c, dir, 0, f, 1 / 60); if (spikeHit(c)) break; if (c.y > w.H * TS) break; if (c.ground) { if (f % 3 === 0) addNode(c); } else if (f > 1) { // fell off edge: let it fall
          const cc = Object.assign({}, c); for (let g = 0; g < 200; g++) { step(cc, dir, 0, 99, 1 / 60); if (spikeHit(cc) || cc.y > w.H * TS) break; if (cc.ground) { addNode(cc); break; } } break; } }
    }
    // springs: standing on one launches a long boosted flight
    for (const sp of w.springs) if (c0.x + 8 > sp.x * TS && c0.x < (sp.x + sp.w) * TS && Math.abs(c0.y + 11 - (sp.y + 1) * TS) < 6) for (const dir of [-1, 0, 1]) for (const sw of [999, 30, 55]) for (const d2 of (sw === 999 ? [dir] : [0, -dir])) { const c = flight(Object.assign({}, c0, { vx: 0 }), dir, 0, sw, d2, sp.power); if (c) addNode(c); }
    // jumps: dir1, hold frames, switch
    for (const dir of [-1, 0, 1]) for (const jf of [10, 20, 40]) for (const sw of [999, 20, 35]) for (const d2 of (sw === 999 ? [dir] : [0, -dir])) {
      const c = flight(Object.assign({}, c0, { vx: dir * PH.RUN * (dir ? 1 : 0) }), dir, jf, sw, d2); if (c) addNode(c);
    }
  }
  return { nodes, w };
}
function dump(res, id, a, b) {
  const { nodes, w } = res; const reach = new Set(); for (const n of nodes.values()) reach.add(Math.floor((n.x + 4) / TS) + ',' + Math.floor((n.y + 10) / TS));
  const ch = ['.', '#', '=', '^', 'B', 'i'];
  for (let y = a; y < b; y++) { let s = String(y).padStart(3) + ' '; for (let x = 0; x < w.W; x++) { s += reach.has(x + ',' + y) ? 'o' : ch[w.tiles[y * w.W + x]]; } console.log(s); }
}
module.exports = { analyse, dump };
if (require.main === module) {
  const id = process.argv[2] || 'sol'; const a = +process.argv[3] || 0, b = +process.argv[4] || 160;
  const t0 = Date.now(); const res = analyse(id, { gatesOpen: process.argv[5] === 'gates' }); console.log(id, 'nodes', res.nodes.size, (Date.now() - t0) + 'ms');
  const ex = res.w.exit; let ok = false; for (const n of res.nodes.values()) if (Math.abs(n.x - ex.x * TS) < 40 && Math.abs(n.y + 11 - (ex.y + 1) * TS) < 20) ok = true; console.log('reaches exit:', ok);
  dump(res, id, a, b);
}
