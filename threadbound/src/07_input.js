/* THREADBOUND - 07_input.js : touch / keyboard input + on-screen controls */
// Edge flags (jumpPressed ...) are accessors: a flag set by an event survives until the game has
// actually read it (or ~3 rendered frames passed), so presses are not lost on frames that run zero
// simulation steps (120 Hz displays) and are never seen twice.
const TBInput = {
  // ---- per-frame state read by the game ----
  moveX: 0, moveY: 0,
  jumpHeld: false, interactHeld: false, abilityHeld: false,
  _pf: 0, _pr: 0, _page: 0,
  get jumpPressed() { this._pr |= 1; return (this._pf & 1) !== 0; },
  set jumpPressed(v) { this._flag(1, v); },
  get interactPressed() { this._pr |= 2; return (this._pf & 2) !== 0; },
  set interactPressed(v) { this._flag(2, v); },
  get abilityPressed() { this._pr |= 4; return (this._pf & 4) !== 0; },
  set abilityPressed(v) { this._flag(4, v); },
  get swapPressed() { this._pr |= 8; return (this._pf & 8) !== 0; },
  set swapPressed(v) { this._flag(8, v); },
  get followPressed() { this._pr |= 16; return (this._pf & 16) !== 0; },
  set followPressed(v) { this._flag(16, v); },
  get pausePressed() { this._pr |= 32; return (this._pf & 32) !== 0; },
  set pausePressed(v) { this._flag(32, v); },
  get hintPressed() { this._pr |= 128; return (this._pf & 128) !== 0; },
  set hintPressed(v) { this._flag(128, v); },
  hintGlow: 0, hintX: 0, hintY: 0, hintR: 20,
  get anyTapPressed() { this._pr |= 64; return (this._pf & 64) !== 0; },
  set anyTapPressed(v) { this._flag(64, v); },
  _flag(b, v) { if (v) { this._pf |= b; this._page = 0; } else this._pf &= ~b; },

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

  // ---- tuning ----
  DEAD: 0.15, FULL: 0.6, CURVE: 1.4, SIDE: 28, MOUSE_GRACE: 1000,

  // ---- layout (CSS px). index 0..4 = jump,interact,ability,swap,follow ; 5 = stick home ----
  W: 844, H: 390, dpr: 1,
  bx: [0, 0, 0, 0, 0, 0], by: [0, 0, 0, 0, 0, 0], br: [40, 33, 33, 24, 20, 66],
  _dx: [0, 0, 0, 0, 0, 0], _dy: [0, 0, 0, 0, 0, 0],
  pauseX: 0, pauseY: 0, pauseR: 24,
  _zoneX: 380, _u: 32,
  _lw: -1, _lh: -1, _lsc: -1, _llh: null, _loff: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],

  // ---- internals ----
  _el: null, _inited: false,
  _slots: null, _btnCount: [0, 0, 0, 0, 0],
  _stick: { on: false, ox: 0, oy: 0, kx: 0, ky: 0, vx: 0, vy: 0 },
  _keys: {}, _lastTouch: -1e9, _lastEdit: false,
  _names: ['jump', 'interact', 'ability', 'swap', 'follow', 'stick'],
  _defTint: ['#bfe3ff', '#ffe1a8', '#ffd76a', '#c8f0d0', '#d9c8ff'],
  _dash: [6, 5], _noDash: [],
  _ang: [Math.PI, Math.PI * 2 / 3, Math.PI * 62 / 180], // interact, ability, swap around jump (y-up)

  init(el) {
    const T = this;
    if (T._inited) return;
    T._inited = true;
    T._el = el;
    T._slots = [];
    for (let i = 0; i < 16; i++) T._slots.push({ id: null, kind: 0, item: -1, gx: 0, gy: 0, x: 0, y: 0, x0: 0, y0: 0 });
    T.load();
    const opt = { passive: false };
    const tev = (fn, sync) => (e) => {
      if (e.preventDefault) e.preventDefault();
      T._lastTouch = Date.now();
      const rect = el.getBoundingClientRect();
      if (sync) T._sync(e.touches);
      const list = e.changedTouches || [];
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        fn(t.identifier, t.clientX - rect.left, t.clientY - rect.top);
      }
    };
    el.addEventListener('touchstart', tev((id, x, y) => { T.touchMode = true; T._down(id, x, y); }, true), opt);
    el.addEventListener('touchmove', tev((id, x, y) => T._move(id, x, y), false), opt);
    el.addEventListener('touchend', tev((id, x, y) => T._up(id, x, y, false), false), opt);
    // iOS cancels touches for system gestures / alerts / rotation: drop every touch binding
    el.addEventListener('touchcancel', (e) => { if (e.preventDefault) e.preventDefault(); T._lastTouch = Date.now(); T._releaseTouches(); }, opt);
    el.addEventListener('contextmenu', (e) => { if (e.preventDefault) e.preventDefault(); });
    // mouse (desktop testing); ignore emulated mouse events shortly after touches
    const mpos = (e) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const mouseOk = () => Date.now() - T._lastTouch >= T.MOUSE_GRACE;
    el.addEventListener('mousedown', (e) => {
      if (!mouseOk() || (e.button !== undefined && e.button !== 0)) return;
      if (e.preventDefault) e.preventDefault();
      const p = mpos(e); T._down('mouse', p[0], p[1]);
    });
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('mousemove', (e) => {
        if (!mouseOk()) return;
        const p = mpos(e); T._move('mouse', p[0], p[1]);
      });
      window.addEventListener('mouseup', (e) => {
        if (!mouseOk()) return;
        const p = mpos(e); T._up('mouse', p[0], p[1], false);
      });
      window.addEventListener('keydown', (e) => T._key(e, true));
      window.addEventListener('keyup', (e) => T._key(e, false));
      window.addEventListener('blur', () => T._resetAll());
      window.addEventListener('pagehide', () => T._resetAll());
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
    const changed = w !== this.W || h !== this.H;
    this.W = w; this.H = h; this.dpr = dpr || 1;
    if (changed) this._releaseTouches(); // positions of held touches are meaningless after a rotation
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
      if (!o || typeof o !== 'object') return;
      const s = this.settings;
      if (typeof o.scale === 'number' && isFinite(o.scale)) s.scale = Math.max(0.6, Math.min(1.6, o.scale));
      if (typeof o.opacity === 'number' && isFinite(o.opacity)) s.opacity = Math.max(0.2, Math.min(1, o.opacity));
      if (typeof o.leftHanded === 'boolean') s.leftHanded = o.leftHanded;
      if (o.offsets && typeof o.offsets === 'object') {
        for (let i = 0; i < 6; i++) {
          const n = this._names[i], a = o.offsets[n];
          if (Array.isArray(a) && isFinite(a[0]) && isFinite(a[1])) {
            s.offsets[n][0] = Math.max(-3000, Math.min(3000, +a[0]));
            s.offsets[n][1] = Math.max(-3000, Math.min(3000, +a[1]));
          }
        }
      }
    } catch (e) { /* ignore */ }
    this._lw = -1;
  },
  save() {
    try { localStorage.setItem('threadbound_controls_v1', JSON.stringify(this.settings)); } catch (e) { /* ignore */ }
  },
  reset() {
    const d = this._defaults(), s = this.settings;
    s.scale = d.scale; s.opacity = d.opacity; s.leftHanded = d.leftHanded;
    for (let i = 0; i < 6; i++) {
      const n = this._names[i];
      if (!s.offsets[n]) s.offsets[n] = [0, 0];
      s.offsets[n][0] = 0; s.offsets[n][1] = 0;
    }
    this._layout();
    this.save();
  },

  // ---------- layout ----------
  _dirty() {
    const s = this.settings, o = s.offsets, L = this._loff;
    if (this._lw !== this.W || this._lh !== this.H || this._lsc !== s.scale || this._llh !== !!s.leftHanded) return true;
    for (let i = 0; i < 6; i++) {
      const a = o[this._names[i]];
      if (!a || a[0] !== L[i * 2] || a[1] !== L[i * 2 + 1]) return true;
    }
    return false;
  },
  relayout() { this._layout(); },
  _margins() { // [side, top/bottom] safe margins for default placement
    return [this.W > this.H ? this.SIDE : 16, 0.12 * this.H];
  },
  _layout() {
    const s = this.settings, w = Math.max(1, this.W || 1), h = Math.max(1, this.H || 1);
    const sc = Math.max(0.6, Math.min(1.6, +s.scale || 1));
    const mg = this._margins(), mx = mg[0], my = mg[1];
    // unit size; capped so the whole right cluster fits between the 12% bands and the stick fits beside it
    let u = Math.min(h, w * 0.5) * 0.085 * sc;
    u = Math.max(8, Math.min(u, (h - 2 * my) / 5.9, (w - 2 * mx) / 10.5));
    this._u = u;
    const br = this.br, g = 0.3 * u, A = this._ang;
    br[0] = u * 1.25; br[1] = u; br[2] = u; br[3] = u * 0.72; br[4] = u * 0.66; br[5] = u * 2;
    const dx = this._dx, dy = this._dy;
    // right-handed frame. jump bottom-right, interact left of it, ability up-left, swap up-right, follow on top
    const d3 = br[0] + br[3] + g;
    const rightExt = Math.max(br[0], Math.cos(A[2]) * d3 + br[3]);
    const jx = w - mx - rightExt, jy = h - my - br[0];
    dx[0] = jx; dy[0] = jy;
    for (let k = 0; k < 3; k++) {
      const i = k + 1, d = br[0] + br[i] + g;
      dx[i] = jx + Math.cos(A[k]) * d; dy[i] = jy - Math.sin(A[k]) * d;
    }
    dx[4] = jx; dy[4] = jy - (d3 + br[3] + br[4] + g);
    dx[5] = mx + br[5]; dy[5] = h - my - br[5];
    const lh = !!s.leftHanded;
    if (lh) for (let i = 0; i < 6; i++) dx[i] = w - dx[i];
    const L = this._loff, vy = Math.max(4, 0.04 * h);
    for (let i = 0; i < 6; i++) {
      const a = s.offsets[this._names[i]];
      const ox = a ? +a[0] || 0 : 0, oy = a ? +a[1] || 0 : 0;
      L[i * 2] = a ? a[0] : 0; L[i * 2 + 1] = a ? a[1] : 0;
      const r = br[i];
      let x = dx[i] + (lh ? -ox : ox), y = dy[i] + oy;
      x = this._clamp(x, mx + r, w - mx - r); y = this._clamp(y, vy + r, h - vy - r);
      this.bx[i] = x; this.by[i] = y;
    }
    // joystick zone ends before the first button's hit area (never more than half the screen)
    let z = lh ? 0 : w;
    for (let i = 0; i < 5; i++) {
      const e = this._slop(i) + 6;
      z = lh ? Math.max(z, this.bx[i] + e) : Math.min(z, this.bx[i] - e);
    }
    this._zoneX = lh ? Math.max(z, w * 0.5) : Math.min(z, w * 0.5);
    this.pauseR = 24;
    this.pauseX = w - mx - this.pauseR;
    this.pauseY = 14 + this.pauseR;
    this.hintR = 20; this.hintX = this.pauseX; this.hintY = this.pauseY + this.pauseR + 10 + this.hintR;
    this._lw = this.W; this._lh = this.H; this._lsc = s.scale; this._llh = lh;
  },
  _clamp(v, a, b) { return b < a ? (a + b) * 0.5 : (v < a ? a : (v > b ? b : v)); },
  _slop(i) { return this.br[i] * 1.25 + 4; }, // generous hit radius; ties resolved by nearest edge
  _chk() { if (this._dirty()) this._layout(); },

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
    let n = 0; const sl = this._slots;
    if (sl) for (let i = 0; i < sl.length; i++) if (sl[i].kind !== 0) n++;
    this.activeTouches = n;
    this.pointer.down = n > 0;
  },
  _freeSlot(sl, cancel) {
    const kind = sl.kind;
    if (kind === 2) { if (this._btnCount[sl.item] > 0) this._btnCount[sl.item]--; }
    else if (kind === 1) { const st = this._stick; st.on = false; st.vx = 0; st.vy = 0; }
    else if (kind === 5) this.save();
    sl.kind = 0; sl.id = null; sl.item = -1;
    if (cancel && kind === 3 && this.onRelease) this.onRelease();
  },
  _releaseTouches() { // every pointer binding (touch + mouse); keyboard untouched
    const sl = this._slots;
    if (sl) for (let i = 0; i < sl.length; i++) if (sl[i].kind !== 0) this._freeSlot(sl[i], true);
    for (let i = 0; i < 5; i++) this._btnCount[i] = 0;
    const st = this._stick; st.on = false; st.vx = 0; st.vy = 0;
    this._recalc();
  },
  _sync(touches) { // drop bindings whose touch no longer exists (missed touchend / reused identifiers)
    if (!touches || typeof touches.length !== 'number') return;
    const sl = this._slots;
    for (let i = 0; i < sl.length; i++) {
      const s = sl[i];
      if (s.kind === 0 || s.id === 'mouse') continue;
      let live = false;
      for (let j = 0; j < touches.length; j++) if (touches[j] && touches[j].identifier === s.id) { live = true; break; }
      if (!live) this._freeSlot(s, true);
    }
    this._recalc();
  },
  _resetAll() {
    this._releaseTouches();
    const k = this._keys; for (const n in k) k[n] = false;
    this._pf = 0; this._pr = 0;
    this._recalc();
  },
  endFrame() {
    // clear flags the game has seen; unseen flags expire after a few frames
    this._pf &= ~this._pr; this._pr = 0;
    if (this._pf) { if (++this._page >= 3) { this._pf = 0; this._page = 0; } } else this._page = 0;
    if (this.editMode !== this._lastEdit) {
      this._lastEdit = this.editMode;
      this._resetAll();
    }
  },
  _press(i) { if (i >= 0 && i < 5) this._flag(1 << i, true); },

  // ---------- keyboard ----------
  _key(e, down) {
    let c = e.code || '';
    if (!c) {
      const k = e.key;
      if (k === ' ') c = 'Space';
      else if (k && k.length === 1) c = 'Key' + k.toUpperCase();
      else c = k || '';
    }
    if (c === 'MetaLeft' || c === 'MetaRight' || c === 'Meta') { // macOS swallows keyups while Cmd is held
      if (!down) { const k = this._keys; for (const n in k) k[n] = false; this._recalc(); }
      return;
    }
    if (down && (e.metaKey || e.ctrlKey || e.altKey)) return; // browser shortcuts stay untouched
    const game = c === 'Space' || c === 'Tab' || c === 'Escape' || c.indexOf('Arrow') === 0 ||
      c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'KeyE' || c === 'KeyJ' ||
      c === 'KeyQ' || c === 'KeyK' || c === 'KeyR' || c === 'KeyF' || c === 'KeyP';
    if (game && e.preventDefault) e.preventDefault();
    if (down && !e.repeat) {
      this.anyTapPressed = true;
      if (c === 'Space' || c === 'KeyW' || c === 'ArrowUp') this.jumpPressed = true;
      else if (c === 'KeyE' || c === 'KeyJ') this.interactPressed = true;
      else if (c === 'KeyQ' || c === 'KeyK') this.abilityPressed = true;
      else if (c === 'Tab' || c === 'KeyR') this.swapPressed = true;
      else if (c === 'KeyF') this.followPressed = true;
      else if (c === 'Escape' || c === 'KeyP') this.pausePressed = true;
      else if (c === 'KeyH') this.hintPressed = true;
    }
    if (c) this._keys[c] = down;
    this._recalc();
  },

  // ---------- pointer core ----------
  _slot(id) {
    const s = this._slots;
    if (!s) return null;
    for (let i = 0; i < s.length; i++) if (s[i].kind !== 0 && s[i].id === id) return s[i];
    return null;
  },
  _alloc(id) {
    const s = this._slots;
    for (let i = 0; i < s.length; i++) if (s[i].kind === 0) { s[i].id = id; return s[i]; }
    return null;
  },
  _hitItem(x, y, withStick) {
    let best = -1, bd = 1e9;
    const n = withStick ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const dx = x - this.bx[i], dy = y - this.by[i];
      const d = Math.sqrt(dx * dx + dy * dy);
      const r = i === 5 ? this.br[5] : this._slop(i);
      const e = d - this.br[i]; // distance to the visible edge -> non-overlapping hit regions
      if (d <= r && e < bd) { bd = e; best = i; }
    }
    return best;
  },
  _inEditBar(x, y) { return y < 84 && Math.abs(x - this.W * 0.5) <= 205; }, // game's Done/Reset panel
  _onHint(x, y, extra) {
    const dx = x - this.hintX, dy = y - this.hintY, r = this.hintR + extra;
    return dx * dx + dy * dy <= r * r;
  },
  _onPause(x, y, extra) {
    const dx = x - this.pauseX, dy = y - this.pauseY, r = this.pauseR + extra;
    return dx * dx + dy * dy <= r * r;
  },
  _down(id, x, y) {
    if (!this._slots) return;
    this._chk();
    const p = this.pointer; p.x = x; p.y = y;
    this.anyTapPressed = true;
    const old = this._slot(id);
    if (old) this._freeSlot(old, true); // identifier reused without a touchend
    const sl = this._alloc(id);
    if (!sl) { this._recalc(); return; }
    sl.x = sl.x0 = x; sl.y = sl.y0 = y; sl.item = -1; sl.kind = 6;
    if (this.uiMode) {
      sl.kind = 3;
      this._recalc();
      if (this.onDrag) this.onDrag(x, y);
      return;
    }
    if (this.editMode) {
      const it = this._inEditBar(x, y) ? -1 : this._hitItem(x, y, true);
      if (it >= 0) { sl.kind = 5; sl.item = it; sl.gx = this.bx[it] - x; sl.gy = this.by[it] - y; }
      this._recalc();
      return;
    }
    if (this._onPause(x, y, 6)) { sl.kind = 4; this._recalc(); return; } // fires on release
    if (this._onHint(x, y, 6)) { sl.kind = 7; this._recalc(); return; } // fires on release
    const it = this._hitItem(x, y, false);
    if (it >= 0) {
      sl.kind = 2; sl.item = it; // bound to this button until released; sliding never presses others
      this._btnCount[it]++;
      this._press(it);
      this._recalc();
      return;
    }
    const st = this._stick, lh = !!this.settings.leftHanded;
    const inZone = (lh ? x > this._zoneX : x < this._zoneX) && y >= this.H * 0.2;
    const hx = x - this.bx[5], hy = y - this.by[5], onHome = hx * hx + hy * hy <= this.br[5] * this.br[5];
    if ((inZone || onHome) && !st.on) {
      sl.kind = 1;
      const R = this.br[5], m = R * 0.5;
      st.on = true; // floating stick: re-centre under the thumb
      st.ox = this._clamp(x, m, this.W - m);
      st.oy = this._clamp(y, m, this.H - m);
      st.vx = 0; st.vy = 0;
      this._stickUpdate(x, y);
      return;
    }
    this._recalc(); // empty space: nothing (in particular not a jump)
  },
  _axis(a) { // dead zone + response curve on one axis (0..1 of radius)
    const s = a < 0 ? -1 : 1; a = a * s;
    if (a <= this.DEAD) return 0;
    let m = (a - this.DEAD) / (this.FULL - this.DEAD);
    if (m >= 1) return s;
    return s * Math.pow(m, this.CURVE);
  },
  _stickUpdate(x, y) {
    const st = this._stick, R = this.br[5];
    let dx = x - st.ox, dy = y - st.oy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > R * 1.15) { // drag the origin along so the thumb never leaves the ring
      const k = (d - R * 1.15) / d;
      st.ox += dx * k; st.oy += dy * k;
      dx = x - st.ox; dy = y - st.oy;
    }
    const d2 = Math.sqrt(dx * dx + dy * dy);
    const kk = d2 > R ? R / d2 : 1; // knob drawn inside the ring
    st.kx = st.ox + dx * kk; st.ky = st.oy + dy * kk;
    if (d2 < R * this.DEAD) { st.vx = 0; st.vy = 0; }
    else { // per-axis normalisation: pushing right at 30 deg still gives full horizontal speed
      st.vx = this._axis(Math.max(-1, Math.min(1, dx / R)));
      st.vy = this._axis(Math.max(-1, Math.min(1, dy / R)));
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
      const i = sl.item, r = this.br[i], h = this.H, vy = Math.max(4, 0.04 * h), mx = this._margins()[0];
      const nx = this._clamp(x + sl.gx, mx + r, this.W - mx - r), ny = this._clamp(y + sl.gy, vy + r, h - vy - r);
      const a = this.settings.offsets[this._names[i]];
      const ox = Math.round(nx - this._dx[i]);
      a[0] = this.settings.leftHanded ? -ox : ox; a[1] = Math.round(ny - this._dy[i]);
      this._layout();
    } else if (sl.kind === 1) this._stickUpdate(x, y);
  },
  _up(id, x, y, cancel) {
    const sl = this._slot(id);
    const p = this.pointer;
    if (!sl) return;
    p.x = x; p.y = y;
    const kind = sl.kind;
    if (kind === 3 && !cancel) {
      const h = this.hitUI;
      for (let i = h.length - 1; i >= 0; i--) {
        const r = h[i];
        if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { if (r.onTap) r.onTap(); break; }
      }
    } else if (kind === 4 && !cancel && this._onPause(x, y, 14)) this.pausePressed = true;
    else if (kind === 7 && !cancel && this._onHint(x, y, 14)) this.hintPressed = true;
    this._freeSlot(sl, false);
    this._recalc();
    if (kind === 3 && this.onRelease) this.onRelease();
  },

  // ---------- drawing ----------
  draw(ctx, dims) {
    if (this.uiMode) return;
    const edit = this.editMode;
    if (!(this.touchMode || this.forceShow || edit)) return;
    this._chk();
    const op = Math.max(0.2, Math.min(1, +this.settings.opacity || 0.75));
    const st = this._stick, c = this._btnCount, TAU = 6.2832;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowBlur = 0;
    if (edit) ctx.setLineDash(this._dash);

    // stick
    const R = this.br[5];
    const active = st.on && !edit;
    const sx = active ? st.ox : this.bx[5], sy = active ? st.oy : this.by[5];
    ctx.globalAlpha = op * (active ? 0.9 : 0.5);
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU);
    ctx.fillStyle = active ? 'rgba(14,20,36,0.40)' : 'rgba(14,20,36,0.20)';
    ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.stroke();
    if (active) {
      ctx.beginPath(); ctx.arc(sx, sy, R * this.FULL, 0, TAU);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.stroke();
    }
    const kx = active ? st.kx : sx, ky = active ? st.ky : sy, kr = R * 0.42;
    ctx.globalAlpha = op * (active ? 1 : 0.55);
    if (active) { // soft halo instead of shadowBlur (slow on iOS)
      ctx.beginPath(); ctx.arc(kx, ky, kr * 1.3, 0, TAU);
      ctx.fillStyle = 'rgba(191,227,255,0.16)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(kx, ky, kr, 0, TAU);
    ctx.fillStyle = active ? 'rgba(200,226,255,0.55)' : 'rgba(200,226,255,0.24)';
    ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();

    // buttons
    for (let i = 0; i < 5; i++) {
      const pressed = !edit && c[i] > 0;
      const col = this.tint[this._names[i]] || this._defTint[i];
      const x = this.bx[i], y = this.by[i], r0 = this.br[i], r = r0 * (pressed ? 0.93 : 1);
      ctx.globalAlpha = op * (pressed ? 1 : 0.85);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = pressed ? 'rgba(60,76,112,0.72)' : 'rgba(10,14,26,0.42)';
      ctx.fill();
      if (pressed) { // tinted wash = pressed feedback
        ctx.globalAlpha = op * 0.28; ctx.fillStyle = col; ctx.fill();
        ctx.globalAlpha = op;
      }
      ctx.lineWidth = pressed ? 2.2 : 1.4;
      ctx.strokeStyle = pressed ? col : (i === 2 ? col : 'rgba(255,255,255,0.5)');
      if (i === 2 && !pressed) ctx.globalAlpha = op * 0.7;
      ctx.stroke();
      ctx.globalAlpha = op * (pressed ? 1 : 0.85);
      // glass highlight
      ctx.beginPath(); ctx.arc(x, y, r * 0.86, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
      ctx.globalAlpha = op * (pressed ? 1 : 0.95);
      this._icon(ctx, i, x, y, r * 0.5, col);
    }

    // pause
    ctx.globalAlpha = op * (edit ? 0.4 : 0.8);
    ctx.beginPath(); ctx.arc(this.pauseX, this.pauseY, this.pauseR * 0.85, 0, TAU);
    ctx.fillStyle = 'rgba(10,14,26,0.42)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const pk = this.pauseR * 0.3;
    ctx.fillRect(this.pauseX - pk * 0.75 - pk * 0.35, this.pauseY - pk, pk * 0.7, pk * 2);
    ctx.fillRect(this.pauseX + pk * 0.75 - pk * 0.35, this.pauseY - pk, pk * 0.7, pk * 2);

    // hint (lightbulb) — pulses when the game thinks the player is stuck
    if (!edit) {
      const g = this.hintGlow || 0, hx = this.hintX, hy = this.hintY, hr = this.hintR; const pul = g * (0.5 + 0.5 * Math.sin(Date.now() / 220));
      ctx.globalAlpha = op * (0.55 + 0.45 * g);
      if (g > 0.01) { ctx.beginPath(); ctx.arc(hx, hy, hr * (1.15 + 0.35 * pul), 0, TAU); ctx.fillStyle = `rgba(255,214,110,${0.25 * g + 0.2 * pul})`; ctx.fill(); }
      ctx.beginPath(); ctx.arc(hx, hy, hr * 0.85, 0, TAU); ctx.fillStyle = g > 0.01 ? 'rgba(60,40,6,0.55)' : 'rgba(10,14,26,0.42)'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = g > 0.01 ? '#ffd76a' : 'rgba(255,255,255,0.5)'; ctx.stroke();
      // bulb icon
      ctx.fillStyle = g > 0.01 ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(hx, hy - hr * 0.12, hr * 0.34, 0, TAU); ctx.fill();
      ctx.fillRect(hx - hr * 0.17, hy + hr * 0.18, hr * 0.34, hr * 0.16); ctx.fillRect(hx - hr * 0.12, hy + hr * 0.38, hr * 0.24, hr * 0.1);
    }
    if (edit) ctx.setLineDash(this._noDash);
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
    ctx.lineWidth = Math.max(2, k * 0.24);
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
