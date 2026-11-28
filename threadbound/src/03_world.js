// THREADBOUND — world simulation: physics, thread, puzzles (no DOM here, runs in Node for tests)
const PH = {
  RUN: 96, ACC_G: 1100, ACC_A: 640, DEC_G: 1500, DEC_A: 220,
  GRAV: 900, GRAV_FALL: 1100, MAXFALL: 380, CUT: 1700,
  COYOTE: 0.1, BUF: 0.13,
  L_DEF: 112, L_MIN: 3, REEL: 62, L_REGROW: 90,
};
const CHAR = {
  sol: { id: 'sol', jump: 312, w: 8, h: 11 },
  umbra: { id: 'umbra', jump: 258, w: 8, h: 11 },
};

class World {
  constructor(level, save) {
    this.lv = level; this.W = level.W; this.H = level.H; this.tiles = level.tiles;
    this.t = 0; this.events = []; this.hint = null; this.hintT = 0;
    this.save = save || { cp: 0, shards: [], relics: [], levers: [], lamps: [], deaths: 0, time: 0 };
    this.shardsGot = new Set(this.save.shards); this.relicsGot = new Set(this.save.relics);
    this.follow = true; this.active = 0; this.L = PH.L_DEF; this.reeling = false; this.tension = 0;
    this.pulses = []; this.deaths = this.save.deaths || 0; this.won = false; this.winT = 0; this.script = null; this.maxAlt = 0;
    this.lore = new Set(this.save.lore || []);
    this.ch = {}; this.shake = 0; this.flash = 0;
    this._buildEnts();
    this.cpPos = this._cpStart(this.save.cp);
    this.sol = this._mkChar('sol'); this.umbra = this._mkChar('umbra');
    this.chars = [this.sol, this.umbra];
    this.respawnAll(true);
    this.respawnT = 0;
  }
  _cpStart(id) {
    if (id) { const c = this.cps.find((c) => c.id === id); if (c) return { x: c.x * TS + 8, y: (c.y + 1) * TS, id }; }
    return { x: this.lv.start.sol.x + 8, y: this.lv.start.sol.y + TS, id: 0, start: true };
  }
  _mkChar(id) {
    const d = CHAR[id];
    return { g: 1, onIce: false, id, w: d.w, h: d.h, jumpV: d.jump, x: 0, y: 0, vx: 0, vy: 0, ground: false, gref: null, coyote: 0, buf: 0,
      face: 1, anim: 'idle', animT: 0, landT: 0, dead: 0, shade: 0, abilCD: 0, interT: 0, dmgT: 0, celeb: 0, asleep: 0, wasGround: false,
      impact: 0, stepT: 0, hit: 0, cmd: null, pulling: 0 };
  }
  _buildEnts() {
    const E = this.lv.ents;
    const mk = (t) => E.filter((e) => e.t === t).map((e) => ({ ...e }));
    this.signs = mk('sign'); this.murals = mk('mural'); this.cps = mk('cp'); this.shards = mk('shard');
    this.relics = mk('relic'); this.levers = mk('lever'); this.plates = mk('plate'); this.doors = mk('door');
    this.lifts = mk('lift'); this.lanterns = mk('lantern'); this.ghosts = mk('ghost'); this.gates = mk('gate');
    this.crumbles = mk('crumble'); this.exit = mk('exit')[0];
    this.springs = mk('spring'); this.winds = mk('wind'); this.saws = mk('saw'); this.presses = mk('press'); this.sensors = mk('sensor'); this.gravs = mk('grav');
    this.shards.forEach((s) => { s.got = this.shardsGot.has(s.id); s.ph = Math.random() * 6; });
    this.relics.forEach((s) => { s.got = this.relicsGot.has(s.id); });
    this.levers.forEach((l, i) => { l.on = this.save.levers.includes(l.ch + ':' + l.x); l.anim = l.on ? 1 : 0; });
    this.lanterns.forEach((l) => { l.lit = this.save.lamps.includes(l.ch + ':' + l.id); l.glow = l.lit ? 1 : 0; });
    this.doors.forEach((d) => { d.open = 0; d.rx = d.x * TS; d.ry = d.y * TS; d.rw = d.w * TS; d.rh = d.h * TS; });
    this.lifts.forEach((l) => { l.px = l.x * TS; l.py = l.y * TS; l.ox = l.px; l.oy = l.py; l.rw = l.w * TS; l.rh = l.thick || 6; l.dx = 0; l.dy = 0; l.mv = 0; l.speed = l.speed || 46; if (l.auto) { l.goUp = true; l.wait = (l.phase || 0); l._arr = 1; } });
    this.ghosts.forEach((g) => { g.vis = g.perm && (this.save.blooms || []).includes(g.x + ':' + g.y) ? 9999 : 0; g.grow = g.vis ? 1 : 0; g.rx = g.x * TS; g.ry = g.y * TS; g.rw = g.w * TS; });
    this.springs.forEach((s) => { s.comp = 0; s.cool = 0; s.power = s.power || 400; s.w = s.w || 1; });
    this.saws.forEach((s) => { s.r = s.r || 7; s.px = s.x * TS + 8; s.py = s.y * TS + 8; s.speed = s.speed || 50; s.phase = s.phase || 0; });
    this.presses.forEach((p) => { p.rx = p.x * TS; p.ry0 = p.y * TS; p.rw = p.w * TS; p.rh = p.h * TS; p.drop = (p.drop || 3) * TS; p.period = p.period || 3; p.phase = p.phase || 0; p.ext = 0; p.warn = 0; p.dy = 0; });
    this.sensors.forEach((s) => { s.rx = s.x * TS; s.ry = s.y * TS; s.rw = (s.w || 1) * TS; s.rh = (s.h || 1) * TS; s.on = false; s.glow = 0; });
    this.gravs.forEach((g) => { g.rx = g.x * TS; g.ry = g.y * TS; g.rw = g.w * TS; g.rh = g.h * TS; });
    this.gates.forEach((g) => { g.rx = g.x * TS; g.ry = g.y * TS; g.rw = g.w * TS; g.rh = g.h * TS; });
    this.crumbles.forEach((c) => { c.rx = c.x * TS; c.ry = c.y * TS; c.rw = c.w * TS; c.st = 0; c.tm = 0; });
    this.plates.forEach((p) => { p.pressed = false; p.depth = 0; });
    this.levers.forEach((l) => { l.timer = 0; if (l.mode === 'timed') { l.on = false; l.anim = 0; } });
    this.illus = []; // revealed illusion timers keyed per tile region
    this.illuVis = 0;
  }

  // ───────── helpers ─────────
  blooms() { return this.ghosts.reduce((n, g) => n + (g.perm && g.grow >= 1 ? 40 : 0), 0); }
  get a() { return this.chars[this.active]; }
  get p() { return this.chars[1 - this.active]; }
  cx(c) { return c.x + c.w / 2; }
  cy(c) { return c.y + c.h / 2; }
  tileAt(tx, ty) {
    if (tx < 0 || tx >= this.W || ty < 0) return T_ROCK;
    if (ty >= this.H) return T_AIR;
    return this.tiles[ty * this.W + tx];
  }
  isSolidTile(t) { return t === T_ROCK || t === T_BRICK || t === T_ICE; }
  channelOn(ch) { return !!this.ch[ch]; }
  emit(type, data) { this.events.push({ type, ...data }); }

  respawnAll(initial) {
    const cp = this.cpPos;
    const sx = cp.start ? this.lv.start.sol.x : cp.x - 8;
    const ux = cp.start ? this.lv.start.umbra.x : cp.x + 3;
    const fy = cp.y;
    [[this.sol, sx], [this.umbra, ux]].forEach(([c, x]) => {
      c.x = x; c.y = fy - c.h; c.vx = c.vy = 0; c.dead = 0; c.shade = 0; c.dmgT = 0; c.ground = true; c.gref = null;
      c.face = c === this.sol ? 1 : -1; c.celeb = 0;
    });
    this.umbra.face = 1;
    // push out of walls if cp is tight
    this.sol.asleep = initial && cp.start ? 3.2 : 0; this.umbra.asleep = initial && cp.start ? 3.9 : 0;
    this.L = PH.L_DEF;
    this.crumbles.forEach((c) => { c.st = 0; c.tm = 0; });
    this.respawnT = 0;
  }

