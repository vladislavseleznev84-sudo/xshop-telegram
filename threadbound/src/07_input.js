/* THREADBOUND - 07_input.js : touch / keyboard input + on-screen controls */
const TBInput = {
  // ---- per-frame state read by the game ----
  moveX: 0, moveY: 0,
  jumpHeld: false, interactHeld: false, abilityHeld: false,
  jumpPressed: false, interactPressed: false, abilityPressed: false,
  swapPressed: false, followPressed: false, pausePressed: false, anyTapPressed: false,
  touchMode: false, forceShow: false,
  editMode: false, uiMode: false,
  followOn: true,
  tint: {},
  hitUI: [],
  pointer: { x: 0, y: 0, down: false },
  onDrag: null, onRelease: null,
  activeTouches: 0,
  settings: {
    scale: 1, opacity: 0.75, leftHanded: false,
    offsets: { jump: [0, 0], interact: [0, 0], ability: [0, 0], swap: [0, 0], follow: [0, 0], stick: [0, 0] }
  },

  // ---- layout (CSS px). index 0..4 = jump,interact,ability,swap,follow ; 5 = stick home ----
  W: 844, H: 390, dpr: 1,
  bx: [0, 0, 0, 0, 0, 0], by: [0, 0, 0, 0, 0, 0], br: [40, 33, 33, 24, 20, 66],
  _dx: [0, 0, 0, 0, 0, 0], _dy: [0, 0, 0, 0, 0, 0],
  pauseX: 0, pauseY: 0, pauseR: 24,
  _sig: -1,

  // ---- internals ----
  _el: null, _inited: false,
  _slots: null, _btnCount: [0, 0, 0, 0, 0],
  _stick: { on: false, ox: 0, oy: 0, kx: 0, ky: 0, vx: 0, vy: 0 },
  _keys: {}, _lastTouch: 0, _lastEdit: false,
  _names: ['jump', 'interact', 'ability', 'swap', 'follow', 'stick'],
  _defTint: ['#bfe3ff', '#ffe1a8', '#ffd76a', '#c8f0d0', '#d9c8ff'],

  init(el) {
    const T = this;
    if (T._inited) return;
    T._inited = true;
    T._el = el;
    T._slots = [];
    for (let i = 0; i < 16; i++) T._slots.push({ id: null, kind: 0, item: -1, gx: 0, gy: 0, x: 0, y: 0 });
    T.load();
    const opt = { passive: false };
    const tev = (fn) => (e) => {
      if (e.preventDefault) e.preventDefault();
      T._lastTouch = Date.now();
      const rect = el.getBoundingClientRect();
      const list = e.changedTouches || [];
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        fn(t.identifier, t.clientX - rect.left, t.clientY - rect.top);
      }
    };
    el.addEventListener('touchstart', tev((id, x, y) => { T.touchMode = true; T._down(id, x, y); }), opt);
    el.addEventListener('touchmove', tev((id, x, y) => T._move(id, x, y)), opt);
    el.addEventListener('touchend', tev((id, x, y) => T._up(id, x, y, false)), opt);
    el.addEventListener('touchcancel', tev((id, x, y) => T._up(id, x, y, true)), opt);
    el.addEventListener('contextmenu', (e) => { if (e.preventDefault) e.preventDefault(); });
    // mouse (desktop testing); ignore emulated mouse after touches
    const mpos = (e) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    el.addEventListener('mousedown', (e) => {
      if (Date.now() - T._lastTouch < 800) return;
      if (e.preventDefault) e.preventDefault();
      const p = mpos(e); T._down('mouse', p[0], p[1]);
    });
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('mousemove', (e) => {
        if (Date.now() - T._lastTouch < 800) return;
        const p = mpos(e); T._move('mouse', p[0], p[1]);
      });
      window.addEventListener('mouseup', (e) => {
        if (Date.now() - T._lastTouch < 800) return;
        const p = mpos(e); T._up('mouse', p[0], p[1], false);
      });
      window.addEventListener('keydown', (e) => T._key(e, true));
      window.addEventListener('keyup', (e) => T._key(e, false));
      window.addEventListener('blur', () => T._resetAll());
      window.addEventListener('contextmenu', (e) => { if (e.preventDefault) e.preventDefault(); });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      const stop = (e) => { if (e.preventDefault) e.preventDefault(); };
      document.addEventListener('gesturestart', stop, opt);
      document.addEventListener('gesturechange', stop, opt);
      document.addEventListener('gestureend', stop, opt);
      document.addEventListener('contextmenu', stop);
      document.addEventListener('visibilitychange', () => { if (document.hidden) T._resetAll(); });
    }
    T._layout();
  },

  resize(w, h, dpr) {
    this.W = w; this.H = h; this.dpr = dpr || 1;
    this._sig = -1;
    this._layout();
  },

  // ---------- settings ----------
  _defaults() {
    return {
      scale: 1, opacity: 0.75, leftHanded: false,
      offsets: { jump: [0, 0], interact: [0, 0], ability: [0, 0], swap: [0, 0], follow: [0, 0], stick: [0, 0] }
    };
  },
  load() {
    try {
      const raw = localStorage.getItem('threadbound_controls_v1');
      if (!raw) return;
      const o = JSON.parse(raw);
      const s = this.settings;
      if (typeof o.scale === 'number' && isFinite(o.scale)) s.scale = Math.max(0.6, Math.min(1.6, o.scale));
      if (typeof o.opacity === 'number' && isFinite(o.opacity)) s.opacity = Math.max(0.2, Math.min(1, o.opacity));
      if (typeof o.leftHanded === 'boolean') s.leftHanded = o.leftHanded;
      if (o.offsets && typeof o.offsets === 'object') {
        for (let i = 0; i < 6; i++) {
          const n = this._names[i], a = o.offsets[n];
          if (Array.isArray(a) && isFinite(a[0]) && isFinite(a[1])) { s.offsets[n][0] = +a[0]; s.offsets[n][1] = +a[1]; }
        }
      }
    } catch (e) { /* ignore */ }
    this._sig = -1;
  },
  save() {
    try { localStorage.setItem('threadbound_controls_v1', JSON.stringify(this.settings)); } catch (e) { /* ignore */ }
  },
  reset() {
    const d = this._defaults(), s = this.settings;
    s.scale = d.scale; s.opacity = d.opacity; s.leftHanded = d.leftHanded;
    for (let i = 0; i < 6; i++) {
      const n = this._names[i];
      s.offsets[n][0] = 0; s.offsets[n][1] = 0;
    }
    this._sig = -1;
    this._layout();
    this.save();
  },

  // ---------- layout ----------
  _signature() {
    const s = this.settings, o = s.offsets;
    let v = s.scale * 977 + (s.leftHanded ? 13 : 0) + this.W * 3 + this.H * 5;
    for (let i = 0; i < 6; i++) { const a = o[this._names[i]]; v += a[0] * (i + 1.3) + a[1] * (i + 2.7); }
    return v;
  },
  _layout() {
    const s = this.settings, w = this.W, h = this.H;
    const sc = Math.max(0.6, Math.min(1.6, s.scale || 1));
    const u = Math.min(h, w * 0.5) * 0.085 * sc;
    const br = this.br;
    br[0] = u * 1.25; br[1] = u; br[2] = u; br[3] = u * 0.72; br[4] = u * 0.62; br[5] = u * 2;
    const ex = Math.max(0.12 * h, 24), ey = 0.12 * h;
    const dx = this._dx, dy = this._dy;
    // right-handed frame
    const jx = w - ex - br[0], jy = h - ey - br[0];
    dx[0] = jx; dy[0] = jy;
    dx[1] = jx - (br[0] + br[1] + 8 * sc); dy[1] = jy + br[0] - br[1];
    const q = (br[0] + br[2]) * 0.75;
    dx[2] = jx - q; dy[2] = jy - q;
    dx[3] = jx; dy[3] = jy - br[0] - br[3] - 12 * sc;
    dx[4] = jx; dy[4] = dy[3] - br[3] - br[4] - 10 * sc;
    dx[5] = ex + br[5]; dy[5] = h - ey - br[5];
    if (s.leftHanded) {
      for (let i = 0; i < 5; i++) dx[i] = w - dx[i];
      dx[5] = w - dx[5];
    }
    for (let i = 0; i < 6; i++) {
      const a = s.offsets[this._names[i]];
      const r = br[i];
      let x = dx[i] + (a ? a[0] : 0), y = dy[i] + (a ? a[1] : 0);
      x = Math.max(r, Math.min(w - r, x)); y = Math.max(r, Math.min(h - r, y));
      this.bx[i] = x; this.by[i] = y;
    }
    this.pauseR = 24;
    this.pauseX = w - 24 - this.pauseR;
    this.pauseY = 16 + this.pauseR;
    this._sig = this._signature();
  },
  _chk() { if (this._signature() !== this._sig) this._layout(); },

  // ---------- state helpers ----------
  _recalc() {
    const k = this._keys, c = this._btnCount, st = this._stick;
    this.jumpHeld = !!(k.Space || k.KeyW || k.ArrowUp) || c[0] > 0;
    this.interactHeld = !!(k.KeyE || k.KeyJ) || c[1] > 0;
    this.abilityHeld = !!(k.KeyQ || k.KeyK) || c[2] > 0;
    const kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const ky = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    this.moveX = (st.on && st.vx !== 0) ? st.vx : kx;
    this.moveY = (st.on && st.vy !== 0) ? st.vy : ky;
  },
  _resetAll() {
    const sl = this._slots;
    if (sl) for (let i = 0; i < sl.length; i++) { sl[i].id = null; sl[i].kind = 0; }
    for (let i = 0; i < 5; i++) this._btnCount[i] = 0;
    const st = this._stick; st.on = false; st.vx = 0; st.vy = 0;
    const k = this._keys; for (const n in k) k[n] = false;
    this.activeTouches = 0;
    this.pointer.down = false;
    this.jumpPressed = this.interactPressed = this.abilityPressed = false;
    this.swapPressed = this.followPressed = this.pausePressed = this.anyTapPressed = false;
    this._recalc();
  },
  endFrame() {
    this.jumpPressed = false; this.interactPressed = false; this.abilityPressed = false;
    this.swapPressed = false; this.followPressed = false; this.pausePressed = false;
    this.anyTapPressed = false;
    if (this.editMode !== this._lastEdit) {
      this._lastEdit = this.editMode;
      this._resetAll();
    }
  },
  _press(i) {
    if (i === 0) this.jumpPressed = true;
    else if (i === 1) this.interactPressed = true;
    else if (i === 2) this.abilityPressed = true;
    else if (i === 3) this.swapPressed = true;
    else if (i === 4) this.followPressed = true;
  },

  // ---------- keyboard ----------
  _key(e, down) {
    let c = e.code || '';
    if (!c) {
      const k = e.key;
      if (k === ' ') c = 'Space';
      else if (k && k.length === 1) c = 'Key' + k.toUpperCase();
      else c = k || '';
    }
    const known = c === 'Space' || c === 'Tab' || c === 'Escape' || c.indexOf('Arrow') === 0 || c.indexOf('Key') === 0;
    if (known && e.preventDefault) e.preventDefault();
    if (down && !e.repeat) {
      this.anyTapPressed = true;
      if (c === 'Space' || c === 'KeyW' || c === 'ArrowUp') this.jumpPressed = true;
      else if (c === 'KeyE' || c === 'KeyJ') this.interactPressed = true;
      else if (c === 'KeyQ' || c === 'KeyK') this.abilityPressed = true;
      else if (c === 'Tab' || c === 'KeyR') this.swapPressed = true;
      else if (c === 'KeyF') this.followPressed = true;
      else if (c === 'Escape' || c === 'KeyP') this.pausePressed = true;
      if (c === 'ArrowUp' || c === 'KeyW') { /* jump + move handled via held */ }
    }
    this._keys[c] = down;
    this._recalc();
  },

  // ---------- pointer core ----------
  _slot(id) {
    const s = this._slots;
    for (let i = 0; i < s.length; i++) if (s[i].kind !== 0 && s[i].id === id) return s[i];
    return null;
  },
  _alloc(id) {
    const s = this._slots;
    for (let i = 0; i < s.length; i++) if (s[i].kind === 0) { s[i].id = id; return s[i]; }
    return null;
  },
  _hitItem(x, y, slop) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < 6; i++) {
      const dx = x - this.bx[i], dy = y - this.by[i];
      const d = Math.sqrt(dx * dx + dy * dy);
      const r = this.br[i] * (i === 5 ? 1 : slop);
      if (d <= r && d < bd) { bd = d; best = i; }
    }
    return best;
  },
  _down(id, x, y) {
    this._chk();
    const p = this.pointer; p.x = x; p.y = y;
    this.anyTapPressed = true;
    if (this._slot(id)) return;
    const sl = this._alloc(id);
    if (!sl) return;
    sl.x = x; sl.y = y; sl.item = -1;
    this.activeTouches++;
    p.down = true;
    if (this.uiMode) {
      sl.kind = 3;
      if (this.onDrag) this.onDrag(x, y);
      return;
    }
    if (this.editMode) {
      const it = this._hitItem(x, y, 1.15);
      if (it >= 0) { sl.kind = 5; sl.item = it; sl.gx = this.bx[it] - x; sl.gy = this.by[it] - y; }
      else sl.kind = 6;
      return;
    }
    const pdx = x - this.pauseX, pdy = y - this.pauseY;
    if (pdx * pdx + pdy * pdy <= (this.pauseR + 4) * (this.pauseR + 4)) {
      sl.kind = 4; this.pausePressed = true; return;
    }
    const it = this._hitItem(x, y, 1.2);
    if (it >= 0 && it < 5) {
      sl.kind = 2; sl.item = it;
      this._btnCount[it]++;
      this._press(it);
      this._recalc();
      return;
    }
    const zoneW = this.W * 0.45;
    const inZone = this.settings.leftHanded ? x > this.W - zoneW : x < zoneW;
    const st = this._stick;
    if (inZone && !st.on) {
      sl.kind = 1;
      const R = this.br[5];
      st.on = true;
      st.ox = Math.max(R, Math.min(this.W - R, x));
      st.oy = Math.max(R, Math.min(this.H - R, y));
      st.kx = x; st.ky = y; st.vx = 0; st.vy = 0;
      this._stickUpdate(x, y);
      return;
    }
    sl.kind = 6;
  },
  _stickUpdate(x, y) {
    const st = this._stick, R = this.br[5];
    let dx = x - st.ox, dy = y - st.oy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > R) { // drag the origin along so the thumb never leaves the ring
      const k = (d - R) / d;
      st.ox += dx * k; st.oy += dy * k;
      dx = x - st.ox; dy = y - st.oy;
    }
    const d2 = Math.sqrt(dx * dx + dy * dy);
    let mag = d2 / R;
    if (mag > 1) mag = 1;
    st.kx = st.ox + dx; st.ky = st.oy + dy;
    if (mag < 0.12 || d2 === 0) { st.vx = 0; st.vy = 0; }
    else {
      const m = (mag - 0.12) / 0.88;
      st.vx = dx / d2 * m; st.vy = dy / d2 * m;
    }
    this._recalc();
  },
  _move(id, x, y) {
    const p = this.pointer;
    const sl = this._slot(id);
    if (!sl) { if (id === 'mouse') { p.x = x; p.y = y; } return; }
    p.x = x; p.y = y; sl.x = x; sl.y = y;
    if (sl.kind === 3) { if (this.onDrag) this.onDrag(x, y); }
    else if (sl.kind === 5) {
      const i = sl.item, r = this.br[i];
      let nx = x + sl.gx, ny = y + sl.gy;
      nx = Math.max(r, Math.min(this.W - r, nx)); ny = Math.max(r, Math.min(this.H - r, ny));
      const a = this.settings.offsets[this._names[i]];
      a[0] = Math.round(nx - this._dx[i]); a[1] = Math.round(ny - this._dy[i]);
      this._layout();
    } else if (sl.kind === 1) this._stickUpdate(x, y);
  },
  _up(id, x, y, cancel) {
    const sl = this._slot(id);
    const p = this.pointer;
    if (!sl) return;
    p.x = x; p.y = y;
    const kind = sl.kind;
    if (kind === 3) {
      if (!cancel) {
        const h = this.hitUI;
        for (let i = h.length - 1; i >= 0; i--) {
          const r = h[i];
          if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { if (r.onTap) r.onTap(); break; }
        }
      }
    } else if (kind === 2) {
      if (this._btnCount[sl.item] > 0) this._btnCount[sl.item]--;
    } else if (kind === 1) {
      const st = this._stick; st.on = false; st.vx = 0; st.vy = 0;
    } else if (kind === 5) {
      this.save();
    }
    sl.kind = 0; sl.id = null; sl.item = -1;
    if (this.activeTouches > 0) this.activeTouches--;
    p.down = this.activeTouches > 0;
    this._recalc();
    if (kind === 3 && this.onRelease) this.onRelease();
  },

  // ---------- drawing ----------
  draw(ctx, dims) {
    if (this.uiMode) return;
    const edit = this.editMode;
    if (!(this.touchMode || this.forceShow || edit)) return;
    this._chk();
    const op = Math.max(0.2, Math.min(1, this.settings.opacity));
    const st = this._stick, c = this._btnCount;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // stick
    const R = this.br[5];
    const active = st.on && !edit;
    const sx = active ? st.ox : this.bx[5], sy = active ? st.oy : this.by[5];
    ctx.globalAlpha = op * (active ? 0.9 : 0.45);
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.2832);
    ctx.fillStyle = active ? 'rgba(14,20,36,0.40)' : 'rgba(14,20,36,0.18)';
    ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    if (edit) ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (active) {
      ctx.beginPath(); ctx.arc(sx, sy, R * 0.45, 0, 6.2832);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
    }
    const kx = active ? st.kx : sx, ky = active ? st.ky : sy, kr = R * 0.42;
    ctx.globalAlpha = op * (active ? 1 : 0.5);
    ctx.shadowColor = '#bfe3ff'; ctx.shadowBlur = active ? 14 : 0;
    ctx.beginPath(); ctx.arc(kx, ky, kr, 0, 6.2832);
    ctx.fillStyle = active ? 'rgba(200,226,255,0.50)' : 'rgba(200,226,255,0.22)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke();

    // buttons
    for (let i = 0; i < 5; i++) {
      const pressed = !edit && c[i] > 0;
      let col = this.tint[this._names[i]] || this._defTint[i];
      const x = this.bx[i], y = this.by[i], r = this.br[i] * (pressed ? 1.1 : 1);
      ctx.globalAlpha = op * (pressed ? 1 : 0.85);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = pressed ? 'rgba(60,76,112,0.70)' : 'rgba(10,14,26,0.42)';
      if (pressed) { ctx.shadowColor = col; ctx.shadowBlur = 18; }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = pressed ? 2 : 1.4;
      ctx.strokeStyle = pressed ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)';
      if (edit) ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      // glass highlight
      ctx.beginPath(); ctx.arc(x, y, r * 0.86, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.stroke();
      ctx.globalAlpha = op * (pressed ? 1 : 0.95);
      this._icon(ctx, i, x, y, r * 0.5, col);
    }

    // pause
    ctx.globalAlpha = op * (edit ? 0.4 : 0.8);
    ctx.beginPath(); ctx.arc(this.pauseX, this.pauseY, this.pauseR * 0.85, 0, 6.2832);
    ctx.fillStyle = 'rgba(10,14,26,0.42)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const pk = this.pauseR * 0.3;
    ctx.fillRect(this.pauseX - pk * 0.75 - pk * 0.35, this.pauseY - pk, pk * 0.7, pk * 2);
    ctx.fillRect(this.pauseX + pk * 0.75 - pk * 0.35, this.pauseY - pk, pk * 0.7, pk * 2);

    ctx.restore();
  },
  _head(ctx, px, py, tx, ty, s) {
    ctx.beginPath();
    ctx.moveTo(px + tx * s, py + ty * s);
    ctx.lineTo(px - tx * s * 0.2 - ty * s * 0.8, py - ty * s * 0.2 + tx * s * 0.8);
    ctx.lineTo(px - tx * s * 0.2 + ty * s * 0.8, py - ty * s * 0.2 - tx * s * 0.8);
    ctx.closePath(); ctx.fill();
  },
  _icon(ctx, i, x, y, k, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1.5, k * 0.2);
    ctx.beginPath();
    if (i === 0) { // jump: up arrow
      ctx.moveTo(x, y + k * 0.9); ctx.lineTo(x, y - k * 0.7);
      ctx.moveTo(x - k * 0.75, y - k * 0.05); ctx.lineTo(x, y - k * 0.85); ctx.lineTo(x + k * 0.75, y - k * 0.05);
      ctx.stroke();
    } else if (i === 1) { // interact: thread loop with tail
      ctx.arc(x - k * 0.1, y - k * 0.2, k * 0.6, Math.PI * 0.55, Math.PI * 2.3);
      ctx.lineTo(x + k * 0.8, y + k * 0.95);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(x + k * 0.8, y + k * 0.95, k * 0.16, 0, 6.2832); ctx.fill();
    } else if (i === 2) { // ability: spark
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4 - Math.PI / 2, rr = (j & 1) ? k * 0.32 : k * 1.0;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    } else if (i === 3) { // swap: two cycling arrows
      const rr = k * 0.78;
      ctx.arc(x, y, rr, Math.PI * 1.1, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, rr, Math.PI * 0.1, Math.PI * 0.85); ctx.stroke();
      let a = Math.PI * 1.85;
      this._head(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, -Math.sin(a), Math.cos(a), k * 0.5);
      a = Math.PI * 0.85;
      this._head(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, -Math.sin(a), Math.cos(a), k * 0.5);
    } else if (i === 4) { // follow/stay: anchor-ish dot
      ctx.arc(x, y, k * 0.62, 0, 6.2832);
      ctx.moveTo(x - k * 1.0, y); ctx.lineTo(x - k * 0.62, y);
      ctx.moveTo(x + k * 0.62, y); ctx.lineTo(x + k * 1.0, y);
      ctx.moveTo(x, y + k * 0.62); ctx.lineTo(x, y + k * 1.0);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, k * 0.26, 0, 6.2832);
      if (this.followOn) ctx.fill(); else ctx.stroke();
    }
  }
};
