// THREADBOUND — particles and the visual thread (cosmetic verlet rope)
class Particles {
  constructor(max) { this.max = max || 220; this.p = []; }
  add(o) { if (this.p.length >= this.max) this.p.shift(); this.p.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 1, max: 1, col: '#fff', size: 1, g: 0, add: false, drag: 0, fade: true, flick: 0 }, o, { max: o.life })); }
  burst(x, y, n, col, speed, life, g, add) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.7); this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), col, size: Math.random() < 0.3 ? 2 : 1, g: g || 0, add: add !== false, drag: 1.5 }); }
  }
  update(dt, world) {
    for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i];
      q.life -= dt;
      if (q.life <= 0) { if (q.onDie) q.onDie(q); this.p.splice(i, 1); continue; }
      q.vy += q.g * dt; if (q.drag) { const k = Math.max(0, 1 - q.drag * dt); q.vx *= k; if (!q.g) q.vy *= k; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.hit && world) { const t = world.tileAt(Math.floor(q.x / TS), Math.floor(q.y / TS)); if (t === T_ROCK || t === T_BRICK || t === T_PLAT) { q.life = 0; if (q.onDie) q.onDie(q); this.p.splice(i, 1); } }
    }
  }
  draw(ctx, camX, camY, add) {
    for (const q of this.p) {
      if (!!q.add !== !!add) continue;
      let a = q.fade ? clamp(q.life / q.max, 0, 1) : 1;
      if (q.flick) a *= 0.6 + 0.4 * Math.sin(q.life * q.flick);
      ctx.globalAlpha = a; ctx.fillStyle = q.col;
      ctx.fillRect(Math.round(q.x - camX), Math.round(q.y - camY), q.size, q.size);
    }
    ctx.globalAlpha = 1;
  }
}

class Rope {
  constructor(n) { this.n = n || 14; this.pts = []; this.ready = false; }
  reset(ax, ay, bx, by) { this.pts = []; for (let i = 0; i < this.n; i++) { const t = i / (this.n - 1); this.pts.push({ x: lerp(ax, bx, t), y: lerp(ay, by, t), px: lerp(ax, bx, t), py: lerp(ay, by, t) }); } this.ready = true; }
  update(dt, ax, ay, bx, by, L, world) {
    if (!this.ready) this.reset(ax, ay, bx, by);
    const d = Math.hypot(bx - ax, by - ay);
    const len = clamp(d * 1.1 + 6, d, Math.max(L, d));
    const seg = len / (this.n - 1);
    const pts = this.pts, n = this.n;
    for (let i = 1; i < n - 1; i++) {
      const p = pts[i]; const vx = (p.x - p.px) * 0.96, vy = (p.y - p.py) * 0.96;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 420 * dt * dt;
    }
    pts[0].x = pts[0].px = ax; pts[0].y = pts[0].py = ay; pts[n - 1].x = pts[n - 1].px = bx; pts[n - 1].y = pts[n - 1].py = by;
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i], b = pts[i + 1]; let dx = b.x - a.x, dy = b.y - a.y; const dd = Math.hypot(dx, dy) || 0.001; const diff = (dd - seg) / dd;
        const wa = i === 0 ? 0 : 0.5, wb = i + 1 === n - 1 ? 0 : 0.5; const sum = (wa + wb) || 1;
        a.x += dx * diff * wa / sum; a.y += dy * diff * wa / sum; b.x -= dx * diff * wb / sum; b.y -= dy * diff * wb / sum;
      }
      if (world) for (let i = 1; i < n - 1; i++) { // keep out of solid ground
        const p = pts[i]; const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
        if (world.isSolidTile(world.tileAt(tx, ty)) && !world.isSolidTile(world.tileAt(tx, ty - 1))) { p.y = ty * TS - 0.5; p.py = p.y; }
      }
    }
  }
  draw(ctx, camX, camY, t, tension) {
    const pts = this.pts, n = pts.length; if (!n) return;
    if (!Rope.pal) { // 16 hues along the thread (gold → violet) × 4 shimmer levels, built once
      Rope.pal = []; Rope.glow = [];
      for (let k = 0; k < 16; k++) { const f = k / 15; const r = lerp(255, 150, f), g = lerp(214, 110, f), b = lerp(100, 255, f);
        Rope.glow.push([`rgba(${r | 0},${g | 0},${b | 0},0.3)`, `rgba(${r | 0},${g | 0},${b | 0},0.48)`]);
        const row = []; for (let q = 0; q < 4; q++) { const tw = 0.75 + q * 0.0833; row.push(`rgb(${Math.min(255, r * tw + 40) | 0},${Math.min(255, g * tw + 30) | 0},${Math.min(255, b * tw + 30) | 0})`); } Rope.pal.push(row); }
    }
    const gi = tension > 0.5 ? 1 : 0;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1]; const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
      const k = (i + 0.5) / (n - 1), ki = Math.min(15, (k * 15) | 0);
      ctx.fillStyle = Rope.glow[ki][gi];
      for (let s = 0; s < steps; s += 2) ctx.fillRect(Math.round(lerp(a.x, b.x, s / steps) - camX) - 1, Math.round(lerp(a.y, b.y, s / steps) - camY) - 1, 3, 3);
      const q = Math.max(0, Math.min(3, ((Math.sin(t * 6 - k * 14) + 1) * 2) | 0));
      ctx.fillStyle = Rope.pal[ki][q];
      for (let s = 0; s < steps; s++) ctx.fillRect(Math.round(lerp(a.x, b.x, s / steps) - camX), Math.round(lerp(a.y, b.y, s / steps) - camY), 1, 1);
    }
  }
}