  // ───────── collision ─────────
  solidRects(c) {
    // dynamic rects that block character c: {x,y,w,h,oneway,ref}
    const out = [];
    for (const d of this.doors) if (!d.open || d.open < 0.99) out.push({ x: d.rx, y: d.ry, w: d.rw, h: d.rh, ref: d, door: true });
    for (const g of this.gates) if (!(c.id === 'umbra' && c.shade > 0) && !(g.ch && this.ch[g.ch])) out.push({ x: g.rx, y: g.ry, w: g.rw, h: g.rh, ref: g });
    for (const l of this.lifts) out.push({ x: l.px, y: l.py, w: l.rw, h: l.rh, ref: l, lift: true, oneway: !!l.oneway });
    for (const g of this.ghosts) if (g.vis > 0.35) out.push({ x: g.rx, y: g.ry, w: g.rw, h: 4, oneway: true, ref: g });
    for (const k of this.crumbles) if (k.st < 2) out.push({ x: k.rx, y: k.ry, w: k.rw, h: 5, oneway: true, ref: k });
    return out;
  }
  moveX(c, dx, rects) {
    if (!dx) return false;
    c.x += dx; let hit = false;
    const x1 = Math.floor(c.x / TS), x2 = Math.floor((c.x + c.w - 0.001) / TS);
    const y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h - 0.001) / TS);
    for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) {
      if (this.isSolidTile(this.tileAt(tx, ty))) { c.x = dx > 0 ? tx * TS - c.w : (tx + 1) * TS; hit = true; }
    }
    for (const r of rects) {
      if (r.oneway) continue;
      if (c.x < r.x + r.w && c.x + c.w > r.x && c.y < r.y + r.h && c.y + c.h > r.y) {
        c.x = dx > 0 ? r.x - c.w : r.x + r.w; hit = true;
      }
    }
    if (hit) c.vx = 0;
    return hit;
  }
  moveY(c, dy, rects) {
    if (!dy) return false;
    const g = c.g || 1, toward = dy * g > 0;
    const prevBottom = c.y + c.h; c.y += dy; let hit = false, landed = false, ref = null;
    const x1 = Math.floor(c.x / TS), x2 = Math.floor((c.x + c.w - 0.001) / TS);
    const y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h - 0.001) / TS);
    for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) {
      const t = this.tileAt(tx, ty);
      if (this.isSolidTile(t)) {
        if (dy > 0) c.y = ty * TS - c.h; else c.y = (ty + 1) * TS;
        if (toward) landed = true; hit = true;
      } else if (t === T_PLAT && dy > 0 && g > 0 && prevBottom <= ty * TS + 0.01) { c.y = ty * TS - c.h; landed = true; hit = true; }
    }
    for (const r of rects) {
      if (!(c.x < r.x + r.w && c.x + c.w > r.x && c.y < r.y + r.h && c.y + c.h > r.y)) continue;
      if (r.oneway) { if (dy > 0 && g > 0 && prevBottom <= r.y + 0.01) { c.y = r.y - c.h; landed = true; hit = true; ref = r.ref; } }
      else { if (dy > 0) c.y = r.y - c.h; else c.y = r.y + r.h; if (toward) { landed = true; ref = r.ref; } hit = true; }
    }
    if (hit) { if (landed) { c.ground = true; c.gref = ref; } c.vy = 0; }
    return hit;
  }
  groundCheck(c, rects) {
    const g = c.g || 1;
    if (g < 0) { // gravity pulls up: the "floor" is the ceiling above
      const y = c.y - 0.6, x1 = Math.floor(c.x / TS), x2 = Math.floor((c.x + c.w - 0.001) / TS), ty = Math.floor(y / TS);
      for (let tx = x1; tx <= x2; tx++) if (this.isSolidTile(this.tileAt(tx, ty))) return { ok: true, ref: null };
      for (const r of rects) if (!r.oneway && c.x < r.x + r.w && c.x + c.w > r.x && y < r.y + r.h && y > r.y) return { ok: true, ref: r.ref };
      return { ok: false };
    }
    // is there something solid 1px below?
    const y = c.y + c.h + 0.6;
    const x1 = Math.floor(c.x / TS), x2 = Math.floor((c.x + c.w - 0.001) / TS), ty = Math.floor(y / TS);
    for (let tx = x1; tx <= x2; tx++) {
      const t = this.tileAt(tx, ty);
      if (this.isSolidTile(t)) return { ok: true, ref: null };
      if (t === T_PLAT && c.y + c.h <= ty * TS + 0.5) return { ok: true, ref: null };
    }
    for (const r of rects) {
      if (c.x < r.x + r.w && c.x + c.w > r.x && y > r.y && y < r.y + (r.oneway ? 6 : r.h) && c.y + c.h <= r.y + 1.5) return { ok: true, ref: r.ref };
    }
    return { ok: false };
  }
  overlapsRect(c, rx, ry, rw, rh) { return c.x < rx + rw && c.x + c.w > rx && c.y < ry + rh && c.y + c.h > ry; }
  inSolid(c, rects) {
    const x1 = Math.floor(c.x / TS), x2 = Math.floor((c.x + c.w - 0.001) / TS);
    const y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h - 0.001) / TS);
    for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) if (this.isSolidTile(this.tileAt(tx, ty))) return true;
    for (const r of rects) if (!r.oneway && this.overlapsRect(c, r.x, r.y, r.w, r.h)) return true;
    return false;
  }

  // ───────── partner AI ─────────
  // A small deterministic planner (all its state lives in c.ai; nothing random):
  //  • NAV GRAPH — nodes are "stand cells" (a free tile with a floor under it: rock/plank/ice, or a dynamic floor: ghost/bloom,
  //    crumble, a closed door/gate top, a lift at one of its ends). Edges are found lazily by SIMULATING short input programs
  //    (walk off a ledge, jumps with 3 hold lengths × mid-air steering, run-up jumps, spring launches) with _aiPhys — an exact
  //    mirror of _moveChar — against the tiles and the dynamic rects frozen in their current state, plus analytic walk edges
  //    and lift "ride" edges. Edge lists are cached per level (shared by every World of that level) and re-simulated only when
  //    a door/gate/ghost near that node changes state.
  //  • ROUTE — resumable A* with a deterministic per-frame work budget (expansions + simulated programs, never wall-clock), to a comfortable spot 1–3 tiles beside the active hero; when that is unreachable (hoist,
  //    lever, gate, gravity…) the closest reachable SAFE spot is used and the partner waits there (re-checked every 2 s).
  //  • EXECUTION — before committing to an edge its input program is re-simulated from the REAL state with time-exact hazard
  //    prediction (saw/press positions at the future frame, lift motion, crumble/ghost timers, spring cool-downs) plus a rest
  //    look-ahead after it (never stop under a press / on a saw path / on a crumble). The predicted trajectory is compared with
  //    reality every frame; any deviation (thread, push, a door) makes it re-plan.
  aiCmd(c, o) {
    const t0 = this._aiNow(), S = this.aiStats || (this.aiStats = { calls: 0, ms: 0, max: 0 });
    let cmd;
    try { cmd = this._aiCmd(c, o); } finally { const d = this._aiNow() - t0; S.calls++; S.ms += d; if (d > S.max) S.max = d; }
    return cmd;
  }
  _aiNow() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  _aiOut(k) { return { mx: k[0], jump: !!k[1], jumpHeld: !!k[2], interact: false }; }
  _aiStart(A, r, walk) { A.mac = { c: r.c, p: r.p, i: 1, walk: !!walk, T: A.T }; return this._aiOut(r.c[0]); }
  _aiCmd(c, o) {
    const A = c.ai || (c.ai = { mac: null, route: null, S: null, T: -1, oAir: 0, bad: new Map(), idle: false, wk: '', wt: 0, wf: 0, airK: null, airT: 0, safe: true, safeT: -1, escT: -1 });
    if (c.dead || c.asleep > 0 || this.won || (this.script && this.script[c.id]) || (c.g || 1) < 0) { A.mac = null; A.route = null; A.S = null; return this._aiOut([0, 0, 0]); }
    const N = this._aiNav(c); this._aiSync(N);
    if (this.reeling || (this.rescueT > 0 && this.rescuer === o)) { A.mac = null; return this._aiOut([0, 0, 0]); }   // being reeled/hoisted: go limp, never fight the thread
    if (A.mac && A.mac.walk && this.follow && c.ground && this._aiTarget(c, o, A, N) !== A.mac.T) A.mac = null;   // a walk is re-planned as soon as the target moves
    if (A.mac) { // keep executing while reality matches the prediction
      const m = A.mac, p = m.p[m.i];
      if (m.i < m.c.length && p && Math.abs(p.x - c.x) < 2 && Math.abs(p.y - c.y) < 2) return this._aiOut(m.c[m.i++]);
      A.mac = null;
    }
    if (!this.follow) return this._aiStay(c, o, A, N);
    if (!c.ground && !this._aiAlmostGround(c)) return this._aiAir(c, o, A, N, true);
    return this._aiGround(c, o, A, N);
  }
  _aiLeaving(c, o) { const dx = this.cx(o) - this.cx(c); return Math.abs(dx) > 8 && o.vx * Math.sign(dx) > 30; }   // walking away from us: follow at once
  _aiAlmostGround(c) { // a taut thread can hold us a hair above the floor: still treat that as standing
    if (c.vy * (c.g || 1) < -30) return false;
    const y = c.y; c.y += 2.5; const ok = this.groundCheck(c, this.solidRects(c)).ok; c.y = y; return ok;
  }
  _aiGround(c, o, A, N) {
    const L = c.gref && this.lifts.indexOf(c.gref) >= 0 ? c.gref : null;
    if (L && this._aiLiftEnd(L) < 0) return this._aiRest(c, o, false);             // riding: stand still, the lift carries us
    if (!o.ground && this._aiUpdraft(o)) { const r = this._aiPursue(c, o, N); if (r) { A.route = null; return this._aiStart(A, r); } }
    const cur = this._aiNodeOf(N, c), T = this._aiTarget(c, o, A, N);
    // the active hero stands on a lift: ride it together (board while it waits at an end)
    const OL = o.ground && o.gref && this.lifts.indexOf(o.gref) >= 0 ? o.gref : null, OE = OL ? this._aiLiftEnd(OL) : -1;
    if (OL && c.gref === OL) { A.route = null; return this._aiRest(c, o, true); }
    A.lg = OL && OE >= 0 ? this.lifts.indexOf(OL) * 2 + OE : -1;
    if (cur < 0) return this._aiUnstick(c, o, A, N);
    if (T < 0) return this._aiHold(c, o, A, N);
    if (A.lg < 0 && this._aiNear(N, cur, T, A.idle ? 3 : 2) && (!o.ground || Math.abs(this.cx(o) - this.cx(c)) < (this._aiLeaving(c, o) ? 12 : A.idle ? 44 : 30)) && this._aiIdleOK(N, cur)) { A.idle = true; A.route = null; A.S = null; return this._aiHold(c, o, A, N); }
    A.idle = false;
    let R = A.route, ri = R ? R.n.indexOf(cur) : -1;
    if (R && ri >= R.e.length && !R.partial && this.t > R.t + 0.3) R = null;            // at the end but not there (the hero shifted): look again
    if (!R || ri < 0 || R.T !== T || R.lg !== A.lg || R.sig !== N.gsig || (R.partial && this.t > R.t + 2)) {
      const res = this._aiSearch(c, o, A, N, cur, T);
      if (!res) return this._aiHold(c, o, A, N);                                       // still thinking (budgeted): hold safely
      R = A.route = res; ri = 0;
    }
    if (ri >= R.e.length) return this._aiHold(c, o, A, N);                            // at the goal / closest reachable spot: wait there
    return this._aiExec(c, o, A, N, R, ri);
  }
  _aiExec(c, o, A, N, R, ri) {
    const W = this.W, e = R.e[ri], key = R.n[ri] + '>' + e.to;
    if (A.wk !== key) { A.wk = key; A.wt = this.t; A.wf = 0; }
    if (this.t - A.wt > 8) { A.bad.set(key, this.t + 15); A.route = null; return this._aiHold(c, o, A, N); }   // stuck on this edge: forget it for a while
    if (e.k === 'r') return this._aiRest(c, o, false);                                // on the lift at the boarding end: wait for the ride
    const later = (n) => R.n.indexOf(n, ri + 1) > ri;
    if (e.k === 'w') {
      const dir = e.to - R.n[ri] > 0 ? 1 : -1;
      // chain straight walk edges; never end a walk on a no-stop cell (crumble, saw/press sweep): cross those in one go
      const noStop = (id) => this._aiNoStop(N, id);
      let j = ri; while (j + 1 < R.e.length && R.e[j + 1].k === 'w' && R.e[j + 1].to - R.n[j + 1] === dir && (j - ri < 7 || noStop(R.n[j + 1]))) j++;
      const stopAtEnd = (j + 1 >= R.e.length && !(this._aiLeaving(c, o) && Math.sign(o.vx) === dir && !R.partial)) || (j + 1 < R.e.length && R.e[j + 1].k !== 'w');
      for (let jj = j; jj >= ri; jj--) {
        if (jj < j && noStop(R.n[jj + 1])) continue;
        const xT = (R.n[jj + 1] % W) * TS + 4, arrive = jj < j || stopAtEnd;
        const r = this._aiTry(c, N, arrive ? this._aiArrivePol(xT) : this._aiPassPol(xT, dir), 150, { look: 40, okEnd: later });
        if (r) return this._aiStart(A, r, true);
      }
      return this._aiHold(c, o, A, N);                                                 // a saw/press/lift is in the way: wait (safely)
    }
    const fx = (R.n[ri] % W) * TS + 4, lift = this._aiLiftFloor(N, R.n[ri]) || this._aiLiftFloor(N, e.to);
    const cont = (n) => { // after landing on a no-stop cell: walk on (straight walk edges) to the first cell where one can stop
      let i = R.n.indexOf(n); if (i < 0 || !this._aiNoStop(N, n)) return null;
      const d = R.n[i + 1] - n; if (i >= R.e.length || R.e[i].k !== 'w') return null;
      while (i < R.e.length && R.e[i].k === 'w' && R.n[i + 1] - R.n[i] === d && this._aiNoStop(N, R.n[i])) i++;
      return this._aiNoStop(N, R.n[i]) ? null : this._aiArrivePol((R.n[i] % W) * TS + 4);
    };
    const r = this._aiTry(c, N, this._aiSpecPol(e.sp, fx), 330, { land: true, look: 40, sweepOK: true, okEnd: later, cont });
    if (r) return this._aiStart(A, r);
    if (Math.abs(c.vx) > 20 && (e.sp.d === Math.sign(c.vx) || e.sp.d === 0)) for (const k of [2, 4, 6, 8, 11, 14, 18]) { // running: take off a little later instead of braking
      const inner = this._aiSpecPol(e.sp, fx), dv = Math.sign(c.vx), pol = (q, f) => (f < k ? [dv, false, false] : inner(q, f - k));
      const r2 = this._aiTry(c, N, pol, 330, { land: true, look: 40, sweepOK: true, okEnd: later, cont }); if (r2) return this._aiStart(A, r2); }
    if (Math.abs(c.x - fx) > 1 || Math.abs(c.vx) > 4) { // not at the take-off point: walk there and stop, then retry
      const a = this._aiTry(c, N, this._aiArrivePol(fx), 90, { look: 30, sweepOK: true, okEnd: (n) => n === R.n[ri] });
      if (a) return this._aiStart(A, a, true);
    } else if (!lift) { // at the take-off point: if it fails even ignoring moving hazards, the edge is stale → forget it
      const u = this._aiTry(c, N, this._aiSpecPol(e.sp, fx), 330, { land: true, timed: false, okEnd: later });
      if (!u && ++A.wf >= 2) { A.bad.set(key, this.t + 20); A.route = null; }
    }
    return this._aiHold(c, o, A, N);
  }
  // follow is off: stand still, but step aside from a saw/press path and never stay on something that will vanish
  _aiStay(c, o, A, N) {
    A.route = null; A.S = null;
    if (!c.ground) return this._aiAir(c, o, A, N, false);
    const L = c.gref && this.lifts.indexOf(c.gref) >= 0 ? c.gref : null;
    if (L) return this._aiRest(c, o, true);
    return this._aiHold(c, o, A, N);
  }
  _aiPrefetch(N, A) { // idle time: simulate the edges of the stand cells around the target ahead of need (small fixed budget)
    if (A.T < 0) return; const W = this.W, tx = A.T % W, ty = (A.T / W) | 0, bud = { n: 120 };
    for (let r = 0; r <= 7 && bud.n > 0; r++) for (let dy = -2; dy <= 2 && bud.n > 0; dy++) for (const dx of r ? [-r, r] : [0]) {
      const x = tx + dx, y = ty + dy; if (!this._aiStand(N, x, y)) continue;
      const id = y * W + x, ent = N.E.get(id); if (ent && !(N.pend && N.pend.has(id))) continue;
      if (!this._aiEdges(N, id, bud) || bud.n <= 0) return; }
  }
  _aiHold(c, o, A, N) {
    if (this.follow) this._aiPrefetch(N, A);
    if (!this._aiSafeHere(c, A, N)) return this._aiEscape(c, o, A, N);
    return this._aiRest(c, o, true);
  }
  _aiTaut(c, o) { return Math.hypot(this.cx(o) - this.cx(c), this.cy(o) - this.cy(c)) > this.L - 8; }
  _aiRest(c, o, face) {
    let k = this._aiRestK(c);
    if (this._aiTaut(c, o)) { // a taut thread drags us: go with it — unless it drags us over an edge / into thorns (then dig in)
      const d = Math.sign(this.cx(o) - this.cx(c)), N = this._aiNav(c), cy = Math.round((c.y + c.h) / TS) - 1, nx = Math.floor((this.cx(c) + d * 9) / TS);
      const bad = c.ground && !this.reeling && (!this._aiStand(N, nx, cy) || this._aiNoStop(N, cy * this.W + nx)) && !this.isSolidTile(this.tileAt(nx, cy));
      k = bad ? [-d, false, false] : [0, false, false]; }
    if (face && k[0] === 0 && Math.abs(c.vx) < 1 && Math.abs(this.cx(o) - this.cx(c)) > 3) c.face = Math.sign(this.cx(o) - this.cx(c));
    return this._aiOut(k);
  }
  _aiInLiftPath(N, s) { // overlapping the space a lift platform moves through (and not riding it): the lift would stop on us
    for (let i = 0; i < this.lifts.length; i++) { const l = this.lifts[i], b = N.lsw[i]; if (s.gref === l) continue;
      for (let k = 0; k < b.length; k += 2) if (s.x < b[k] + l.rw && s.x + s.w > b[k] && s.y < b[k + 1] + l.rh + 1 && s.y + s.h > b[k + 1] + 0.5) return true; }
    return false;
  }
  _aiSafeHere(c, A, N) {
    if (A.safeT > this.t) return A.safe;
    let ok = !this._aiInSweep(N, c) && !this._aiInLiftPath(N, c);
    if (ok) { const s = this._aiState(c); ok = this._aiRun(N, s, (q) => this._aiRestK(q), this._aiCtx(c, true), 0, 75, false, null, true).ok; }
    A.safe = ok; A.safeT = this.t + 0.12; return ok;
  }
  _aiEscape(c, o, A, N) {
    if (A.escT > this.t) return this._aiRest(c, o, false);
    const W = this.W, cy = Math.round((c.y + c.h) / TS) - 1, cx0 = Math.floor((c.x + 4) / TS), pref = Math.sign(this.cx(o) - this.cx(c)) || 1;
    for (let k = 1; k <= 7; k++) for (const d of [pref, -pref]) {
      let okRow = true; for (let i = 1; i <= k; i++) if (!this._aiStand(N, cx0 + d * i, cy)) { okRow = false; break; }
      if (!okRow) continue;
      const r = this._aiTry(c, N, this._aiArrivePol((cx0 + d * k) * TS + 4), 150, { look: 60 });
      if (r) return this._aiStart(A, r);
    }
    const cur = this._aiNodeOf(N, c);
    if (cur >= 0) for (const e of this._aiEdges(N, cur).edges) if (e.k === 's') { const r = this._aiTry(c, N, this._aiSpecPol(e.sp, (cur % W) * TS + 4), 330, { land: true, look: 60 }); if (r) return this._aiStart(A, r); }
    A.escT = this.t + 0.25; return this._aiRest(c, o, false);
  }
  _aiUnstick(c, o, A, N) { // on the ground but not on a known stand cell (overhanging an edge…): step onto the nearest one
    const cy = Math.round((c.y + c.h) / TS) - 1, cx0 = Math.floor((c.x + 4) / TS);
    for (const d of [0, 1, -1]) if (this._aiStand(N, cx0 + d, cy)) { const r = this._aiTry(c, N, this._aiArrivePol((cx0 + d) * TS + 4), 60, { look: 30 }); if (r) return this._aiStart(A, r); }
    if (A.escT > this.t) return this._aiRest(c, o, false);
    const pref = Math.sign(this.cx(o) - this.cx(c)) || 1;   // in a pit / lift well: jump out onto any stand cell
    for (const d of [pref, -pref, 0]) for (const H of [30, 9]) { const r = this._aiTry(c, N, this._aiSpecPol({ d, H, s: 0 }, c.x), 200, { land: true, look: 30, okEnd: (n) => n >= 0 }); if (r) return this._aiStart(A, r); }
    A.escT = this.t + 0.25; return this._aiRest(c, o, false);
  }
  _aiUpdraft(c) { for (const z of this.winds) if ((z.fy || 0) < -PH.GRAV && c.x + c.w > z.x * TS && c.x < (z.x + z.w) * TS && c.y + c.h > z.y * TS && c.y < (z.y + z.h) * TS) return z; return null; }
  _aiPursue(c, o, N) { // the active hero floats up an updraft: get under it and ride along (short, hazard-checked steps)
    const ox = o.x, pol = (s, f) => (f >= 12 ? null : [clamp((ox - s.x) / 8, -1, 1), false, true]);
    return this._aiTry(c, N, pol, 12, { air: true });
  }
  // airborne without a plan (knocked off, pulled, crumble fell…): pick the steering that lands safely and best
  _aiAir(c, o, A, N, follow) {
    if (follow && !o.ground && this._aiUpdraft(o) && this._aiUpdraft(c)) { const r = this._aiPursue(c, o, N); if (r) return this._aiStart(A, r); }
    const d = Math.hypot(this.cx(o) - this.cx(c), this.cy(o) - this.cy(c));
    if (d > this.L - 4 && this.cy(o) < this.cy(c)) return this._aiOut([0, 0, 0]);      // dangling on a taut thread: don't fight it
    if (follow) this._aiTarget(c, o, A, N);
    const R = A.route;
    if (follow && R && c.springT > 0.8) { const W = this.W, cx = Math.floor((c.x + c.w / 2) / TS);
      for (let i = 0; i < R.e.length; i++) { const n = R.n[i], e = R.e[i];
        if (e.k !== 's' || !this._aiSpringCell(n % W, (n / W) | 0) || Math.abs((n % W) - cx) > 1 || c.y > ((n / W) | 0) * TS + 8) continue;
        const okEnd = (m) => R.n.indexOf(m, i + 1) > i;
        for (const ee of [e, ...this._aiEdges(N, n).edges.filter((q) => q.k === 's' && q !== e && okEnd(q.to))]) {   // the planned hop first, then any hop that lands further along
          const r = this._aiTry(c, N, this._aiSpecPol(ee.sp, (n % W) * TS + 4), 330, { land: true, look: 40, sweepOK: true, okEnd }); if (r) return this._aiStart(A, r); } } }
    if (A.airT > this.t && A.airK) return this._aiOut([A.airK, 0, c.vy < 0]);
    let bk = 0, bv = 1e9;
    if (!follow && this._aiRun(N, this._aiState(c), (q) => [0, false, q.vy < 0], this._aiCtx(c, true), 0, 240, true, null).ok) { A.airK = 0; A.airT = this.t + 0.1; return this._aiOut([0, 0, c.vy < 0]); }
    for (const mx of [0, -1, 1, -0.5, 0.5]) {
      const s = this._aiState(c), r = this._aiRun(N, s, (q) => [mx, false, q.vy < 0], this._aiCtx(c, true), 0, 240, true, null);
      let v;
      if (!r.ok) v = 1e6 - (r.f || 0);
      else { const n = r.spr !== undefined ? r.spr : this._aiNodeOf(N, s), i = n >= 0 && A.route && follow ? A.route.n.indexOf(n) : -1;
        v = n < 0 ? 5000 : i >= 0 ? -i : (follow && A.T >= 0 ? 100 + this._aiDist(N, n, A.T) : 100 + Math.abs(s.x - c.x) / TS) + Math.abs(mx) * 0.01; }
      if (v < bv) { bv = v; bk = mx; }
    }
    A.airK = bk; A.airT = this.t + 0.05; return this._aiOut([bk, 0, c.vy < 0]);
  }
  // target = the active hero's stand cell (airborne/flipped: the cell below it), with 1-tile hysteresis
  _aiTarget(c, o, A, N) {
    if (o.dead) return A.T;
    let cell;
    if ((o.g || 1) > 0 && o.ground) { A.oAir = 0; cell = this._aiNodeOf(N, o); if (cell < 0) cell = this._aiProject(N, o);
      if (cell >= 0 && Math.abs(o.vx) > 30) { const d = Math.sign(o.vx), W = this.W, x = cell % W, y = (cell / W) | 0;   // walking: lead it so we keep pace
        for (let k = 1; k <= 3 && this._aiStand(N, x + d * k, y); k++) cell = y * W + x + d * k; } }
    else {
      A.oAir += 1 / 60;
      if ((o.g || 1) > 0 && !this._aiUpdraft(o)) { // airborne: predict where it lands (its own physics, its current input held)
        const k = o.cmd || { mx: 0 }, so = this._aiState(o), r = this._aiRun(N, so, () => [k.mx || 0, false, !!k.jumpHeld], this._aiCtx(o, false), 0, 120, true, null);
        if (r.ok && r.spr === undefined) { const n = this._aiNodeOf(N, so); if (n >= 0) { A.T = n; return n; } } }
      if ((o.g || 1) > 0 && A.oAir < 1.2 && A.T >= 0 && Math.hypot(this.cx(o) - this.cx(c), this.cy(o) - this.cy(c)) < this.L * 0.6) return A.T; cell = this._aiProject(N, o); }
    if (cell < 0) return A.T;
    const W = this.W;
    if (!o.ground && A.T >= 0 && cell !== A.T && ((A.T / W) | 0) === ((cell / W) | 0) && Math.abs((A.T % W) - (cell % W)) <= 1) return A.T;
    return (A.T = cell);
  }
  _aiProject(N, o) {
    const col = Math.floor((o.x + o.w / 2) / TS);
    for (let y = Math.max(0, Math.floor((o.y + o.h - 1) / TS)); y < Math.min(this.H - 1, Math.floor(o.y / TS) + 40); y++) {
      for (const dx of [0, 1, -1]) if (this._aiStand(N, col + dx, y)) return y * this.W + col + dx;
    }
    const cy = Math.floor((o.y + o.h / 2) / TS); // nothing below (updraft, pit): the nearest stand cell around it
    for (let r = 1; r <= 5; r++) for (let dy = -r; dy <= r; dy++) for (const dx of [-r, r]) if (this._aiStand(N, col + dx, cy + dy)) return (cy + dy) * this.W + col + dx;
    return -1;
  }
  _aiNear(N, a, b, r) {
    const W = this.W, ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
    if (Math.abs(ay - by) > 1 || Math.abs(ax - bx) > r) return false;
    const y = Math.min(ay, by); for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) if (this.isSolidTile(this.tileAt(x, y))) return false;
    return true;
  }
  _aiDist(N, a, b) { const W = this.W; return Math.hypot((a % W) - (b % W), 1.6 * (((a / W) | 0) - ((b / W) | 0))); }
  _aiH(N, a, b) { const W = this.W, dx = Math.abs((a % W) - (b % W)), dy = ((b / W) | 0) - ((a / W) | 0); return 1.3 * (Math.max(0, dx - 2) / 6 + (dy < 0 ? -dy * 0.06 : dy * 0.03)); }
  _aiGoal(N, id, T, ox) { const W = this.W; return id !== T && (ox === null || (Math.abs((id % W) * TS + 8 - ox) < 28 && Math.abs((id % W) * TS + 8 - ox) >= 12)) && Math.abs((id % W) - (T % W)) >= 1 && this._aiNear(N, id, T, 2) && this._aiIdleOK(N, id); }
  _aiNoStop(N, id) { const f = N.floors.get(id), W = this.W; return (!!f && f.t === 'c' && !this.isSolidTile(this.tileAt(id % W, ((id / W) | 0) + 1))) || this._aiSweepCell(N, id % W, (id / W) | 0); }
  _aiLiftGoal(N, id, lg) { const f = N.floors.get(id); return !!f && f.t === 'l' && f.o === this.lifts[lg >> 1] && f.e === (lg & 1) && this._aiLiftFloor(N, id); }
  _aiIdleOK(N, id) { // a good place to stand and wait
    const W = this.W, x = id % W, y = (id / W) | 0, b = this.tileAt(x, y + 1);
    if (this.tileAt(x, y) === T_ILLU || N.plc.has(id) || this._aiSpringCell(x, y) || this._aiSweepCell(N, x, y)) return false;
    if (this.isSolidTile(b) || b === T_PLAT) return true;
    const f = N.floors.get(id); return !!f && (f.t === 'd' || f.t === 'a' || (f.t === 'g' && f.o.perm));
  }
  // budgeted, resumable A* (weighted); falls back to the closest reachable safe node
  _aiSearch(c, o, A, N, s0, T) {
    let S = A.S;
    if (!S || S.s0 !== s0 || S.T !== T || S.lg !== A.lg || S.sig !== N.gsig) {
      S = A.S = { s0, T, lg: A.lg, sig: N.gsig, g: new Map([[s0, 0]]), from: new Map(), h: [], best: s0, bm: this._aiDist(N, s0, T), exp: 0 };
      this._aiPush(S.h, this._aiH(N, s0, T), s0, 0);
    }
    const W = this.W, dl = { n: 400 }, lim = this.L < 1000 ? this.L + 24 : 1e9, ox = this.cx(o), oy = this.cy(o);
    let goal = -1, k = 0;
    while (S.h.length) {
      if (dl.n <= 0) return null;
      dl.n--;
      const top = this._aiPop(S.h), id = top[1], gid = top[2];
      if (gid > S.g.get(id) + 1e-9) continue;
      if (id !== s0 && (S.lg >= 0 ? this._aiLiftGoal(N, id, S.lg) : this._aiGoal(N, id, T, o.ground ? ox : null))) { goal = id; break; }
      const ent = this._aiEdges(N, id, dl);
      if (!ent) { this._aiPush(S.h, top[0], id, gid); return null; }    // edge simulation ran out of this frame's budget: resume next frame
      if (++S.exp > 2500) break;
      for (const e of ent.edges) {
        if (!this._aiEdgeOK(N, A, id, e)) continue;
        const ng = gid + e.c, pg = S.g.get(e.to);
        if (pg !== undefined && ng >= pg) continue;
        if (lim < 1e9 && Math.hypot((e.to % W) * TS + 8 - ox, ((e.to / W) | 0) * TS + 8 - oy) > lim) continue;
        S.g.set(e.to, ng); S.from.set(e.to, [id, e]);
        const m = this._aiDist(N, e.to, T);
        if ((m < S.bm - 1e-6 || (m < S.bm + 1e-6 && ng < S.g.get(S.best))) && this._aiIdleOK(N, e.to)) { S.bm = m; S.best = e.to; }
        this._aiPush(S.h, ng + this._aiH(N, e.to, T), e.to, ng);
      }
    }
    const end = goal >= 0 ? goal : S.best, n = [end], es = [];
    for (let x = end; x !== s0;) { const [p, ed] = S.from.get(x); n.unshift(p); es.unshift(ed); x = p; }
    A.S = null;
    return { n, e: es, T, lg: S.lg, sig: N.gsig, t: this.t, partial: goal < 0 };
  }
  _aiPush(h, f, id, g) { h.push([f, id, g]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; const q = h[p]; h[p] = h[i]; h[i] = q; i = p; } }
  _aiPop(h) {
    const top = h[0], last = h.pop();
    if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; const q = h[m]; h[m] = h[i]; h[i] = q; i = m; } }
    return top;
  }
  _aiEdgeOK(N, A, from, e) {
    const b = A.bad.get(from + '>' + e.to); if (b !== undefined && b > this.t) return false;
    if (e.k === 'r') return this._aiLiftRuns(this.lifts[e.L]);
    return this._aiStand(N, e.to % this.W, (e.to / this.W) | 0);
  }
  // ── nav graph ──
  _aiKey() {
    if (this._aiK) return this._aiK;
    let h = 2166136261; const t = this.tiles; for (let i = 0; i < t.length; i++) { h ^= t[i]; h = Math.imul(h, 16777619); }
    const js = JSON.stringify(this.lv.ents); let h2 = 2166136261; for (let i = 0; i < js.length; i++) { h2 ^= js.charCodeAt(i); h2 = Math.imul(h2, 16777619); }
    return (this._aiK = [this.W, this.H, h >>> 0, h2 >>> 0, this.gravs.length, this.winds.length, this.springs.length, this.saws.length, this.presses.length, this.lifts.length, this.doors.length].join(':'));
  }
  _aiNav(c) {
    const M = this._aiN || (this._aiN = {}); if (M[c.id]) return M[c.id];
    const key = this._aiKey() + '|' + c.id + '|' + c.jumpV, G = World._aiCache || (World._aiCache = new Map());
    let E = G.get(key); if (!E) { E = new Map(); G.set(key, E); while (G.size > 12) G.delete(G.keys().next().value); }
    const W = this.W, N = M[c.id] = { id: c.id, jumpV: c.jumpV, E, floors: new Map(), dyn: [], sweeps: [], gc: new Set(), up: new Set(), lp: new Set(), plc: new Set(), swc: new Map(), gsig: null, gt: -1, sr: null, blk: null, ltr: new Map() };
    const addF = (rx, ry, rw, f) => { const row = Math.round(ry / TS) - 1; for (let x = Math.floor(rx / TS); x <= Math.floor((rx + rw - 1) / TS); x++) if (!N.floors.has(row * W + x)) N.floors.set(row * W + x, f); };
    this.ghosts.forEach((g) => addF(g.rx, g.ry, g.rw, { t: 'g', o: g }));
    this.crumbles.forEach((k) => addF(k.rx, k.ry, k.rw, { t: 'c', o: k }));
    this.lifts.forEach((l) => { addF(l.ox, l.oy, l.rw, { t: 'l', o: l, e: 0 }); addF(l.x2 * TS, l.y2 * TS, l.rw, { t: 'l', o: l, e: 1 }); });
    this.doors.forEach((d) => addF(d.rx, d.ry, d.rw, { t: 'd', o: d }));
    this.gates.forEach((g) => addF(g.rx, g.ry, g.rw, { t: 'a', o: g }));
    N.dyn = [...this.doors.map((o) => ['d', o]), ...this.gates.map((o) => ['a', o]), ...this.ghosts.map((o) => ['g', o])];
    for (const p of this.presses) N.sweeps.push({ p: 1, x0: p.rx - 2, y0: p.ry0, x1: p.rx + p.rw + 2, y1: p.ry0 + p.drop + p.rh + 1 });
    for (const s of this.saws) { const x2 = s.x2 !== undefined ? s.x2 : s.x, y2 = s.y2 !== undefined ? s.y2 : s.y; N.sweeps.push({ ax: s.x * TS + 8, ay: s.y * TS + 8, bx: x2 * TS + 8, by: y2 * TS + 8, r: s.r + 6 }); }
    for (const z of this.gravs) for (let y = Math.floor(z.ry / TS) - 1; y <= Math.floor((z.ry + z.rh) / TS); y++) for (let x = Math.floor(z.rx / TS) - 1; x <= Math.floor((z.rx + z.rw) / TS); x++) {
      const px = x * TS + 8, py = (y + 1) * TS - 5.5; if (px > z.rx && px < z.rx + z.rw && py > z.ry && py < z.ry + z.rh) N.gc.add(y * W + x); }
    for (const p of this.plates) N.plc.add(p.y * W + p.x);
    N.lsw = this.lifts.map((l) => { const ax = l.ox, ay = l.oy, bx = l.x2 * TS, by = l.y2 * TS, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6) + 1, b = [];
      for (let i = 0; i <= n; i++) b.push(ax + (bx - ax) * i / n, ay + (by - ay) * i / n); return b; });
    for (const l of this.lifts) { const ax = l.ox, ay = l.oy, bx = l.x2 * TS, by = l.y2 * TS, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4) + 1;   // the platform sweeps here: never stand in its way
      for (let i = 0; i <= n; i++) { const px = ax + (bx - ax) * i / n, py = ay + (by - ay) * i / n;
        for (let y = Math.floor((py - 10) / TS); y <= Math.floor((py + l.rh - 0.01) / TS); y++) for (let x = Math.floor(px / TS); x <= Math.floor((px + l.rw - 0.01) / TS); x++) {
          const f = N.floors.get(y * W + x); if (!(f && f.t === 'l') && !this.isSolidTile(this.tileAt(x, y))) N.lp.add(y * W + x); } } }
    for (const z of this.winds) if ((z.fy || 0) < -PH.GRAV) for (let y = Math.floor(z.y) - 1; y <= Math.ceil(z.y + z.h); y++) for (let x = Math.floor(z.x) - 1; x <= Math.ceil(z.x + z.w); x++) {
      const bx = x * TS + 4, by = (y + 1) * TS - 11; if (bx + 8 > z.x * TS && bx < (z.x + z.w) * TS && by + 11 > z.y * TS && by < (z.y + z.h) * TS) N.up.add(y * W + x); }   // an updraft lifts you off this floor
    return N;
  }
  _aiBit(N, i) { const [t, o] = N.dyn[i]; return t === 'd' ? (o.open >= 0.99 ? '1' : '0') : t === 'a' ? (o.ch && this.ch[o.ch] ? '1' : '0') : (o.vis > 0.35 ? '1' : '0'); }
  _aiSync(N) {
    if (N.gt === this.t) return; N.gt = this.t;
    let s = ''; for (let i = 0; i < N.dyn.length; i++) s += this._aiBit(N, i);
    if (s !== N.gsig) { N.gsig = s; N.sr = null; N.blk = null; }
  }
  _aiSR(N) { // the dynamic rects frozen in their current state (lifts: both end positions, one-way) for building edges
    if (N.sr) return N.sr;
    const out = [], blk = new Set(), W = this.W;
    const solid = (x, y, w, h, ref) => { out.push({ x, y, w, h, ref }); for (let ty = Math.floor(y / TS); ty <= Math.floor((y + h - 1) / TS); ty++) for (let tx = Math.floor(x / TS); tx <= Math.floor((x + w - 1) / TS); tx++) blk.add(ty * W + tx); };
    for (const d of this.doors) if (d.open < 0.99) solid(d.rx, d.ry, d.rw, d.rh, d);
    for (const g of this.gates) if (!(g.ch && this.ch[g.ch])) solid(g.rx, g.ry, g.rw, g.rh, g);
    for (const g of this.ghosts) if (g.vis > 0.35) out.push({ x: g.rx, y: g.ry, w: g.rw, h: 4, oneway: true, ref: g });
    for (const k of this.crumbles) out.push({ x: k.rx, y: k.ry, w: k.rw, h: 5, oneway: true, ref: k });
    for (const l of this.lifts) { out.push({ x: l.ox, y: l.oy, w: l.rw, h: l.rh, oneway: true, ref: l }); out.push({ x: l.x2 * TS, y: l.y2 * TS, w: l.rw, h: l.rh, oneway: true, ref: l }); }
    N.sr = out; N.blk = blk; return out;
  }
  _aiDynRect(t, o) { return t === 'g' ? { x: o.rx, y: o.ry, w: o.rw, h: 4 } : { x: o.rx, y: o.ry, w: o.rw, h: o.rh }; }
  _aiLiftRuns(l) { return !!l && (l.auto || !!this.ch[l.ch]); }
  _aiLiftEnd(l) { return Math.hypot(l.px - l.ox, l.py - l.oy) < 0.5 ? 0 : Math.hypot(l.px - l.x2 * TS, l.py - l.y2 * TS) < 0.5 ? 1 : -1; }
  _aiLiftFloor(N, id) { const f = N.floors.get(id); return !!f && f.t === 'l' && !this.isSolidTile(this.tileAt(id % this.W, ((id / this.W) | 0) + 1)); }
  _aiFloorOK(f) {
    if (f.t === 'g') return f.o.vis > 0.35;
    if (f.t === 'd') return f.o.open < 0.99;
    if (f.t === 'a') return !(f.o.ch && this.ch[f.o.ch]);
    if (f.t === 'l') return this._aiLiftRuns(f.o) || this._aiLiftEnd(f.o) === f.e;
    return true;
  }
  _aiStand(N, x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H - 1) return false;
    const t = this.tileAt(x, y); if (this.isSolidTile(t) || t === T_SPIKE || t === T_PLAT) return false;
    const id = y * this.W + x; if (N.gc.has(id) || N.up.has(id) || N.lp.has(id)) return false;
    if (!N.blk) this._aiSR(N); if (N.blk.has(id)) return false;
    const b = this.tileAt(x, y + 1); if (this.isSolidTile(b) || b === T_PLAT) return true;
    const f = N.floors.get(id); return !!f && this._aiFloorOK(f);
  }
  _aiNodeOf(N, s) {
    const fy = s.y + s.h, cy = Math.round(fy / TS) - 1;
    if (Math.abs(fy - (cy + 1) * TS) > 1.5) return -1;
    for (const ox of [4, 0.5, 7.5]) { const cx = Math.floor((s.x + ox) / TS); if (!this._aiStand(N, cx, cy)) continue;
      if (this._aiSpringCell(cx, cy) && (s.x + s.w <= cx * TS + 1 || s.x >= (cx + 1) * TS - 1)) continue;   // beside a spring, not on its pad
      return cy * this.W + cx; }
    return -1;
  }
  _aiSpringCell(x, y) { for (const s of this.springs) if (y === s.y && x >= s.x && x < s.x + s.w) return true; return false; }
  _aiSweepCell(N, x, y) {
    const id = y * this.W + x; let v = N.swc.get(id);
    if (v === undefined) { v = this._aiInSweep(N, { x: x * TS + 4, y: (y + 1) * TS - 11, w: 8, h: 11 }); N.swc.set(id, v); }
    return v;
  }
  _aiInSweep(N, s) {
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    for (const q of N.sweeps) {
      if (q.p) { if (s.x < q.x1 && s.x + s.w > q.x0 && s.y < q.y1 && s.y + s.h > q.y0) return true; continue; }
      const vx = q.bx - q.ax, vy = q.by - q.ay, L2 = vx * vx + vy * vy, u = L2 ? clamp(((cx - q.ax) * vx + (cy - q.ay) * vy) / L2, 0, 1) : 0;
      if (Math.hypot(cx - q.ax - u * vx, cy - q.ay - u * vy) < q.r) return true;
    }
    return false;
  }
  _aiEdges(N, id, dl) {
    const ent = N.E.get(id);
    if (ent) { let s = ''; for (const i of ent.rel) s += this._aiBit(N, i); if (s === ent.sig) return ent; }
    return this._aiGen(N, id, dl);
  }
  _aiGen(N, id, dl) { // simulate the candidate input programs from "standing still in the middle of this cell" (resumable: dl = deadline)
    const pend = N.pend || (N.pend = new Map()), P = pend.get(id);
    if (P && P.sig === N.gsig) return this._aiGenRun(N, id, P, dl);
    const W = this.W, cx = id % W, cy = (id / W) | 0, x0 = cx * TS + 4, y0 = (cy + 1) * TS - 11;
    const rects = this._aiSR(N).filter((r) => r.x < x0 + 220 && r.x + r.w > x0 - 220 && r.y < y0 + 240 && r.y + r.h > y0 - 240);
    const ctx = { rects, timed: false, t0: 0, spc: [], bb: [x0 - 20, y0 - 20, x0 + 28, y0 + 31] };
    const out = new Map(), add = (to, c, k, sp, hz) => { if (to < 0 || to === id) return; const p = out.get(to); if (!p || c < p.c) out.set(to, { to, c, k, sp, hz }); };
    const specs = [], spring = (d) => { specs.push({ d, H: 0, hh: 1, s: 0 }); for (const k of [16, 30]) for (const a of d ? [0, -d] : [-1, 1]) specs.push({ d, H: 0, hh: 1, s: 2, k, a }); };
    if (this._aiSpringCell(cx, cy)) { spring(0); spring(-1); spring(1); }
    else {
      for (const d of [-1, 1]) {
        const nx = cx + d, t = this.tileAt(nx, cy);
        if (this.isSolidTile(t) || N.blk.has(cy * W + nx)) continue;
        if (this._aiSpringCell(nx, cy)) { spring(d); continue; }
        if (t !== T_SPIKE && this._aiStand(N, nx, cy)) { add(cy * W + nx, 1 / 6 + (t === T_ILLU ? 4 : 0) + (this._aiSweepCell(N, nx, cy) ? 0.4 : 0), 'w', null, 0); continue; }
        specs.push({ d, H: 0, s: 0 }, { d, H: 0, s: 2, k: 2, a: 0 }, { d, H: 0, s: 2, k: 1, a: -d });
        if (N.up.has(cy * W + nx)) for (const k of [12, 30, 55, 85]) for (const a of [0, -d]) specs.push({ d, H: 0, s: 2, k, a });   // ride the updraft, then steer
      }
      for (const H of [9, 30]) for (const a of [0, -1, 1]) specs.push(a ? { d: 0, H, s: 1, a } : { d: 0, H, s: 0 });
      for (const d of [-1, 1]) {
        for (const H of [4, 9, 30]) specs.push({ d, H, s: 0 }, { d, H, s: 1, a: 0 }, { d, H, s: 2, k: 10, a: 0 });
        specs.push({ d, H: 30, s: 0, ru: 4 }, { d, H: 30, s: 1, a: -d });
      }
    }
    let longF = 170; for (const w of this.winds) if (w.x * TS < x0 + 200 && (w.x + w.w) * TS > x0 - 200 && w.y * TS < y0 + 200 && (w.y + w.h) * TS > y0 - 260) longF = 260;
    for (const s of this.springs) if (Math.abs(s.x * TS - x0) < 220 && Math.abs(s.y * TS - y0) < 240) longF = 260;
    const P2 = { sig: N.gsig, specs, i: 0, out, ctx, longF, x0, y0, cx, cy };
    pend.set(id, P2); return this._aiGenRun(N, id, P2, dl);
  }
  _aiGenRun(N, id, P, dl) {
    const { specs, out, ctx, longF, x0, y0, cx, cy } = P, W = this.W;
    const add = (to, c, k, sp, hz) => { if (to < 0 || to === id) return; const p = out.get(to); if (!p || c < p.c) out.set(to, { to, c, k, sp, hz }); };
    ctx.win = [x0 - 240, y0 - 280, x0 + 248, y0 + 300];
    for (; P.i < specs.length; P.i++) {
      if (dl !== undefined) { if (P.i > 0 && dl.n <= 0) return null; dl.n -= 12; }
      const sp = specs[P.i];
      const s = { id: N.id, x: x0, y: y0, w: 8, h: 11, vx: 0, vy: 0, ground: true, gref: null, coyote: 0, buf: 0, g: 1, onIce: this.tileAt(cx, cy + 1) === T_ICE, springT: 0, shade: 0, jumpV: N.jumpV, air: 0, hz: 0, il: 0 };
      ctx.spc = [];
      const rr = this._aiRun(N, s, this._aiSpecPol(sp, x0), ctx, 0, longF, true, null); if (!rr.ok) continue;
      const to = rr.spr !== undefined ? rr.spr : this._aiNodeOf(N, s), cost = s.f / 60 + (sp.H ? 0.25 : 0) + (s.hz ? 1 : 0) + (s.il ? 4 : 0), hz = s.hz;
      if (to < 0 || (rr.spr === undefined && !this._aiRun(N, s, (q) => this._aiRestK(q), ctx, s.f, 8, false, null, true).ok)) continue;   // the landing must hold (no sinking through a one-way edge)
      add(to, cost, 's', sp, hz);
    }
    N.pend.delete(id);
    const fl = N.floors.get(id);
    if (fl && fl.t === 'l' && this._aiLiftFloor(N, id)) { const l = fl.o, dxc = l.x2 - l.x, dyc = l.y2 - l.y, to = id + (fl.e ? -1 : 1) * (dyc * W + dxc);
      out.set(to, { to, c: Math.hypot(dxc, dyc) * TS / l.speed + (l.pause != null ? l.pause : 2.6) + 1, k: 'r', L: this.lifts.indexOf(l), sp: null, hz: 0 }); }
    const bb = ctx.bb, rel = [];
    N.dyn.forEach(([t, o], i) => { const r = this._aiDynRect(t, o); if (r.x < bb[2] + 18 && r.x + r.w > bb[0] - 18 && r.y < bb[3] + 18 && r.y + r.h > bb[1] - 18) rel.push(i); });
    const ent = { rel, sig: rel.map((i) => this._aiBit(N, i)).join(''), edges: [...out.values()] };
    N.E.set(id, ent); return ent;
  }
  // ── input programs ──
  _aiSpecPol(sp, x0) { // d: direction, H: jump-hold frames (0 = walk), s: steering (1 = after the apex, 2 = k frames after take-off) → a, ru: run-up px
    let jf = -1, airF = 0, apex = false, left = false;
    return (s, f) => {
      let mx = sp.d, jp = false, jh = !!sp.hh;
      if (!s.ground) { left = true; airF++; if (s.vy * (s.g || 1) >= 0) apex = true; }
      if (sp.ru && !left && jf < 0 && (sp.d > 0 ? s.x < x0 + sp.ru : s.x > x0 - sp.ru)) return [mx, false, jh];
      if (sp.H > 0 && jf < 0 && s.ground) { jf = f; jp = true; }
      if (jf >= 0 && f < jf + sp.H) jh = true;
      if (sp.s === 1 && apex) mx = sp.a; else if (sp.s === 2 && airF > sp.k) mx = sp.a;
      return [mx, jp, jh];
    };
  }
  _aiArrivePol(xT) { // walk to x = xT and stop there (brakes early on ice, leans into the wind)
    return (s) => {
      const d = xT - s.x, v = s.vx;
      if (s.ground && Math.abs(d) < 1 && Math.abs(v) < 4) return null;
      if (!s.ground) return [clamp(d / 6, -1, 1), false, false];
      if (s.onIce) { if (Math.sign(v) === Math.sign(d) && Math.abs(d) <= v * v / 440 + 2) return [-Math.sign(v), false, false]; if (Math.abs(d) < 1.5) return [Math.abs(v) > 5 ? -Math.sign(v) : 0, false, false]; return [Math.sign(d), false, false]; }
      const w = this._aiWindAt(s);
      return [clamp(d / 5 - w * 0.25 / PH.RUN, -1, 1), false, false];
    };
  }
  _aiPassPol(xT, dir) { return (s) => ((xT - s.x) * dir <= 0 ? null : [dir, false, false]); }
  _aiRestK(s) { // standing still: brake on ice, lean against wind
    if (!s.ground) return [0, false, false];
    if (s.onIce && Math.abs(s.vx) > 5) return [-Math.sign(s.vx), false, false];
    const w = this._aiWindAt(s); return [w ? clamp(-w * 0.25 / PH.RUN, -1, 1) : 0, false, false];
  }
  _aiWindAt(s) { let f = 0; for (const w of this.winds) if (s.x + s.w > w.x * TS && s.x < (w.x + w.w) * TS && s.y + s.h > w.y * TS && s.y < (w.y + w.h) * TS) f += (w.fx || 0); return f; }
  // ── simulation ──
  _aiState(c) { return { id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, vx: c.vx, vy: c.vy, ground: c.ground, gref: c.gref, coyote: c.coyote, buf: c.buf, g: c.g || 1, onIce: c.onIce, springT: c.springT || 0, shade: c.shade || 0, jumpV: c.jumpV, air: c.ground ? 0 : 1, hz: 0, il: 0 }; }
  // runs program `pol` (returns [mx, jumpPressed, jumpHeld] or null = done) and reports {ok}; land: stop at the first landing
  _aiTry(c, N, pol, maxF, opt) {
    const s = this._aiState(c), ctx = this._aiCtx(c, opt.timed !== false), rec = { c: [], p: [{ x: s.x, y: s.y }] };
    s.air = 0;
    const r = this._aiRun(N, s, pol, ctx, 0, maxF, !!opt.land, rec);
    if (r.ok && r.spr !== undefined && rec.c.length) return opt.okEnd && !opt.okEnd(r.spr) ? null : rec;   // ends relaunched by a spring: the next hop is planned in the air
    if (!r.ok || !rec.c.length || (!s.ground && !opt.air)) return null;
    if (opt.okEnd && !opt.okEnd(this._aiNodeOf(N, s))) return null;
    if (opt.cont) { // landed on a no-stop cell (crumble, hazard sweep): the look-ahead keeps walking along the route instead of resting
      const cp = opt.cont(this._aiNodeOf(N, s));
      if (cp) { const r2 = this._aiRun(N, s, cp, ctx, rec.c.length, 150, false, null, true); if (!r2.ok) return null; r2.f0 = 0; }
    }
    if (opt.look) {
      if ((!opt.sweepOK && this._aiInSweep(N, s)) || this._aiInLiftPath(N, s)) return null;
      if (!this._aiRun(N, s, (q) => this._aiRestK(q), ctx, rec.c.length, opt.look, false, null, true).ok) return null;
    }
    return rec;
  }
  _aiCtx(c, timed) {
    const out = [], cx = c.x, cy = c.y;
    for (const r of this.solidRects(c)) {
      if (r.lift) { const l = r.ref; if (Math.min(l.ox, l.x2 * TS) > cx + 300 || Math.max(l.ox, l.x2 * TS) + l.rw < cx - 300 || Math.min(l.oy, l.y2 * TS) > cy + 300 || Math.max(l.oy, l.y2 * TS) + l.rh < cy - 300) continue; }
      else if (r.x > cx + 260 || r.x + r.w < cx - 260 || r.y > cy + 260 || r.y + r.h < cy - 260) continue;
      const q = { x: r.x, y: r.y, w: r.w, h: r.h, oneway: r.oneway, ref: r.ref, off: Infinity, tr: null, cr: 0 };
      if (r.lift) q.tr = this._aiLiftTrack(r.ref);
      else if (this.ghosts.indexOf(r.ref) >= 0) { if (!r.ref.perm) q.off = Math.ceil((r.ref.vis - 0.35) * 60); }
      else if (this.crumbles.indexOf(r.ref) >= 0) { q.cr = 1; if (r.ref.st === 1) q.off = Math.max(1, Math.ceil(r.ref.tm * 60 - 1e-6)); }
      out.push(q);
    }
    return { rects: out, timed, t0: this.t, spc: [] };
  }
  _aiLiftTrack(l) { // the lift's future positions (exact copy of the _updateDyn shuttle logic, riders ignored), cached per frame
    const N0 = this._aiLT || (this._aiLT = new Map()), k0 = N0.get(l);
    if (k0 && k0.t === this.t) return k0.a;
    const on = l.auto ? true : !!this.ch[l.ch], pause = l.pause != null ? l.pause : 2.6, dt = 1 / 60, a = new Float64Array(360 * 3);
    let px = l.px, py = l.py, goUp = l.goUp, wait = l.wait, arr = l._arr, wasOn = l._wasOn;
    for (let k = 0; k < 360; k++) {
      if (goUp === undefined) { goUp = true; wait = 0; }
      if (!on) goUp = false;
      if (!l.auto && on && !wasOn) { goUp = true; wait = 0; arr = 0; }
      wasOn = !!on;
      const atTop = Math.hypot(px - l.x2 * TS, py - l.y2 * TS) < 0.5, atBot = Math.hypot(px - l.ox, py - l.oy) < 0.5;
      if (on && ((goUp && atTop) || (!goUp && atBot))) { if (wait <= 0 && !arr) { wait = pause; arr = 1; } wait -= dt; if (wait <= 0) { goUp = !goUp; arr = 0; } }
      const tx = goUp ? l.x2 * TS : l.ox, ty = goUp ? l.y2 * TS : l.oy, dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy);
      let mx = 0, my = 0; if (d > 0.01) { const q = Math.min(1, l.speed * dt / d); mx = dx * q; my = dy * q; }
      px += mx; py += my; a[k * 3] = px; a[k * 3 + 1] = py; a[k * 3 + 2] = mx;
    }
    N0.set(l, { t: this.t, a }); return a;
  }
  _aiCtxFrame(ctx, s, f) { // advance the dynamic rects to frame f (the engine moves lifts and their riders before the characters)
    for (const q of ctx.rects) {
      if (q.tr) { const k = Math.min(f - 1, 359) * 3, px = q.tr[k], py = q.tr[k + 1];
        if (py > q.y && s.gref !== q.ref && s.x < px + q.w && s.x + s.w > px && s.y < py + q.h + 2 && s.y + s.h > py) return 'lift';   // the engine stops a descending lift on us: prediction breaks
        if (s.ground && s.gref === q.ref) { s.y = py - s.h; s.x += q.tr[k + 2]; } q.x = px; q.y = py; }
      else if (q.cr && q.off === Infinity && s.ground && s.gref === q.ref) q.off = f + 38;
      if (f >= q.off) q.x = -1e6;
    }
    return null;
  }
  _aiRun(N, s, pol, ctx, f0, nF, land, rec, stay) {
    for (let f = f0; f < f0 + nF; f++) {
      if (f > 0) { const b = this._aiCtxFrame(ctx, s, f); if (b) return { ok: false, why: b, f }; }
      const k = pol(s, f - f0);
      if (!k) return { ok: true, f };
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      for (const z of this.gravs) if (cx > z.rx && cx < z.rx + z.rw && cy > z.ry && cy < z.ry + z.rh && (z.dir || -1) !== s.g) return { ok: false, why: 'grav', f };
      this._aiPhys(s, k[0], k[1], k[2], ctx.rects);
      if (rec) { rec.c.push(k); rec.p.push({ x: s.x, y: s.y }); }
      if (!s.ground) s.air = 1;
      const hz = this._aiHaz(N, s, ctx, f, k[2]); if (hz) return { ok: false, why: hz, f };
      if (stay && !s.ground) return { ok: false, why: 'fall', f };
      if (land && s.spr !== undefined) { s.f = f + 1 - f0; return { ok: true, f: f + 1, spr: s.spr }; }
      if (land && s.air && s.ground) { s.f = f + 1 - f0; return { ok: true, f: f + 1 }; }
    }
    return { ok: !land, why: 'time', f: f0 + nF };
  }
  _aiPhys(s, mx, jp, jh, rects) { // exact mirror of _moveChar for an awake character, dt = 1/60 (tools/ai_check.cjs verifies it)
    const dt = 1 / 60, onG = s.ground, gd = s.g || 1;
    let wfx = 0; for (const w of this.winds) if (s.x + s.w > w.x * TS && s.x < (w.x + w.w) * TS && s.y + s.h > w.y * TS && s.y < (w.y + w.h) * TS) wfx += (w.fx || 0);
    const tv = mx * PH.RUN * (s.shade > 0 ? 1.1 : 1) + (onG ? wfx * 0.25 : 0), ice = onG && s.onIce;
    const acc = Math.abs(mx) > 0.05 ? (onG ? PH.ACC_G * (ice ? 0.2 : 1) : PH.ACC_A) : (onG ? PH.DEC_G * (ice ? 0.07 : 1) : PH.DEC_A);
    if (s.vx < tv) s.vx = Math.min(tv, s.vx + acc * dt); else if (s.vx > tv) s.vx = Math.max(tv, s.vx - acc * dt);
    s.coyote = onG ? PH.COYOTE : Math.max(0, s.coyote - dt);
    s.buf = jp ? PH.BUF : Math.max(0, s.buf - dt);
    if (s.buf > 0 && s.coyote > 0) { s.vy = -s.jumpV * gd; s.buf = 0; s.coyote = 0; s.ground = false; s.gref = null; }
    s.vy += (s.vy * gd > 0 ? PH.GRAV_FALL : PH.GRAV) * dt * gd;
    s.springT = Math.max(0, (s.springT || 0) - dt);
    if (s.vy * gd < -90 && !jh && !(s.springT > 0)) s.vy += PH.CUT * dt * gd;
    if (s.vy * gd > PH.MAXFALL) s.vy = PH.MAXFALL * gd;
    for (const w of this.winds) if (s.x + s.w > w.x * TS && s.x < (w.x + w.w) * TS && s.y + s.h > w.y * TS && s.y < (w.y + w.h) * TS) { if (!s.ground) s.vx += (w.fx || 0) * dt; s.vy += (w.fy || 0) * dt; }
    s.ground = false; s.gref = null;
    const n = Math.ceil(Math.max(Math.abs(s.vx), Math.abs(s.vy)) * dt / 4) || 1;
    for (let i = 0; i < n; i++) { this.moveX(s, s.vx * dt / n, rects); this.moveY(s, s.vy * dt / n, rects); }
    if (!s.ground) { const gc = this.groundCheck(s, rects); if (gc.ok && s.vy * gd >= 0) { s.ground = true; s.gref = gc.ref; } } else s.vy = 0;
    s.onIce = s.ground && this.tileAt(Math.floor((s.x + s.w / 2) / TS), Math.floor((gd > 0 ? s.y + s.h + 1 : s.y - 1) / TS)) === T_ICE;
  }
  _aiHaz(N, s, ctx, f, jh) { // what would hurt the character at frame f (a little stricter than the engine); also springs
    const x1 = Math.floor(s.x / TS), x2 = Math.floor((s.x + s.w) / TS), y1 = Math.floor(s.y / TS), y2 = Math.floor((s.y + s.h + 1) / TS);
    for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) { const t = this.tileAt(tx, ty);
      if (t === T_SPIKE && s.x + s.w > tx * TS + 1 && s.x < tx * TS + 15 && s.y + s.h > ty * TS + 5) return 'spike';
      if (t === T_ILLU) s.il = 1; }
    if (s.y > this.H * TS) return 'fall';
    if (ctx.win && (s.x < ctx.win[0] || s.y < ctx.win[1] || s.x > ctx.win[2] || s.y > ctx.win[3])) return 'far';
    if (ctx.bb) { const b = ctx.bb; if (s.x < b[0]) b[0] = s.x; if (s.y < b[1]) b[1] = s.y; if (s.x + s.w > b[2]) b[2] = s.x + s.w; if (s.y + s.h > b[3]) b[3] = s.y + s.h; if (!s.hz && this._aiInSweep(N, s)) s.hz = 1; }
    const dt = 1 / 60;
    for (let i = 0; i < this.springs.length; i++) { const sp = this.springs[i];
      if ((ctx.spc[i] || 0) > f || (ctx.timed && sp.cool - (f + 1) * dt > 0)) continue;
      const g = s.g || 1;
      if (s.x + s.w > sp.x * TS + 1 && s.x < (sp.x + sp.w) * TS - 1 && s.y + s.h > sp.y * TS + 6 && s.y + s.h < sp.y * TS + 19 && s.vy * g >= -20) {
        if (s.air) s.spr = sp.y * this.W + clamp(Math.floor((s.x + s.w / 2) / TS), sp.x, sp.x + sp.w - 1);   // landed on a spring: relaunched
        s.vy = -sp.power * g * (jh ? 1.08 : 1); s.ground = false; s.gref = null; s.springT = 0.9; s.air = 1; ctx.spc[i] = f + 15; } }
    if (ctx.timed) {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      for (const sw of this.saws) for (const tt of [f, f + 1]) { const p = this._aiSawAt(sw, ctx.t0 + tt * dt); if (Math.hypot(cx - p[0], cy - p[1]) < sw.r + 6.5) return 'saw'; }
      for (const p of this.presses) { const e = Math.max(this._aiPressAt(p, ctx.t0 + f * dt), this._aiPressAt(p, ctx.t0 + (f + 2) * dt));
        if (e > 0.15 && s.x < p.rx + p.rw + 1 && s.x + s.w > p.rx - 1 && s.y < p.ry0 + e * p.drop + p.rh + 1 && s.y + s.h > p.ry0 + e * p.drop) return 'press'; }
    }
    return null;
  }
  _aiSawAt(s, t) { // same formula as _hazards
    const x2 = s.x2 !== undefined ? s.x2 : s.x, y2 = s.y2 !== undefined ? s.y2 : s.y, dist = Math.hypot((x2 - s.x) * TS, (y2 - s.y) * TS) || 1;
    const u = ((t * s.speed / dist + s.phase) % 2 + 2) % 2, k = u < 1 ? u : 2 - u, e = k * k * (3 - 2 * k);
    return [(s.x + (x2 - s.x) * e) * TS + 8, (s.y + (y2 - s.y) * e) * TS + 8];
  }
  _aiPressAt(p, t) { const ph = (((t / p.period) + p.phase) % 1 + 1) % 1; return ph < 0.5 ? 0 : ph < 0.58 ? (ph - 0.5) / 0.08 : ph < 0.78 ? 1 : 1 - (ph - 0.78) / 0.22; }
  // legacy helpers (used by chapter tests)
  groundAheadDepth(c, dir) {
    const fx = this.cx(c) + dir * 6; const tx = Math.floor(fx / TS); const fty = Math.floor((c.y + c.h + 1) / TS);
    for (let k = 0; k < 8; k++) { const t = this.tileAt(tx, fty + k); if (this.isSolidTile(t) || t === T_PLAT) return k; if (t === T_SPIKE) return 99; }
    for (const k of this.crumbles) if (k.st < 2 && fx > k.rx && fx < k.rx + k.rw && Math.abs(k.ry - (c.y + c.h)) < 3) return 0;
    for (const g of this.ghosts) if (g.vis > 0.35 && fx > g.rx && fx < g.rx + g.rw && Math.abs(g.ry - (c.y + c.h)) < 3) return 0;
    for (const l of this.lifts) if (fx > l.px && fx < l.px + l.rw && Math.abs(l.py - (c.y + c.h)) < 3) return 0;
    return 99;
  }
  spikesBelow(tx, ty) { for (let k = 0; k < 10; k++) { const t = this.tileAt(tx, ty + k); if (t === T_SPIKE) return true; if (this.isSolidTile(t)) return false; } return false; }

  // ───────── main step ─────────
  step(dt, inp) {
    this.t += dt; this.save.time += dt;
    this.hintT = Math.max(0, this.hintT - dt);
    this.shake = Math.max(0, this.shake - dt * 2); this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.won) { this.winT += dt; }
    // respawn sequence
    if (this.respawnT > 0) {
      this.respawnT -= dt;
      this.chars.forEach((c) => { c.dead += dt; c.vy = Math.min(c.vy + 500 * dt, 200); c.y += c.vy * dt * 0.3; });
      if (this.respawnT <= 0) { this.respawnAll(false); this.emit('respawn', {}); this.flash = 1; }
      return;
    }
    this._updateDyn(dt);
    const rectsSol = this.solidRects(this.sol), rectsUm = this.solidRects(this.umbra); this._rcs = { sol: rectsSol, umbra: rectsUm };
    // controls
    const a = this.a, p = this.p;
    if (inp.swapPressed && !this.won) { this.active = 1 - this.active; this.emit('swap', { to: this.chars[this.active].id }); }
    if (inp.followPressed) { this.follow = !this.follow; this.emit('follow', { on: this.follow }); }
    for (const c of this.chars) {
      const act = c === this.a;
      let cmd;
      if (this.won) cmd = { mx: 0, jump: false, jumpHeld: false };
      else if (act) cmd = { mx: inp.moveX, my: inp.moveY, jump: inp.jumpPressed, jumpHeld: inp.jumpHeld };
      else cmd = this.aiCmd(c, this.chars[this.chars.indexOf(c) ^ 1]);
      if (this.script && this.script[c.id]) cmd = Object.assign({ mx: 0, jump: false, jumpHeld: false }, this.script[c.id]);
      c.cmd = cmd;
    }
    for (const c of this.chars) { let gz = 1; for (const z of this.gravs) if (this.cx(c) > z.rx && this.cx(c) < z.rx + z.rw && this.cy(c) > z.ry && this.cy(c) < z.ry + z.rh) gz = z.dir || -1; if (gz !== c.g) { c.g = gz; c.ground = false; c.vy *= 0.3; this.emit('gravflip', { c: c.id, x: this.cx(c), y: this.cy(c) }); } }
    this.reeling = false;
    // interact / reel / ability for active
    if (!this.won) {
      let near = null;
      for (const l of this.levers) if (Math.abs(this.cx(a) - (l.x * TS + 8)) < 14 && Math.abs(this.cy(a) - (l.y * TS + 8)) < 14) near = l;
      if (inp.interactPressed && near && !near.on) { near.on = true; if (near.mode === 'timed') near.timer = near.time || 6; a.interT = 0.35; this.emit('lever', { x: near.x * TS, y: near.y * TS, ch: near.ch }); this._lanternSave(); }
      else if (inp.interactHeld && !near) this.reeling = true;
      if (inp.abilityPressed) this.useAbility(a);
    }
    for (const c of this.chars) {
      if (c.dead) continue;
      this._moveChar(c, dt, c === this.sol ? rectsSol : rectsUm);
    }
    // thread
    const rects2 = [rectsSol, rectsUm];
    this._thread(dt);
    { const A = this.sol, B = this.umbra; const dxs = this.cx(B) - this.cx(A);
      if (A.ground && B.ground && !this.reeling && Math.abs(dxs) < 6 && Math.abs(A.y - B.y) < 4 && !A.dead) { const push = (6 - Math.abs(dxs)) * 6 * dt * (dxs >= 0 ? 1 : -1); this.moveX(B, push, this.solidRects(B)); this.moveX(A, -push, this.solidRects(A)); } }
    // shade expiry safety
    if (this.umbra.shade <= 0 && this.inSolid(this.umbra, this.solidRects(this.umbra))) this.umbra.shade = 0.05;
    this._interactions(dt);
    this._channels();
    for (const c of this.chars) this._anim(c, dt);
    // audio tension
    this.tension = this._tension();
  }

  useAbility(c) {
    if (c.abilCD > 0 || c.dead) return;
    if (c.id === 'sol') {
      c.abilCD = 1.2; c.interT = 0.3;
      const r = 78, px = this.cx(c), py = this.cy(c);
      this.pulses.push({ x: px, y: py, r: 0, max: r, t: 0, kind: 'sol' });
      this.emit('pulse', { x: px, y: py });
      for (const g of this.ghosts) if (Math.hypot(g.rx + g.rw / 2 - px, g.ry - py) < r + g.rw / 2) { g.vis = g.perm ? 9999 : 9; if (g.perm) { this.save.blooms = this.save.blooms || []; const k = g.x + ':' + g.y; if (!this.save.blooms.includes(k)) this.save.blooms.push(k); } }
      for (const l of this.lanterns) if (!l.lit && Math.hypot(l.x * TS + 8 - px, l.y * TS + 8 - py) < r) { l.lit = true; this.emit('lantern', { x: l.x * TS + 8, y: l.y * TS + 8 }); this._lanternSave(); }
      this.illuVis = Math.max(this.illuVis, 0); this.illuPulse = { x: px, y: py, r, t: 4 };
    } else {
      if (c.shade > 0) return;
      c.abilCD = 3.2; c.shade = 2.1; c.interT = 0.3;
      this.pulses.push({ x: this.cx(c), y: this.cy(c), r: 0, max: 40, t: 0, kind: 'umbra' });
      this.emit('shade', {});
    }
  }
  _lanternSave() {
    this.save.lamps = this.lanterns.filter((l) => l.lit).map((l) => l.ch + ':' + l.id);
    this.save.levers = this.levers.filter((l) => l.on && l.mode !== 'timed').map((l) => l.ch + ':' + l.x);
  }
  _updateDyn(dt) {
    for (const g of this.ghosts) { g.vis = g.perm ? g.vis : Math.max(0, g.vis - dt); g.grow = g.perm ? clamp((g.grow || 0) + (g.vis > 0 ? dt * 1.6 : -9), 0, 1) : g.grow; }
    if (this.illuPulse) { this.illuPulse.t -= dt; if (this.illuPulse.t <= 0) this.illuPulse = null; }
    for (const p of this.pulses) { p.t += dt; p.r = p.max * Math.min(1, p.t / 0.45); }
    this.pulses = this.pulses.filter((p) => p.t < 0.9);
    for (const c of this.chars) { c.abilCD = Math.max(0, c.abilCD - dt); c.interT = Math.max(0, c.interT - dt); c.dmgT = Math.max(0, c.dmgT - dt); c.saveCD = Math.max(0, (c.saveCD || 0) - dt); }
    this.rescueT = Math.max(0, (this.rescueT || 0) - dt);
    this.umbra.shade = Math.max(0, this.umbra.shade - dt);
    // doors
    for (const d of this.doors) {
      const want = this.ch[d.ch] ? 1 : 0;
      let blocked = false;
      if (!want) for (const c of this.chars) if (this.overlapsRect(c, d.rx - 1, d.ry, d.rw + 2, d.rh)) blocked = true;
      const tgt = blocked ? 1 : want;
      const prev = d.open; d.open += clamp(tgt - d.open, -dt * 1.4, dt * 1.4);
      if ((prev < 0.99) !== (d.open < 0.99) || (prev <= 0.01) !== (d.open <= 0.01)) { if (Math.abs(prev - d.open) > 0) d._ev = true; }
      if (prev === 0 && d.open > 0) this.emit('door', { x: d.rx, y: d.ry });
      if (prev === 1 && d.open < 1) this.emit('door', { x: d.rx, y: d.ry });
    }
    // lifts: once powered they shuttle between both ends (wait at each), so nobody gets stranded
    for (const l of this.lifts) {
      const on = l.auto ? true : this.ch[l.ch];
      if (l.goUp === undefined) { l.goUp = true; l.wait = 0; }
      if (!on) l.goUp = false;
      if (!l.auto && on && !l._wasOn) { l.goUp = true; l.wait = 0; l._arr = 0; }
      l._wasOn = !!on;
      const atTop = Math.hypot(l.px - l.x2 * TS, l.py - l.y2 * TS) < 0.5, atBot = Math.hypot(l.px - l.ox, l.py - l.oy) < 0.5;
      if (on) {
        if ((l.goUp && atTop) || (!l.goUp && atBot)) { if (l.wait <= 0 && !l._arr) { l.wait = l.pause != null ? l.pause : 2.6; l._arr = 1; } l.wait -= dt; if (l.wait <= 0) { l.goUp = !l.goUp; l._arr = 0; } }
      }
      const tx = l.goUp ? l.x2 * TS : l.ox, ty = l.goUp ? l.y2 * TS : l.oy;
      const dx = tx - l.px, dy = ty - l.py, d = Math.hypot(dx, dy);
      const sp = l.speed * dt;
      let mx = 0, my = 0;
      if (d > 0.01) { const k = Math.min(1, sp / d); mx = dx * k; my = dy * k; }
      if (my > 0) for (const c of this.chars) if (c.gref !== l && this.overlapsRect(c, l.px, l.py + my, l.rw, l.rh + 2)) { mx = 0; my = 0; }
      if (Math.abs(mx) + Math.abs(my) > 0.001 && !l._mv) { l._mv = 1; this.emit('lift', {}); }
      if (Math.abs(mx) + Math.abs(my) < 0.001) l._mv = 0;
      const riders = this.chars.filter((c) => c.gref === l && c.ground);
      l.px += mx; l.py += my; l.dx = mx; l.dy = my;
      for (const c of riders) { c.y = l.py - c.h; c.x += mx; }
    }
    // crumbles
    for (const k of this.crumbles) {
      if (k.st === 0) {
        const onIt = this.chars.some((c) => !c.dead && c.ground && c.gref === k);
        if (onIt) { k.st = 1; k.tm = 0.62; this.emit('crumble', { x: k.rx, y: k.ry }); }
      } else if (k.st === 1) { k.tm -= dt; if (k.tm <= 0) { k.st = 2; k.tm = 2.4; } }
      else if (k.st === 2) { k.tm -= dt; if (k.tm <= 0 && !this.chars.some((c) => this.overlapsRect(c, k.rx, k.ry - 14, k.rw, 20))) { k.st = 0; } }
    }
  }
  _moveChar(c, dt, rects) {
    const cmd = c.cmd || { mx: 0 };
    if (c.asleep > 0) { c.asleep -= dt; c.vx = 0; c.cmd = null; }
    const awake = c.asleep <= 0;
    const mx = awake ? cmd.mx : 0;
    const onG = c.ground; const gd = c.g || 1;
    // horizontal
    let wfx = 0; for (const w of this.winds) if (c.x + c.w > w.x * TS && c.x < (w.x + w.w) * TS && c.y + c.h > w.y * TS && c.y < (w.y + w.h) * TS) wfx += (w.fx || 0);
    const tv = mx * PH.RUN * (c.shade > 0 ? 1.1 : 1) + (onG ? wfx * 0.25 : 0);
    const ice = onG && c.onIce;
    const acc = Math.abs(mx) > 0.05 ? (onG ? PH.ACC_G * (ice ? 0.2 : 1) : PH.ACC_A) : (onG ? PH.DEC_G * (ice ? 0.07 : 1) : PH.DEC_A);
    if (c.vx < tv) c.vx = Math.min(tv, c.vx + acc * dt); else if (c.vx > tv) c.vx = Math.max(tv, c.vx - acc * dt);
    if (Math.abs(mx) > 0.1) c.face = sgn(mx);
    // jump
    c.coyote = onG ? PH.COYOTE : Math.max(0, c.coyote - dt);
    c.buf = awake && cmd.jump ? PH.BUF : Math.max(0, c.buf - dt);
    if (c.buf > 0 && c.coyote > 0) {
      c.vy = -c.jumpV * gd; c.buf = 0; c.coyote = 0; c.ground = false; c.gref = null;
      this.emit('jump', { c: c.id, x: c.x, y: c.y });
    }
    // gravity
    const g = c.vy * gd > 0 ? PH.GRAV_FALL : PH.GRAV;
    c.vy += g * dt * gd;
    c.springT = Math.max(0, (c.springT || 0) - dt);
    if (c.vy * gd < -90 && !(awake && cmd.jumpHeld) && !(c.springT > 0)) c.vy += PH.CUT * dt * gd;
    if (c.vy * gd > PH.MAXFALL) c.vy = PH.MAXFALL * gd;
    // wind zones push (less on the ground)
    for (const w of this.winds) if (c.x + c.w > w.x * TS && c.x < (w.x + w.w) * TS && c.y + c.h > w.y * TS && c.y < (w.y + w.h) * TS) { if (!c.ground) c.vx += (w.fx || 0) * dt; c.vy += (w.fy || 0) * dt; }
    // move (sub-steps to avoid tunnelling)
    c.wasGround = onG; const preVy = c.vy * gd;
    c.ground = false; c.gref = null;
    const n = Math.ceil(Math.max(Math.abs(c.vx), Math.abs(c.vy)) * dt / 4) || 1;
    for (let i = 0; i < n; i++) {
      this.moveX(c, c.vx * dt / n, rects);
      this.moveY(c, c.vy * dt / n, rects);
    }
    if (!c.ground) { const gc = this.groundCheck(c, rects); if (gc.ok && c.vy * gd >= 0) { c.ground = true; c.gref = gc.ref; } }
    else c.vy = 0;
    c.onIce = c.ground && this.tileAt(Math.floor((c.x + c.w / 2) / TS), Math.floor((gd > 0 ? c.y + c.h + 1 : c.y - 1) / TS)) === T_ICE;
    if (c.ground && !c.wasGround) { c.impact = clamp(preVy / 300, 0, 1.2); c.landT = 0.14; if (preVy > 60) this.emit('land', { c: c.id, v: c.impact, x: c.x, y: c.y }); }
    c.landT = Math.max(0, c.landT - dt);
    // footsteps
    if (c.ground && Math.abs(c.vx) > 25) { c.stepT -= dt * Math.abs(c.vx) / 55; if (c.stepT <= 0) { c.stepT = 1; this.emit('step', { c: c.id, x: c.x }); } } else c.stepT = 0.5;
  }

  // ───────── the thread ─────────
  _thread(dt) {
    const a = this.a, p = this.p;
    const anchor = this.reeling ? a : (this.rescueT > 0 ? this.rescuer : null);
    if (anchor) {
      const d = Math.hypot(this.cx(a) - this.cx(p), this.cy(a) - this.cy(p));
      this.L = Math.max(PH.L_MIN, Math.min(this.L, d + 2) - PH.REEL * (this.reeling ? 1 : 1.8) * dt);
    } else this.L = Math.min(PH.L_DEF, this.L + PH.L_REGROW * dt);
    for (let it = 0; it < 3; it++) {
      const A = this.sol, B = this.umbra;
      const ax = this.cx(A), ay = A.y + 3, bx = this.cx(B), by = B.y + 3;
      let dx = bx - ax, dy = by - ay; const d = Math.hypot(dx, dy);
      if (d <= this.L || d < 0.001) continue;
      const nx = dx / d, ny = dy / d; const ex = d - this.L;
      // inverse mass: grounded characters resist; the one reeling is the anchor
      const iw = (c) => {
        let w = c.ground ? 0.55 : 1;
        if (anchor) w = c === anchor ? (c.ground ? 0.12 : 0.45) : 1.2;
        return w;
      };
      const wA = iw(A), wB = iw(B), ws = wA + wB;
      const corr = Math.min(ex, 5);
      this._pull(A, nx * corr * wA / ws, ny * corr * wA / ws);
      this._pull(B, -nx * corr * wB / ws, -ny * corr * wB / ws);
      // velocity: remove separating component
      const vr = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
      if (vr > 0) {
        const j = vr / ws;
        A.vx += nx * j * wA; A.vy += ny * j * wA; B.vx -= nx * j * wB; B.vy -= ny * j * wB;
      }
    }
  }
  _pull(c, dx, dy) {
    if (c.dead) return;
    const rects = (this._rcs && this._rcs[c.id]) || this.solidRects(c);
    const wasG = c.ground;
    const ox = c.x, oy = c.y;
    c.ground = c.ground; // preserve
    const hitX = dx ? this._shift(c, dx, 0, rects) : false;
    // if pulled sideways into a wall while the partner is above → climb along the wall
    if (hitX && dy < 0.2) dy -= Math.abs(dx) * 0.9;
    else if (hitX && dy < 0) dy -= Math.abs(dx) * 0.9;
    if (dy) this._shift(c, 0, dy, rects, true);
    if (dy < 0 && (c.y !== oy)) { c.pulling = 0.15; }
  }
  _shift(c, dx, dy, rects, y) {
    const keepGround = c.ground, keepRef = c.gref, vy = c.vy;
    let hit;
    if (dx) hit = this.moveX(c, dx, rects); else hit = this.moveY(c, dy, rects);
    if (!y) { c.ground = keepGround; c.gref = keepRef; }
    else if (dy < 0) { if (!hit) { c.ground = false; c.gref = null; } }
    else if (!hit) { c.ground = keepGround; c.gref = keepRef; c.vy = vy; }
    return hit;
  }
  _tension() {
    const d = Math.hypot(this.cx(this.sol) - this.cx(this.umbra), this.cy(this.sol) - this.cy(this.umbra));
    return clamp((d - this.L * 0.82) / (this.L * 0.18), 0, 1) * (this.reeling ? 1 : 0.75);
  }

  // ───────── interactions ─────────
  _interactions(dt) {
    this.hint = null;
    for (const c of this.chars) {
      if (c.dead) continue;
      const px = this.cx(c), py = this.cy(c);
      // hazards: spikes
      const x1 = Math.floor((c.x + 1) / TS), x2 = Math.floor((c.x + c.w - 1) / TS), y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h - 1) / TS);
      for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) {
        if (this.tileAt(tx, ty) === T_SPIKE && c.x + c.w - 1 > tx * TS + 2 && c.x + 1 < tx * TS + 14 && c.y + c.h > ty * TS + 8) { if (this._rescue(c)) { ty = y2 + 1; break; } this.kill(c); return; }
      }
      if (c.y > this.H * TS + 40) { this.kill(c); return; }
      for (const s of this.shards) if (!s.got && Math.hypot(s.x * TS + 8 - px, s.y * TS + 8 - py) < 12) { s.got = true; this.shardsGot.add(s.id); this.save.shards = [...this.shardsGot]; this.emit('shard', { x: s.x * TS + 8, y: s.y * TS + 8 }); }
      for (const s of this.relics) if (!s.got && Math.hypot(s.x * TS + 8 - px, s.y * TS + 8 - py) < 14) { s.got = true; this.relicsGot.add(s.id); this.save.relics = [...this.relicsGot]; this.emit('relic', { x: s.x * TS + 8, y: s.y * TS + 8, text: s.text, id: s.id }); }
      for (const k of this.cps) if (k.id > (this.cpPos.id || 0) && Math.hypot(k.x * TS + 8 - px, k.y * TS + 8 - py) < 20) {
        this.cpPos = { x: k.x * TS + 8, y: (k.y + 1) * TS, id: k.id }; this.save.cp = k.id; this.emit('checkpoint', { x: k.x * TS + 8, y: k.y * TS + 8, id: k.id });
      }
      if (c === this.a) {
        for (const s of this.signs) if (Math.abs(s.x * TS + 8 - px) < 26 && Math.abs(s.y * TS + 8 - py) < 24) { this.hint = s.text; }
        for (const m of this.murals) if (Math.abs(m.x * TS + 8 - px) < 28 && Math.abs(m.y * TS + 8 - py) < 24) { this.hint = m.text; if (!this.lore.has(m.text)) { this.lore.add(m.text); this.save.lore = [...this.lore]; this.emit('lore', { text: m.text }); } }
      }
    }
    // plates
    for (const pl of this.plates) {
      let on = false;
      for (const c of this.chars) if (!c.dead && c.ground && c.x + c.w > pl.x * TS + 1 && c.x < pl.x * TS + 15 && Math.abs(c.y + c.h - (pl.y + 1) * TS) < 3) on = true;
      if (on !== pl.pressed) { pl.pressed = on; this.emit('plate', { on, x: pl.x * TS, y: pl.y * TS }); }
      pl.depth += ((on ? 1 : 0) - pl.depth) * Math.min(1, dt * 14);
    }
    for (const l of this.levers) { if (l.mode === 'timed' && l.on) { l.timer -= dt; if (l.timer <= 0) { l.on = false; this.emit('lever', { x: l.x * TS, y: l.y * TS, ch: l.ch, off: true }); } } l.anim += ((l.on ? 1 : 0) - l.anim) * Math.min(1, dt * 10); }
    this._hazards(dt);
    for (const l of this.lanterns) l.glow += ((l.lit ? 1 : 0) - l.glow) * Math.min(1, dt * 4);
    // exit
    if (this.exit && !this.won) {
      const ex = this.exit.x * TS + 8, ey = this.exit.y * TS + 8;
      if (this.chars.every((c) => Math.hypot(this.cx(c) - ex, this.cy(c) - ey) < 52)) { this.won = true; this.winT = 0; this.sol.celeb = this.umbra.celeb = 1; this.emit('win', {}); }
    }
  }
  _channels() {
    const ch = {};
    for (const l of this.levers) if (l.on) ch[l.ch] = true;
    const pg = {}; for (const p of this.plates) (pg[p.ch] = pg[p.ch] || []).push(p);
    for (const k in pg) { const all = pg[k].some((p) => p.all); if (all ? pg[k].every((p) => p.pressed) : pg[k].some((p) => p.pressed)) ch[k] = true; }
    for (const s of this.sensors) if (s.on) ch[s.ch] = true;
    const groups = {};
    for (const l of this.lanterns) { (groups[l.ch] = groups[l.ch] || []).push(l); }
    for (const k in groups) if (groups[k].every((l) => l.lit)) ch[k] = true;
    this.ch = ch;
  }
  // springs, saws, presses, thread sensors
  _hazards(dt) {
    const t = this.t;
    for (const s of this.springs) { s.comp = Math.max(0, s.comp - dt * 5); s.cool = Math.max(0, s.cool - dt);
      if (s.cool > 0) continue;
      for (const c of this.chars) { if (c.dead) continue; const g = c.g || 1;
        if (c.x + c.w > s.x * TS + 1 && c.x < (s.x + s.w) * TS - 1 && c.y + c.h > s.y * TS + 6 && c.y + c.h < s.y * TS + 19 && c.vy * g >= -20) { c.vy = -s.power * g * (c.cmd && c.cmd.jumpHeld ? 1.08 : 1); c.ground = false; c.gref = null; c.springT = 0.9; s.comp = 1; s.cool = 0.25; this.emit('spring', { x: s.x * TS + 8, y: s.y * TS + 8 }); } } }
    for (const s of this.saws) { // ping-pong between (x,y) and (x2,y2)
      const x2 = (s.x2 !== undefined ? s.x2 : s.x), y2 = (s.y2 !== undefined ? s.y2 : s.y); const dist = Math.hypot((x2 - s.x) * TS, (y2 - s.y) * TS) || 1; const u = ((t * s.speed / dist + s.phase) % 2 + 2) % 2; const k = u < 1 ? u : 2 - u; const e = k * k * (3 - 2 * k);
      s.px = (s.x + (x2 - s.x) * e) * TS + 8; s.py = (s.y + (y2 - s.y) * e) * TS + 8;
      for (const c of this.chars) if (!c.dead && Math.hypot(this.cx(c) - s.px, this.cy(c) - s.py) < s.r + 3.5) { this.kill(c); return; } }
    for (const p of this.presses) { const ph = (((t / p.period) + p.phase) % 1 + 1) % 1; let e = 0; p.warn = 0;
      if (ph < 0.5) e = 0; else if (ph < 0.58) { e = (ph - 0.5) / 0.08; } else if (ph < 0.78) e = 1; else e = 1 - (ph - 0.78) / 0.22;
      if (ph > 0.38 && ph < 0.5) p.warn = (ph - 0.38) / 0.12; const prev = p.ext; p.ext = e; p.dy = e * p.drop;
      if (prev < 0.3 && e >= 0.3) this.emit('press', { x: p.rx + p.rw / 2, y: p.ry0 + p.rh });
      if (e > 0.25) for (const c of this.chars) if (!c.dead && this.overlapsRect(c, p.rx + 1, p.ry0 + p.dy, p.rw - 2, p.rh)) { this.kill(c); return; } }
    // thread sensors: lit while the thread passes through them
    const A = this.sol, B = this.umbra, ax = this.cx(A), ay = A.y + 4, bx = this.cx(B), by = B.y + 4;
    for (const s of this.sensors) { const hit = this._segRect(ax, ay, bx, by, s.rx, s.ry, s.rx + s.rw, s.ry + s.rh); const was = s.on; s.on = s.latch ? (s.on || hit) : hit; s.glow += ((s.on ? 1 : 0) - s.glow) * Math.min(1, dt * 6); if (s.on && !was) this.emit('sensor', { x: s.rx + s.rw / 2, y: s.ry + s.rh / 2 }); }
  }
  _segRect(x0, y0, x1, y1, rx0, ry0, rx1, ry1) { // Liang–Barsky
    let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0; const p = [-dx, dx, -dy, dy], q = [x0 - rx0, rx1 - x0, y0 - ry0, ry1 - y0];
    for (let i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return false; } else { const r = q[i] / p[i]; if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } } }
    return true;
  }
  _onSpikes(c) {
    const x1 = Math.floor((c.x + 1) / TS), x2 = Math.floor((c.x + c.w - 1) / TS), y1 = Math.floor(c.y / TS), y2 = Math.floor((c.y + c.h + 2) / TS);
    for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) if (this.tileAt(tx, ty) === T_SPIKE) return true;
    return false;
  }
  // the partner standing on safe ground yanks the other out of the thorns once (then a short cooldown)
  _rescue(c) {
    const o = this.chars[this.chars.indexOf(c) ^ 1];
    if (o.dead || !o.ground || (c.saveCD || 0) > 0 || this._onSpikes(o) || this.respawnT > 0) return false;
    c.saveCD = 1.6; c.vy = -300; c.vx *= 0.3; c.dmgT = 0.5; c.ground = false; c.gref = null;
    const d = Math.hypot(this.cx(c) - this.cx(o), this.cy(c) - this.cy(o));
    this.L = Math.max(PH.L_MIN, Math.min(this.L, d - 10)); this.rescueT = 0.55; this.rescuer = o;
    this.shake = Math.max(this.shake, 0.35);
    this.emit('rescue', { c: c.id, by: o.id, x: this.cx(c), y: this.cy(c) });
    return true;
  }
  kill(c) {
    if (this.respawnT > 0 || this.won) return;
    this.deaths++; this.save.deaths = this.deaths; this.respawnT = 1.15; this.shake = 0.6;
    this.chars.forEach((k) => { k.dead = 0.001; k.vx = 0; k.vy = -120; });
    this.emit('death', { c: c.id, x: this.cx(c), y: this.cy(c) });
  }
  _anim(c, dt) {
    c.animT += dt;
    let a = 'idle';
    if (c.dead) a = 'death';
    else if (c.asleep > 0) a = 'sleep';
    else if (c.celeb) a = 'celebrate';
    else if (c.dmgT > 0) a = 'damage';
    else if (c.interT > 0) a = 'interact';
    else if (!c.ground) {
      const d = Math.hypot(this.cx(this.sol) - this.cx(this.umbra), this.cy(this.sol) - this.cy(this.umbra));
      const taut = d > this.L - 4;
      const o = this.chars[this.chars.indexOf(c) ^ 1];
      if (taut && this.cy(o) < this.cy(c) - 8 && (this.reeling || c.pulling > 0)) a = 'climb';
      else if (taut && c.vy > -50) a = 'swing';
      else a = c.vy < 0 ? 'jump' : 'fall';
    } else if (c.landT > 0.05) a = 'land';
    else if (Math.abs(c.vx) > 70) a = 'run';
    else if (Math.abs(c.vx) > 8) a = 'walk';
    if (a !== c.anim) { c.anim = a; c.animT = 0; }
    c.pulling = Math.max(0, c.pulling - dt);
  }
}
