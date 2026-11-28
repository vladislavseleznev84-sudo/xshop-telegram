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
  aiCmd(c, o) {
    const cmd = { mx: 0, jump: false, jumpHeld: false, interact: false };
    if (!this.follow || c.dead || c.asleep > 0 || (c.g || 1) < 0) return cmd;
    const dx = this.cx(o) - this.cx(c), dy = this.cy(o) - this.cy(c);
    const dir = sgn(dx);
    const taut = Math.hypot(dx, dy) > this.L - 3;
    if (!c.ground) { // air control: drift toward partner
      if (Math.abs(dx) > 10) cmd.mx = dir * 0.8;
      cmd.jumpHeld = c.vy < 0; return cmd;
    }
    const want = Math.abs(dx) > 24 || (Math.abs(dx) > 12 && Math.abs(dy) > 14);
    if (!want) return cmd;
    cmd.mx = dir;
    const frontX = this.cx(c) + dir * 9;
    const footY = c.y + c.h - 2;
    const ftx = Math.floor(frontX / TS);
    const fty = Math.floor(footY / TS);
    // wall ahead?
    const wallAhead = this.isSolidTile(this.tileAt(ftx, fty)) || this.isSolidTile(this.tileAt(ftx, fty - 0)) ;
    if (wallAhead) {
      // measure wall height in tiles
      let h = 0; while (h < 5 && this.isSolidTile(this.tileAt(ftx, fty - h))) h++;
      const maxH = c.jumpV > 290 ? 3 : 2;
      if (h <= maxH && this.cy(o) < c.y + c.h) { cmd.jump = true; cmd.jumpHeld = true; }
      else cmd.mx = 0; // too tall: wait for the thread
      return cmd;
    }
    // gap ahead?
    const below = (tx) => { for (let k = 1; k <= 8; k++) { const t = this.tileAt(tx, fty + k); if (this.isSolidTile(t) || t === T_PLAT) return k; if (t === T_SPIKE) return 99; } return 99; };
    const gb = this.groundAheadDepth(c, dir);
    if (gb > 1) {
      // gap: how wide?
      let w = 0; let tx = ftx; let found = false;
      for (; w < 6; w++, tx += dir) { const d = below(tx); if (d <= 2) { found = true; break; } }
      const maxW = c.jumpV > 290 ? 3 : 2;
      if (found && w <= maxW && gb >= 1) { cmd.jump = true; cmd.jumpHeld = true; }
      else if (this.cy(o) > this.cy(c) + 20 && gb < 8 && !this.spikesBelow(ftx, fty)) { /* drop down toward partner */ }
      else cmd.mx = 0;
      return cmd;
    }
    // partner above: hop up on planks
    if (dy < -14 && Math.abs(dx) < 36 && c.landT <= 0 && (this.t * 1000 | 0) % 7 === 0) { cmd.jump = true; cmd.jumpHeld = true; }
    return cmd;
  }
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
