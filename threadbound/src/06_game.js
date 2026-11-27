// THREADBOUND — game: rendering, camera, HUD, menus, saves, main loop
const SAVE_KEY = 'threadbound_save_v1', SET_KEY = 'threadbound_settings_v1', ACH_KEY = 'threadbound_ach_v1';
const ACH = [
  { id: 'first', name: 'Первый шаг', desc: 'Проснуться в Забытой шахте' },
  { id: 'haul', name: 'Нить держит', desc: 'Подтянуть напарника нитью' },
  { id: 'lamps', name: 'Огни помнят', desc: 'Зажечь все фонари зала' },
  { id: 'shade', name: 'Тень проходит', desc: 'Пройти врата тенью Умбры' },
  { id: 'secret', name: 'Хранитель тайн', desc: 'Найти все 3 воспоминания' },
  { id: 'shards', name: 'Собиратель света', desc: 'Собрать все осколки света' },
  { id: 'hundred', name: 'Сто метров вверх', desc: 'Подняться на высоту 100 м' },
  { id: 'clear', name: 'Выбрались', desc: 'Пройти Забытую шахту' },
  { id: 'nodeath', name: 'Ни разу не упали', desc: 'Пройти шахту без смертей' },
  { id: 'swift', name: 'Лёгкие шаги', desc: 'Пройти шахту быстрее 10 минут' },
];
const START_ROW = 150, M_PER_TILE = 0.9;
// shown in the hint panel when the player makes no progress for a while (by last checkpoint)
const CP_HELP = {
  0: 'Иди вправо. Камень и яму перепрыгни (кнопка ↑).',
  1: 'Запрыгни Солью на высокий уступ, затем удерживай кнопку нити — Умбра поднимется.',
  2: 'Поднимайся по доскам в шахте вверх. Снизу сквозь доски можно прыгать.',
  3: 'Плита держит дверь. Умброй встань на плиту, нажми ⚓ «ждать», смени героя ⇄ и Солью пройди к рычагу.',
  4: 'Зажги три фонаря импульсом Соль ✦. Импульс проявляет призрачные ступени слева — по ним к верхнему фонарю.',
  5: 'Смени героя на Умбру. Её ✦ — тень: пройди сквозь фиолетовые врата справа и потяни рычаг.',
  6: 'Беги по доскам над шипами не останавливаясь, потом поднимайся по доскам слева.',
  7: 'Три фонаря: на полу, на уступе слева, и за вратами справа. Умбра откроет врата рычагом изнутри.',
  8: 'Дверь света открыта — дальше вверх по доскам. Выход наверху.',
  9: 'Почти у цели. В стене шахты справа есть тёмные врата — тайник для Умбры.',
};

class Game {
  constructor() {
    this.view = document.getElementById('view'); this.hud = document.getElementById('hud');
    this.vctx = this.view.getContext('2d'); this.hctx = this.hud.getContext('2d');
    this.scene = mkCanvas(2, 2); this.sctx = this.scene.getContext('2d');
    this.light = mkCanvas(2, 2); this.lctx = this.light.getContext('2d');
    this.vig = mkCanvas(2, 2); this.bloom = mkCanvas(2, 2); this.makeGrain(); this.makeBayer();
    this.state = 'loading'; this.t = 0; this.fade = 1; this.fadeTo = 0; this.fadeSpeed = 1.2;
    this.cam = { x: 0, y: 0, zoom: 1, shx: 0, shy: 0 };
    this.parts = new Particles(260); this.rope = new Rope(14);
    this.ach = new Set(); this.toasts = []; this.subs = []; this.bubbles = []; this.overlay = null;
    this.settings = { master: 0.8, music: 0.6, sfx: 0.8, fps: false };
    this.loadSettings();
    this.scale = 4; this.dpr = 1; this.VW = 320; this.VH = 180;
    this.menuIdx = 0; this.sub = null; this.dragSlider = null; this.stats = null;
    this.lock = 0; this.intro = null; this.hintShown = null; this.fpsAcc = 0; this.fpsN = 0; this.fps = 60;
    this.hasSave = false; this.loadSaveData();
    this.story = (typeof Story !== 'undefined') ? new Story(this) : null;
  }
  // ───────── persistence ─────────
  loadSettings() { try { const s = JSON.parse(localStorage.getItem(SET_KEY)); if (s) Object.assign(this.settings, s); } catch (e) {} }
  saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(this.settings)); } catch (e) {} }
  loadSaveData() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.save) { this.saved = s; this.hasSave = !!(s.save.cp || s.save.time > 5); (s.ach || []).forEach((a) => this.ach.add(a)); this.storyFlags = s.flags || {}; } } catch (e) {}
    if (!this.storyFlags) this.storyFlags = {};
    try { (JSON.parse(localStorage.getItem(ACH_KEY)) || []).forEach((a) => this.ach.add(a)); } catch (e) {}
  }
  persist() {
    if (!this.world) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ save: this.world.save, ach: [...this.ach], flags: this.storyFlags, v: 1 })); this.hasSave = true; } catch (e) {}
    try { localStorage.setItem(ACH_KEY, JSON.stringify([...this.ach])); } catch (e) {}
  }
  applyVolumes() { if (typeof TBAudio !== 'undefined') TBAudio.setVolumes({ master: this.settings.master, music: this.settings.music, sfx: this.settings.sfx }); }
  unlock(id) {
    if (this.ach.has(id)) return; this.ach.add(id); const a = ACH.find((x) => x.id === id);
    if (a) { this.toasts.push({ title: 'Достижение', text: a.name, t: 0, dur: 3.4 }); TBAudio.play('shard', { vol: 0.8, pitch: 0.8 }); }
    this.persist();
  }

  // ───────── setup ─────────
  boot() {
    this.level = buildLevel1();
    this.tileCanvas = buildTileLayer(this.level);
    this.bgs = { A: buildBgLayers('A'), B: buildBgLayers('B'), C: buildBgLayers('C'), D: buildBgLayers('D') };
    this.illus = []; const L = this.level; for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) if (L.tiles[y * L.W + x] === T_ILLU) this.illus.push([x, y]);
    this.newWorld(this.saved ? this.saved.save : null, false);
    this.resize();
    this.state = 'menu'; this.fade = 1; this.fadeTo = 0;
    this.applyVolumes();
  }
  newWorld(save, keepCam) {
    const sv = save ? JSON.parse(JSON.stringify(save)) : null;
    this.world = new World(this.level, sv ? Object.assign({ cp: 0, shards: [], relics: [], levers: [], lamps: [], deaths: 0, time: 0, lore: [] }, sv) : null);
    this.rope.ready = false; this.parts.p.length = 0;
    this.snapCam(); this.hintShown = null; this.subs = []; this.bubbles = [];
    if (this.story) this.story.reset(this.world);
  }
  resize() {
    const iw = window.innerWidth, ih = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.dpr = dpr; this.iw = iw; this.ih = ih; this.portrait = ih > iw;
    const dW = Math.floor(iw * dpr), dH = Math.floor(ih * dpr);
    let S = Math.max(2, Math.round(dH / 176)); let VH = Math.floor(dH / S), VW = Math.floor(dW / S);
    while (VW > 470) { S++; VH = Math.floor(dH / S); VW = Math.floor(dW / S); }
    this.scale = S; this.VW = VW; this.VH = VH;
    this.view.width = VW; this.view.height = VH;
    const cssW = VW * S / dpr, cssH = VH * S / dpr;
    this.view.style.width = cssW + 'px'; this.view.style.height = cssH + 'px';
    this.view.style.left = ((iw - cssW) / 2) + 'px'; this.view.style.top = ((ih - cssH) / 2) + 'px';
    this.cssScale = S / dpr; this.offX = (iw - cssW) / 2; this.offY = (ih - cssH) / 2;
    this.bloom.width = Math.ceil(VW / 4); this.bloom.height = Math.ceil(VH / 4); this.scene.width = VW; this.scene.height = VH; this.light.width = VW; this.light.height = VH;
    this.hdpr = Math.min(dpr, 2); this.hud.width = Math.floor(iw * this.hdpr); this.hud.height = Math.floor(ih * this.hdpr); this.hud.style.width = iw + 'px'; this.hud.style.height = ih + 'px';
    // vignette
    this.vig.width = VW; this.vig.height = VH; const vc = this.vig.getContext('2d');
    const g = vc.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.56);
    g.addColorStop(0, 'rgba(8,2,14,0)'); g.addColorStop(1, 'rgba(8,2,14,0.62)'); vc.fillStyle = g; vc.fillRect(0, 0, VW, VH);
    try {
      if (!this._probe) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(d); this._probe = d; }
      const cs = getComputedStyle(this._probe); this.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    } catch (e) { this.safe = { t: 0, r: 0, b: 0, l: 0 }; }
    TBInput.safe = this.safe;
    TBInput.resize(iw, ih, dpr);
    if (this.world) this.snapCam();
  }
  makeGrain() { const c = mkCanvas(128, 128), x = c.getContext('2d'), im = x.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const v = Math.random() < 0.5 ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = (Math.random() * 22) | 0; } x.putImageData(im, 0, 0); this.grain = c; this.grainPat = this.sctx.createPattern(c, 'repeat'); }
  makeBayer() { // 17 chunky ordered-dither masks for scene transitions
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; this.bayer = [];
    for (let k = 0; k <= 16; k++) { const c = mkCanvas(8, 8), x = c.getContext('2d'); x.fillStyle = '#040108'; for (let i = 0; i < 16; i++) if (B[i] < k) x.fillRect((i % 4) * 2, ((i / 4) | 0) * 2, 2, 2); this.bayer.push(c); }
  }
  w2s(x, y) { return { x: this.offX + ((x - this.cam.x) - this.VW / 2) * this.cam.zoom * this.cssScale + this.VW / 2 * this.cssScale, y: this.offY + ((y - this.cam.y) - this.VH / 2) * this.cam.zoom * this.cssScale + this.VH / 2 * this.cssScale }; }

  // ───────── camera ─────────
  camTarget() {
    const w = this.world, a = w.a, p = w.p;
    const wa = 0.6 + 0.2 * w.tension;
    let fx = lerp(w.cx(p), w.cx(a), wa), fy = lerp(w.cy(p), w.cy(a), wa);
    fx += clamp(a.vx * 0.22, -26, 26); fy += clamp(a.vy * 0.1, -14, 22);
    if (a.ground) fy -= 6; // look slightly up: the way is up
    let tx = fx - this.VW / 2, ty = fy - this.VH * 0.52;
    tx = clamp(tx, 0, Math.max(0, w.W * TS - this.VW)); ty = clamp(ty, 0, Math.max(0, w.H * TS - this.VH));
    return { x: tx, y: ty };
  }
  snapCam() { const t = this.camTarget(); this.cam.x = t.x; this.cam.y = t.y; }
  updateCam(dt) {
    const t = this.camTarget(); const k = (r) => 1 - Math.exp(-dt * r);
    const c = this.cam;
    c.x += (t.x - c.x) * k(5.5); c.y += (t.y - c.y) * k(4);
    const z = this.camZoomT === undefined ? 1 : this.camZoomT; c.zoom += (z - c.zoom) * k(2.5);
    const w = this.world; c.shx = c.shy = 0;
    if (w.shake > 0) { c.shx = Math.round((Math.random() - 0.5) * 6 * w.shake); c.shy = Math.round((Math.random() - 0.5) * 6 * w.shake); }
  }

  // ───────── main loop ─────────
  start() {
    let last = performance.now(), acc = 0;
    const loop = (ts) => {
      let dt = Math.min(0.1, (ts - last) / 1000); last = ts; acc += dt;
      this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; if (this.state === 'play') { this._slow = this.fps < 48 ? (this._slow || 0) + 1 : 0; if (this._slow >= 8 && !this.lowFx) { this.lowFx = true; } } }
      if (this.state !== 'loading') {
        let n = 0; this.snapInput();
        while (acc >= 1 / 60 && n < 4) { this.update(1 / 60, n === 0); acc -= 1 / 60; n++; }
        if (n === 4) acc = 0;
        this.syncMusic();
        this.render(dt);
        TBInput.endFrame();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  // read every edge-triggered flag exactly once per frame (TBInput clears a flag when it is read)
  // which recorded track belongs to the current screen (falls back silently to the synth score if tracks are unavailable)
  syncMusic() {
    if (typeof TBMusic === 'undefined') return; const e = TBAudio.ext(); if (!e) return;
    if (!this._mPre) { this._mPre = true; TBMusic.preload(['menu', 'cave', 'memory']); }
    const st = this.state, ov = this.story && this.story.ov;
    let want = 'menu';
    if (st === 'play' || st === 'pause' || st === 'edit') want = 'cave';
    else if (st === 'win' || st === 'win2') want = 'menu';
    else if (st === 'story') want = ov && ov.kind === 'memory' ? 'memory' : (ov ? 'menu' : 'cave');
    else if (st === 'settings') want = this.returnTo === 'pause' ? 'cave' : 'menu';
    else if (st === 'help' || st === 'ach') want = this.returnTo === 'pause' ? 'cave' : 'menu';
    const duck = (st === 'pause' || (st === 'settings' && this.returnTo === 'pause')) ? 0.4 : 1;
    if (want !== this._mWant) {
      const prev = this._mWant; this._mWant = want;
      if (want === 'menu') TBMusic.play('menu', { vol: 1, fade: 3, only: true });
      else if (want === 'cave') TBMusic.play('cave', { vol: 1, fade: prev === 'memory' ? 3.5 : 3, only: true });
      else if (want === 'memory') TBMusic.play('memory', { vol: 1, fade: 2, only: true });
    }
    if (duck !== this._mDuck) { this._mDuck = duck; TBMusic.duck(duck, 0.5); }
    if (st === 'play' || st === 'win') { const row = this.world.cy(this.world.a) / TS; TBMusic.setBright(st === 'win' ? 1 : clamp(1 - row / 150, 0, 1)); }
    else TBMusic.setBright(st === 'menu' ? 0.6 : 0.5);
  }
  snapInput() {
    const I = TBInput, F = this.inpF || (this.inpF = {});
    F.jumpPressed = I.jumpPressed; F.interactPressed = I.interactPressed; F.abilityPressed = I.abilityPressed; F.swapPressed = I.swapPressed;
    F.followPressed = I.followPressed; F.pausePressed = I.pausePressed; F.anyTapPressed = I.anyTapPressed;
    return F;
  }
  setState(s) { this.state = s; TBInput.uiMode = (s !== 'play'); TBInput.hitUI = []; TBInput.editMode = false; }
  fadeIn(speed) { this.fade = 1; this.fadeTo = 0; this.fadeSpeed = speed || 1.2; }

  update(dt, first) {
    this.t += dt;
    this.fade += clamp(this.fadeTo - this.fade, -dt * this.fadeSpeed, dt * this.fadeSpeed);
    if (this.state === 'menu') { this.world.t += dt; this.world.chars.forEach((c) => { c.asleep = 0; this._idleAnim(c, dt); }); this.menuCam(dt); this.ambientFx(dt); this.parts.update(dt, this.world); return; }
    if (this.state === 'pause' || this.state === 'settings' || this.state === 'ach' || this.state === 'win2' || this.state === 'help') { return; }
    if (this.state === 'story') { if (this.story) this.story.updateOverlay(dt, first); this.parts.update(dt, this.world); return; }
    if (this.state === 'win') { this.updateWin(dt, first); return; }
    if (this.state !== 'play') return;
    const w = this.world, I = TBInput;
    const F = this.inpF || {};
    if (first && F.pausePressed) { this.openPause(); return; }
    let inp;
    if (first) inp = { moveX: I.moveX, moveY: I.moveY, jumpPressed: F.jumpPressed, jumpHeld: I.jumpHeld, interactPressed: F.interactPressed, interactHeld: I.interactHeld, abilityPressed: F.abilityPressed, swapPressed: F.swapPressed, followPressed: F.followPressed };
    else inp = { moveX: I.moveX, moveY: I.moveY, jumpPressed: false, jumpHeld: I.jumpHeld, interactPressed: false, interactHeld: I.interactHeld, abilityPressed: false, swapPressed: false, followPressed: false };
    // locks: cinematics / story
    if (first && this.story && this.t - (this._playStart || 0) > 1.2 && (F.jumpPressed || F.anyTapPressed) && this.story.skipIntro()) { /* intro skipped */ }
    const locked = (this.lock > 0) || w.sol.asleep > 0 || w.umbra.asleep > 0;
    if (this.lock > 0) this.lock -= dt;
    if (locked) { inp = { moveX: 0, moveY: 0, jumpPressed: false, jumpHeld: false, interactPressed: false, interactHeld: false, abilityPressed: false, swapPressed: false, followPressed: false }; }
    I.followOn = w.follow; I.tint.ability = w.a.id === 'sol' ? '#ffd76a' : '#b99cff'; I.tint.swap = w.a.id === 'sol' ? '#ffe9a0' : '#a8b8ff';
    if (this.story) this.story.update(dt);
    w.step(dt, inp);
    this.handleEvents(w.events); w.events.length = 0;
    this.updateCam(dt);
    // rope
    const A = w.sol, B = w.umbra;
    this.rope.update(dt, w.cx(A), A.y + 4, w.cx(B), B.y + 4, w.L, w);
    this.ambientFx(dt); this.parts.update(dt, w);
    if (w.umbra.shade > 0 && Math.random() < dt * 40) this.parts.add({ x: w.cx(w.umbra) + (Math.random() - 0.5) * 10, y: w.umbra.y + Math.random() * 11, vx: (Math.random() - 0.5) * 10, vy: -12 - Math.random() * 10, life: 0.6, col: Math.random() < 0.5 ? '#2a1458' : '#9a63ff', size: Math.random() < 0.3 ? 2 : 1, add: Math.random() < 0.5 });
    if (w.reeling && w.tension > 0.6 && Math.random() < dt * 25) { const pts = this.rope.pts; const q = pts[(Math.random() * pts.length) | 0]; if (q) this.parts.add({ x: q.x, y: q.y, vx: (Math.random() - 0.5) * 14, vy: -6, life: 0.5, col: '#ffe9a0', size: 1, add: true }); }
    if (typeof TBAudio !== 'undefined') { TBAudio.setTension(w.tension); const row = w.cy(w.a) / TS; TBAudio.setWind(clamp(1 - row / 160, 0, 1) * 0.8); TBAudio.setBiome(row < 34 ? 'forest' : 'cave'); }
    // progress / achievements
    const row = w.cy(w.a) / TS; w.maxAlt = Math.max(w.maxAlt || 0, (START_ROW - row) * M_PER_TILE);
    if (w.maxAlt >= 100) this.unlock('hundred');
    const prog = Math.round(w.maxAlt) + w.cpPos.id * 1000 + w.shardsGot.size;
    if (prog !== this._prog) { this._prog = prog; this._idle = 0; } else this._idle = (this._idle || 0) + dt;
    this.helpHint = this._idle > 25 ? (CP_HELP[w.cpPos.id] || null) : null;
    this._autoT = (this._autoT || 0) + dt; if (this._autoT > 12) { this._autoT = 0; this.persist(); }
    for (const t of this.toasts) t.t += dt; this.toasts = this.toasts.filter((t) => t.t < t.dur);
    for (const s of this.subs) s.t += dt; this.subs = this.subs.filter((s) => s.t < s.dur);
    for (const b of this.bubbles) b.t += dt; this.bubbles = this.bubbles.filter((b) => b.t < b.dur);
    if (w.won && this.state === 'play') this.onWin();
  }
  _idleAnim(c, dt) { c.animT += dt; c.anim = 'idle'; }
  menuCam(dt) {
    const w = this.world; const tx = clamp(w.lv.start.sol.x - this.VW * 0.3 + Math.sin(this.t * 0.2) * 14, 0, w.W * TS - this.VW);
    const ty = clamp(w.lv.start.sol.y - this.VH * 0.62, 0, w.H * TS - this.VH);
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 2); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 2); this.cam.zoom = 1; this.cam.shx = this.cam.shy = 0;
  }
  ambientFx(dt) {
    const c = this.cam, P = this.parts, w = this.world; const row = (c.y + this.VH / 2) / TS; const z = zoneAt(row);
    if (P.p.length < (this.lowFx ? 50 : 120) && Math.random() < dt * (this.lowFx ? 6 : 14)) P.add({ x: c.x + Math.random() * this.VW, y: c.y + Math.random() * this.VH, vx: (Math.random() - 0.3) * 6, vy: -2 - Math.random() * 5, life: 4 + Math.random() * 4, col: z.accent, size: 1, add: true, flick: 3, drag: 0 });
    if (row < 40 && Math.random() < dt * 22) P.add({ x: c.x + Math.random() * (this.VW + 40), y: c.y - 4, vx: -8 - Math.random() * 10, vy: 14 + Math.random() * 16, life: 8, col: '#f4eaff', size: 1, add: false, fade: false });
    // drips
    if (Math.random() < dt * 1.2 && this.state !== 'menu' || (this.state === 'menu' && Math.random() < dt)) {
      const tx = Math.floor(c.x / TS) + (Math.random() * (this.VW / TS + 1) | 0), ty0 = Math.floor(c.y / TS) + (Math.random() * (this.VH / TS) | 0);
      for (let k = 0; k < 7; k++) { const ty = ty0 - k; if (w.isSolidTile(w.tileAt(tx, ty)) && w.tileAt(tx, ty + 1) === T_AIR) {
        const x = tx * TS + 4 + Math.random() * 8, y = (ty + 1) * TS;
        P.add({ x, y, vx: 0, vy: 0, g: 320, life: 3, col: '#bfe6ff', size: 1, hit: true, add: false, fade: false, onDie: (q) => { P.burst(q.x, q.y - 1, 3, '#bfe6ff', 20, 0.4, 120, false); const dx = (q.x - (c.x + this.VW / 2)); if (Math.abs(dx) < this.VW * 0.7 && Math.abs(q.y - (c.y + this.VH / 2)) < this.VH) TBAudio.play('drip', { pan: clamp(dx / 200, -1, 1), vol: 0.5 }); } });
        break; } }
    }
    // embers near lit lanterns
    for (const l of w.lanterns) if (l.lit && Math.random() < dt * 4 && Math.abs(l.x * TS - c.x - this.VW / 2) < this.VW) P.add({ x: l.x * TS + 8 + (Math.random() - 0.5) * 4, y: l.y * TS + 4, vx: (Math.random() - 0.5) * 6, vy: -10 - Math.random() * 10, life: 1.4, col: '#ffb868', size: 1, add: true, drag: 0 });
    for (const k of w.cps) if (w.cpPos.id === k.id && Math.random() < dt * 6 && Math.abs(k.x * TS - c.x - this.VW / 2) < this.VW) P.add({ x: k.x * TS + 8 + (Math.random() - 0.5) * 3, y: k.y * TS + 6, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 12, life: 1.2, col: Math.random() < 0.5 ? '#ffd27a' : '#ff9a4a', size: 1, add: true, drag: 0 });
  }
  handleEvents(evs) {
    const w = this.world, P = this.parts, A = typeof TBAudio !== 'undefined' ? TBAudio : { play() {} };
    const pan = (x) => clamp((x - (this.cam.x + this.VW / 2)) / 220, -1, 1);
    for (const e of evs) {
      switch (e.type) {
        case 'step': A.play('step', { pan: pan(e.x), vol: e.c === 'sol' ? 0.55 : 0.45, pitch: e.c === 'sol' ? 1 : 0.8 }); if (Math.random() < 0.4) P.add({ x: e.x + 4, y: w[e.c].y + 11, vx: (Math.random() - 0.5) * 8, vy: -6, life: 0.4, col: '#a58a7a', size: 1, add: false }); break;
        case 'jump': A.play(e.c === 'sol' ? 'jump_sol' : 'jump_umbra', { pan: pan(e.x) }); break;
        case 'land': A.play('land', { vol: clamp(e.v, 0.2, 1), pan: pan(e.x) }); for (let i = 0; i < 4; i++) P.add({ x: e.x + 4, y: e.y + 11, vx: (Math.random() - 0.5) * 40, vy: -8 - Math.random() * 10, life: 0.4, col: '#b79a86', size: 1, add: false, drag: 2 }); break;
        case 'pulse': A.play('pulse'); P.burst(e.x, e.y, 18, '#ffe9a0', 90, 0.7, 0, true); break;
        case 'shade': A.play('shade'); P.burst(w.cx(w.umbra), w.cy(w.umbra), 14, '#9a63ff', 50, 0.8, 0, true); break;
        case 'lever': A.play('lever'); this.unlockLater = 0; break;
        case 'plate': A.play('plate', { vol: e.on ? 0.9 : 0.5 }); break;
        case 'door': A.play('door'); w.shake = Math.max(w.shake, 0.25); break;
        case 'lantern': A.play('lantern'); P.burst(e.x, e.y, 16, '#ffc27a', 60, 0.9, -20, true); break;
        case 'shard': A.play('shard'); P.burst(e.x, e.y, 14, '#fff2b8', 70, 0.8, 0, true); this.toasts.push({ title: 'Осколок света', text: w.shardsGot.size + ' / ' + w.shards.length, t: 0, dur: 1.8, small: true }); if (w.shardsGot.size >= w.shards.length) this.unlock('shards'); break;
        case 'relic': A.play('relic'); P.burst(e.x, e.y, 30, '#d9c8ff', 80, 1.2, 0, true); this.persist(); if (w.relicsGot.size >= 3) this.unlock('secret'); break;
        case 'checkpoint': A.play('checkpoint'); P.burst(e.x, e.y, 18, '#ffd27a', 50, 1, -10, true); this.persist(); this.toasts.push({ title: 'Огонь памяти', text: 'Прогресс сохранён', t: 0, dur: 1.8, small: true }); break;
        case 'death': A.play('death'); P.burst(e.x, e.y, 26, '#ff7a8a', 90, 0.9, 120, true); break;
        case 'respawn': A.play('respawn'); this.snapCam(); this.rope.ready = false; break;
        case 'swap': A.play('swap'); break;
        case 'follow': A.play('ui', { pitch: e.on ? 1.2 : 0.8 }); this.toasts.push({ title: e.on ? 'Напарник следует' : 'Напарник ждёт', text: '', t: 0, dur: 1.2, small: true }); break;
        case 'crumble': A.play('crumble', { pan: pan(e.x) }); break;
        case 'lift': A.play('lift'); break;
        case 'win': A.play('win'); break;
        case 'rescue': A.play('rope_snap_soft', { vol: 1, pitch: 0.8 }); A.play('land', { vol: 0.6 }); P.burst(e.x, e.y, 16, '#ffe9a0', 70, 0.7, 0, true); this.bubbles.push({ who: e.c, icon: 'sweat', t: 0, dur: 1.4 }); this.bubbles.push({ who: e.by, icon: '!', t: 0, dur: 1.2 }); break;
      }
      if (this.story) this.story.onEvent(e);
    }
    // thread sound when it snaps taut
    if (w.tension > 0.85 && !this._taut) { this._taut = true; A.play('rope_snap_soft', { vol: 0.6 }); } else if (w.tension < 0.5) this._taut = false;
    // achievements derived
    if (w.umbra.pulling > 0 && w.reeling) this._haul = (this._haul || 0) + 1; if (this._haul > 40) this.unlock('haul');
    if (w.umbra.shade > 0 && w.gates.some((g) => this._overlapG(w.umbra, g))) this.unlock('shade');
    if (w.lanterns.filter((l) => l.ch === 'lamps6').every((l) => l.lit)) this.unlock('lamps');
  }
  _overlapG(c, g) { return c.x < g.rx + g.rw && c.x + c.w > g.rx && c.y < g.ry + g.rh && c.y + c.h > g.ry; }

  // ───────── flow ─────────
  newGame() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    this.storyFlags = {}; this.saved = null;
    this.newWorld(null); this.beginPlay(true);
  }
  continueGame() {
    if (this.saved && this.saved.save && (this.saved.save.cp || this.saved.save.time > 5)) { this.newWorld(this.saved.save); this.beginPlay(false); } else this.newGame();
  }
  beginPlay(intro) {
    TBAudio.init(); this.applyVolumes();
    this.setState('play'); this.world.follow = true; this.camZoomT = 1; this.lock = 0; this._playStart = this.t;
    this.fadeIn(intro ? 0.45 : 1.6);
    if (intro) { this.world.sol.asleep = 3.4; this.world.umbra.asleep = 4.1; this.cam.zoom = 1.5; this.camZoomT = 1; this.unlock('first'); TBAudio.play('wake'); }
    else { this.world.sol.asleep = 0; this.world.umbra.asleep = 0; }
    if (this.story) this.story.begin(intro);
    this.snapCam(); this.rope.ready = false;
    TBAudio.setBiome('cave'); TBAudio.resumeMusic();
  }
  openPause() { this.setState('pause'); this.persist(); }
  toMenu() { this.persist(); this.setState('menu'); this.world.sol.asleep = 0; this.world.umbra.asleep = 0; this.fadeIn(1.5); TBAudio.setBiome('cave'); TBAudio.setTension(0); }
  restartCheckpoint() { this.world.respawnAll(false); this.snapCam(); this.rope.ready = false; this.setState('play'); }
  onWin() {
    const w = this.world; this.winT = 0; this.winStage = 0; this.state = 'win'; TBInput.uiMode = false; this.persist();
    this.camZoomT = 1.45; w.sol.celeb = w.umbra.celeb = 1; w.follow = false;
    if (this.story) this.story.onWin();
    this._mWant = 'x';
  }
  updateWin(dt, first) {
    const w = this.world; this.winT += dt; if (this.story) this.story.update(dt); w.step(dt, { moveX: 0, moveY: 0, jumpPressed: false, jumpHeld: false, interactPressed: false, interactHeld: false, abilityPressed: false, swapPressed: false, followPressed: false });
    this.handleEvents(w.events); w.events.length = 0; this.updateCam(dt); this.ambientFx(dt); this.parts.update(dt, w);
    const A = w.sol, B = w.umbra; this.rope.update(dt, w.cx(A), A.y + 4, w.cx(B), B.y + 4, w.L, w);
    if (Math.random() < dt * 30) this.parts.burst(w.cx(A) + (Math.random() - 0.5) * 30, w.cy(A) - 10, 1, Math.random() < 0.5 ? '#ffe9a0' : '#c8b0ff', 40, 1.5, -30, true);
    for (const b of this.subs) b.t += dt; this.subs = this.subs.filter((s) => s.t < s.dur);
    for (const b of this.bubbles) b.t += dt; this.bubbles = this.bubbles.filter((b) => b.t < b.dur);
    if (this.winT > 11 && this.winStage === 0) { this.winStage = 1; this.fadeTo = 0.0; this.finishLevel(); }
  }
  finishLevel() {
    const w = this.world; const total = w.save.time;
    this.unlock('clear'); if (w.deaths === 0) this.unlock('nodeath'); if (total < 600) this.unlock('swift');
    this.stats = { shards: w.shardsGot.size, shardsMax: w.shards.length, relics: w.relicsGot.size, relicsMax: w.relics.length, deaths: w.deaths, time: total };
    this.persist(); this.setState('win2'); if (this.story) this.story.cards = []; this.subs = []; this.bubbles = [];
  }

  // ───────── rendering: scene ─────────
  render(dt) {
    const c = this.cam, direct = Math.abs(c.zoom - 1) < 0.002; const sc = direct ? this.vctx : this.sctx, VW = this.VW, VH = this.VH; sc.imageSmoothingEnabled = false;
    const camX = Math.round(c.x) + c.shx, camY = Math.round(c.y) + c.shy; const w = this.world; const t = this.t;
    const row = (camY + VH / 2) / TS; const z = zoneAt(row);
    // 1 background
    sc.fillStyle = z.void; sc.fillRect(0, 0, VW, VH);
    this.drawBg(sc, camX, camY, row, z);
    if (row > 100) { const g = sc.createLinearGradient(0, VH * 0.45, 0, VH); const a = clamp((row - 100) / 40, 0, 1) * (0.2 + 0.05 * Math.sin(t * 0.8)); g.addColorStop(0, 'rgba(255,90,40,0)'); g.addColorStop(1, `rgba(255,96,48,${a})`); sc.globalCompositeOperation = 'lighter'; sc.fillStyle = g; sc.fillRect(0, 0, VW, VH); sc.globalCompositeOperation = 'source-over'; }
    // 2 tiles
    sc.drawImage(this.tileCanvas, camX, camY, VW, VH, 0, 0, VW, VH);
    // illusions revealed
    if (w.illuPulse) { const ip = w.illuPulse; const a = clamp(ip.t / 1.2, 0, 1); for (const [x, y] of this.illus) { if (Math.hypot(x * TS + 8 - ip.x, y * TS + 8 - ip.y) < ip.r + 10) { sc.globalAlpha = a * (0.5 + 0.3 * Math.sin(t * 8 + x)); sc.fillStyle = '#c59bff'; sc.fillRect(x * TS - camX, y * TS - camY, TS, TS); } } sc.globalAlpha = 1; }
    this.drawEntitiesBack(sc, camX, camY, t);
    this.parts.draw(sc, camX, camY, false);
    // 3 lighting
    this.drawLights(sc, camX, camY, z, t);
    // 4 emissive & characters
    this.drawEntitiesFront(sc, camX, camY, t);
    this.rope.draw(sc, camX, camY, t, w.tension);
    for (const p of w.pulses) { // expanding pixel ring
      const a = clamp(1 - p.t / 0.9, 0, 1); if (a <= 0) continue; sc.globalAlpha = a * (p.kind === 'sol' ? 0.9 : 0.6); sc.fillStyle = p.kind === 'sol' ? '#fff2c0' : '#9a63ff';
      const n = Math.max(12, Math.round(p.r * 0.9)); for (let i = 0; i < n; i++) { const ang = i / n * 6.283 + t * 0.4; sc.fillRect(Math.round(p.x - camX + Math.cos(ang) * p.r), Math.round(p.y - camY + Math.sin(ang) * p.r), 1, 1); }
      sc.globalAlpha = 1;
    }
    this.drawChars(sc, camX, camY, t);
    this.parts.draw(sc, camX, camY, true);
    // 5 foreground silhouettes
    const fgs = this.bgs[row < 40 ? 'D' : row < 84 ? 'C' : row < 118 ? 'B' : 'A'].fg; const fo = Math.round(camX * 1.35) % 512;
    sc.globalAlpha = row < 40 ? 0.35 : 0.8; for (let x = -fo; x < VW; x += 512) sc.drawImage(fgs, x, 0);
    const fgb = this.bgs[row < 40 ? 'D' : row < 84 ? 'C' : row < 118 ? 'B' : 'A'].fgb; const fo2 = (Math.round(camX * 1.6) % 512 + 512) % 512;
    sc.globalAlpha = row < 40 ? 0.25 : 0.55; for (let x = -fo2; x < VW; x += 512) sc.drawImage(fgb, x, VH - 80 + Math.round(Math.sin(t * 0.3) * 0)); sc.globalAlpha = 1;
    // wet puddles
    if (this.level.puddles) for (const pd of this.level.puddles) { if (pd.x < camX - 20 || pd.x > camX + VW + 20 || pd.y < camY - 10 || pd.y > camY + VH + 10) continue; const x = Math.round(pd.x - camX), y = Math.round(pd.y - camY);
      sc.globalAlpha = 0.55; R(sc, x, y, pd.w, 1, '#1c2a4a'); sc.globalAlpha = 0.8; R(sc, x + 2, y, pd.w - 4, 1, mix('#6a8ad0', pd.c, 0.4)); const sx = x + 2 + ((t * 5 + pd.x) % (pd.w - 4)) | 0; R(sc, sx, y, 2, 1, '#e8f4ff'); sc.globalAlpha = 1; }
    // fog (skipped on slow devices)
    if (!this.lowFx) this.drawFog(sc, camX, camY, z, t);
    // vignette + film grain
    sc.drawImage(this.vig, 0, 0);
    if (!this.lowFx && this.grainPat && (this.frameN = (this.frameN || 0) + 1) % 2 === 0) { this._gx = (Math.random() * 128) | 0; this._gy = (Math.random() * 128) | 0; }
    if (!this.lowFx && this.grainPat) { sc.save(); sc.translate(this._gx || 0, this._gy || 0); sc.fillStyle = this.grainPat; sc.fillRect(-(this._gx || 0), -(this._gy || 0), VW, VH); sc.restore(); }
    // fades & flash
    if (w.flash > 0) { sc.fillStyle = `rgba(255,240,220,${w.flash * 0.5})`; sc.fillRect(0, 0, VW, VH); }
    if (w.respawnT > 0) { const a = clamp(1 - w.respawnT / 1.15, 0, 1); sc.fillStyle = `rgba(6,2,12,${a * 0.9})`; sc.fillRect(0, 0, VW, VH); }
    // blit with zoom
    const vc = this.vctx; vc.imageSmoothingEnabled = false;
    const zm = c.zoom; if (!direct) { vc.fillStyle = '#000'; vc.fillRect(0, 0, VW, VH); const fw = VW / zm, fh = VH / zm; const f = this.zoomFocus(); const fx = clamp(f.x - fw / 2, 0, VW - fw), fy = clamp(f.y - fh / 2, 0, VH - fh); vc.drawImage(this.scene, fx, fy, fw, fh, 0, 0, VW, VH); }
    if (this.fade > 0.001) { const k = Math.min(16, Math.ceil(this.fade * 16)); if (k >= 16) { vc.fillStyle = '#040108'; vc.fillRect(0, 0, VW, VH); } else { vc.fillStyle = vc.createPattern(this.bayer[k], 'repeat'); vc.fillRect(0, 0, VW, VH); } }
    this.drawHUD();
  }
  zoomFocus() { const w = this.world; const a = w.a; return { x: w.cx(a) - this.cam.x, y: w.cy(a) - this.cam.y }; }
  drawBg(sc, camX, camY, row, z) {
    const key = row < 36 ? 'D' : row < 50 ? 'DC' : row < 68 ? 'C' : row < 84 ? 'CB' : row < 104 ? 'B' : row < 120 ? 'BA' : 'A';
    const layers = key.length === 1 ? [[this.bgs[key], 1]] : [[this.bgs[key[1]], 1], [this.bgs[key[0]], clamp(zoneAt(row).t, 0, 1)]];
    const blend = (() => { if (key.length === 1) return 1; const [hi, lo] = [key[0], key[1]]; const ranges = { DC: [36, 50], CB: [68, 84], BA: [104, 120] }[key]; return clamp((row - ranges[0]) / (ranges[1] - ranges[0]), 0, 1); })();
    const draw = (L, a, far, mid) => {
      for (const [img, pf, al] of [[L.far, 0.1, 1], [L.arch, 0.19, 0.85], [L.mid, 0.3, 0.9]]) {
        const ox = ((Math.round(camX * pf) % 512) + 512) % 512, oy = ((Math.round(camY * pf * 0.6) % 512) + 512) % 512;
        sc.globalAlpha = a * al; for (let x = -ox; x < this.VW; x += 512) for (let y = -oy; y < this.VH; y += 512) sc.drawImage(img, x, y);
      }
    };
    if (key.length === 1) draw(this.bgs[key], 1);
    else { draw(this.bgs[key[1]], 1); draw(this.bgs[key[0]], 1 - blend); }
    sc.globalAlpha = 1;
  }
  drawFog(sc, camX, camY, z, t) {
    sc.globalCompositeOperation = 'lighter';
    const row = (camY + this.VH / 2) / TS;
    const rays = row < 90 ? clamp((90 - row) / 40, 0, 1) : 0.25;
    if (rays > 0) { const col = row < 70 ? '255,220,240' : '255,170,110'; for (let i = 0; i < 4; i++) { const x0 = ((i * 151 - camX * 0.5) % (this.VW + 200) + this.VW + 200) % (this.VW + 200) - 100; const a = (0.035 + 0.02 * Math.sin(t * 0.5 + i * 2)) * rays; const g = sc.createLinearGradient(0, 0, 0, this.VH); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); sc.fillStyle = g; sc.beginPath(); sc.moveTo(x0, 0); sc.lineTo(x0 + 26, 0); sc.lineTo(x0 + 90, this.VH); sc.lineTo(x0 + 40, this.VH); sc.closePath(); sc.fill(); } }
    const spr = lightSprite(z.haze, true);
    for (let i = 0; i < 5; i++) { const x = ((i * 137 + t * (4 + i)) % (this.VW + 160)) - 80, y = (i * 61 + Math.sin(t * 0.2 + i) * 10 + camY * 0.2) % this.VH; sc.globalAlpha = 0.09; sc.drawImage(spr, x - 70, y - 30, 160, 70); }
    sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
  }
  lightList(camX, camY, t) {
    const w = this.world, L = []; const push = (x, y, r, col, a) => { const sx = x - camX, sy = y - camY; if (sx < -r || sy < -r || sx > this.VW + r || sy > this.VH + r) return; L.push({ x: sx, y: sy, r, col, a }); };
    const fl = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.02;
    const sol = w.sol, um = w.umbra; let sr = 82 * fl; if (sol.dead) sr *= 0.4;
    push(w.cx(sol), w.cy(sol) - 2, sr, '#ffe2a0', 1); push(w.cx(um), w.cy(um) - 2, 44 * fl, '#8d6cff', um.shade > 0 ? 0.9 : 0.65);
    for (const p of w.pulses) push(p.x, p.y, p.r * 1.25 + 20, p.kind === 'sol' ? '#fff0c0' : '#7a4cff', (1 - p.t / 0.9) * (p.kind === 'sol' ? 1.1 : 0.7));
    for (const l of w.lanterns) push(l.x * TS + 8, l.y * TS + 8, l.glow > 0.05 ? 58 + 10 * l.glow : 20, l.glow > 0.05 ? '#ffb464' : '#6a3a30', 0.35 + 0.65 * l.glow);
    for (const k of w.cps) { const on = w.cpPos.id === k.id; push(k.x * TS + 8, k.y * TS + 6, on ? 52 : 22, on ? '#ffc26a' : '#5a6a9a', on ? 0.85 : 0.35); }
    for (const s of w.shards) if (!s.got) push(s.x * TS + 8, s.y * TS + 8, 22, '#ffe9a0', 0.55);
    for (const r of w.relics) if (!r.got) push(r.x * TS + 8, r.y * TS + 8, 40, '#c8a8ff', 0.8 + Math.sin(t * 3) * 0.15);
    for (const g of w.ghosts) { const v = clamp(g.vis / 1.2, 0, 1); if (v > 0) push(g.rx + g.rw / 2, g.ry, 34, '#8affea', 0.7 * v); }
    for (const g of w.gates) if (!(g.ch && w.ch[g.ch])) push(g.rx + 8, g.ry + g.rh / 2, 30, '#6a3aff', 0.35);
    for (const l of w.levers) push(l.x * TS + 8, l.y * TS + 8, 14, l.on ? '#8affc0' : '#ff6a5a', 0.4);
    for (const d of w.doors) push(d.rx + d.rw / 2, d.ry + 10, 18, w.ch[d.ch] ? '#8affc0' : '#ff6a5a', 0.3);
    if (w.exit) push(w.exit.x * TS + 8, w.exit.y * TS + 8, 90 + Math.sin(t * 2) * 6, '#ffeaf8', 1.2);
    for (const p of w.plates) push(p.x * TS + 8, p.y * TS + 12, 16, p.pressed ? '#8affc0' : '#ffb04a', 0.4);
    if (this.level.decor) for (const d of this.level.decor) { if (d.torch) { push(d.x, d.y + 2, 54 + Math.sin(t * 9 + d.x) * 3, d.col, 0.8); continue; } if (d.glow) { push(d.x, d.y, 26, d.col, 0.45 + 0.1 * Math.sin(t * 2 + d.x)); continue; } if (d.x < camX - 30 || d.x > camX + this.VW + 30 || d.y < camY - 30 || d.y > camY + this.VH + 30) continue; push(d.x, d.y, 22, d.col, 0.5 + 0.12 * Math.sin(t * 1.7 + d.x)); }
    return L;
  }
  drawLights(sc, camX, camY, z, t) {
    const lc = this.lctx, w = this.world; const amb = hex(z.amb).map((v) => Math.min(255, v * 1.75));
    // story hook may brighten the world
    const boost = this.story ? this.story.ambientBoost() : 0;
    lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1;
    lc.fillStyle = `rgb(${Math.min(255, amb[0] * (1 + boost))|0},${Math.min(255, amb[1] * (1 + boost))|0},${Math.min(255, amb[2] * (1 + boost))|0})`; lc.fillRect(0, 0, this.VW, this.VH);
    lc.globalCompositeOperation = 'lighter';
    const L = this.lightList(camX, camY, t);
    for (const l of L) { lc.globalAlpha = Math.min(1, l.a); lc.drawImage(lightSprite(l.col), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }
    lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over';
    sc.globalCompositeOperation = 'multiply'; sc.drawImage(this.light, 0, 0); sc.globalCompositeOperation = 'lighter';
    for (const l of L) if (l.a > 0.5 && l.r < 120) { sc.globalAlpha = Math.min(0.3, l.a * 0.16); sc.drawImage(lightSprite(l.col, true), l.x - l.r * 0.7, l.y - l.r * 0.7, l.r * 1.4, l.r * 1.4); }
    // soft bloom: lights redrawn bigger into a tiny canvas, scaled up smoothly and added on top
    const bc = this.bloom.getContext('2d'); bc.globalCompositeOperation = 'source-over'; bc.clearRect(0, 0, this.bloom.width, this.bloom.height); bc.globalCompositeOperation = 'lighter';
    for (const l of L) if (l.a > 0.3) { bc.globalAlpha = Math.min(1, l.a * 0.8); bc.drawImage(lightSprite(l.col, true), (l.x - l.r * 1.4) / 4, (l.y - l.r * 1.4) / 4, l.r * 2.8 / 4, l.r * 2.8 / 4); }
    bc.globalAlpha = 1; sc.globalCompositeOperation = 'lighter'; sc.globalAlpha = 0.34; sc.imageSmoothingEnabled = true; sc.drawImage(this.bloom, 0, 0, this.VW, this.VH); sc.imageSmoothingEnabled = false;
    sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
  }
  drawEntitiesBack(sc, camX, camY, t) {
    const w = this.world; const inView = (x, y, m) => x > camX - m && x < camX + this.VW + m && y > camY - m && y < camY + this.VH + m;
    // murals
    for (const m of w.murals) { if (!inView(m.x * TS, m.y * TS, 20)) continue; this.drawMural(sc, m.x * TS - camX, m.y * TS - camY, t, m.text); }
    for (const s of w.signs) { if (!inView(s.x * TS, s.y * TS, 20)) continue; const x = s.x * TS - camX, y = s.y * TS - camY; R(sc, x + 7, y + 6, 2, 10, '#3a1e14'); R(sc, x + 2, y + 2, 12, 7, '#2a140e'); R(sc, x + 3, y + 3, 10, 5, '#a8683a'); R(sc, x + 3, y + 3, 10, 1, '#d89a5a'); R(sc, x + 7, y + 4, 2, 2, '#fff2c8'); R(sc, x + 7, y + 7, 2, 1, '#fff2c8'); }
    for (const k of w.cps) { if (!inView(k.x * TS, k.y * TS, 20)) continue; const x = k.x * TS - camX, y = k.y * TS - camY; R(sc, x + 7, y + 6, 2, 10, '#3a1e14'); R(sc, x + 3, y + 4, 10, 3, '#1c0e0a'); R(sc, x + 4, y + 4, 8, 1, '#8a5a3a'); R(sc, x + 5, y + 14, 6, 2, '#2a140e'); }
    for (const p of w.plates) { if (!inView(p.x * TS, p.y * TS, 20)) continue; const x = p.x * TS - camX, y = p.y * TS - camY + 13 + Math.round(p.depth * 2); R(sc, x + 1, y, 14, 3, '#2a140e'); R(sc, x + 2, y, 12, 1, p.pressed ? '#8affc0' : '#d8a060'); R(sc, x + 2, y + 1, 12, 1, '#7a4a2a'); }
    for (const l of w.levers) { if (!inView(l.x * TS, l.y * TS, 20)) continue; const x = l.x * TS - camX, y = l.y * TS - camY; R(sc, x + 3, y + 12, 10, 4, '#2a140e'); R(sc, x + 4, y + 12, 8, 1, '#8a5a3a'); const hx = Math.round(lerp(4, 12, l.anim)); for (let k = 0; k < 9; k++) { const px = Math.round(lerp(8, hx, k / 9)); R(sc, px, y + 12 - k, 2, 1, '#c09a6a'); } R(sc, hx - 1, y + 3, 4, 3, l.on ? '#8affc0' : '#ff6a5a'); }
    for (const l of w.lanterns) { if (!inView(l.x * TS, l.y * TS, 20)) continue; const x = l.x * TS - camX, y = l.y * TS - camY; R(sc, x + 7, y - 4, 1, 6, '#2a1a1a'); R(sc, x + 4, y + 1, 8, 2, '#1c0e0a'); R(sc, x + 4, y + 13, 8, 2, '#1c0e0a'); R(sc, x + 4, y + 3, 1, 10, '#2a140e'); R(sc, x + 11, y + 3, 1, 10, '#2a140e'); R(sc, x + 5, y + 3, 6, 10, l.lit ? '#7a3a14' : '#3a2218'); if (!l.lit) { R(sc, x + 7, y + 9, 2, 2, '#8a3a2a'); R(sc, x + 3, y + 1, 10, 1, '#8a5a3a'); } }
    for (const d of w.doors) { if (!inView(d.rx, d.ry, 40)) continue; this.drawDoor(sc, d, camX, camY, t); }
    for (const l of w.lifts) { if (!inView(l.px, l.py, 60)) continue; const x = Math.round(l.px - camX), y = Math.round(l.py - camY); sc.fillStyle = '#4a3a30'; sc.fillRect(x + 2, Math.round(l.y2 * TS - camY) - 8, 1, y - (l.y2 * TS - camY) + 8); sc.fillRect(x + l.rw - 3, Math.round(l.y2 * TS - camY) - 8, 1, y - (l.y2 * TS - camY) + 8); R(sc, x, y, l.rw, 6, '#2a140e'); R(sc, x, y, l.rw, 1, '#e7a35a'); R(sc, x, y + 1, l.rw, 3, '#8a5a30'); R(sc, x, y + 4, l.rw, 2, '#4a2a18'); for (let k = 3; k < l.rw; k += 8) R(sc, x + k, y + 2, 1, 1, '#d9d2c4'); }
    for (const k of w.crumbles) { if (k.st >= 2 || !inView(k.rx, k.ry, 20)) continue; const sh = k.st === 1 ? Math.round(Math.sin(t * 60) * 1) : 0; const x = k.rx - camX + sh, y = k.ry - camY; R(sc, x, y, k.rw, 5, '#241008'); R(sc, x, y, k.rw, 1, '#d99a5a'); R(sc, x, y + 1, k.rw, 3, '#8a5028'); for (let i = 4; i < k.rw; i += 9) { R(sc, x + i, y + 1, 1, 3, '#3a1c0e'); } if (k.st === 1) for (let i = 2; i < k.rw; i += 6) R(sc, x + i, y + 2, 2, 1, '#1a0a05'); }
  }
  drawMural(sc, x, y, t, text) {
    sc.globalAlpha = 0.85; R(sc, x, y - 6, 16, 22, '#1a0c12'); R(sc, x + 1, y - 5, 14, 20, '#4a2a2a'); sc.globalAlpha = 1;
    const g = '#e8b86a'; R(sc, x + 6, y - 2, 4, 4, g); R(sc, x + 7, y - 3, 2, 1, g); R(sc, x + 3, y + 5, 2, 5, g); R(sc, x + 11, y + 5, 2, 5, g); R(sc, x + 5, y + 7, 6, 1, '#a58aff'); R(sc, x + 3, y + 4, 2, 1, g); R(sc, x + 11, y + 4, 2, 1, g);
  }
  drawDoor(sc, d, camX, camY, t) {
    const open = d.open, x = d.rx - camX, y = d.ry - camY; if (open >= 0.995) return;
    sc.save(); sc.beginPath(); sc.rect(x, y, d.rw, d.rh); sc.clip();
    const oy = Math.round(-open * d.rh);
    R(sc, x, y + oy, d.rw, d.rh, '#1a0c12'); R(sc, x + 1, y + oy + 1, d.rw - 2, d.rh - 2, '#4a3030');
    for (let j = 0; j < d.rh; j += 8) R(sc, x + 1, y + oy + j + 6, d.rw - 2, 1, '#2a1818');
    R(sc, x + 1, y + oy + 1, 1, d.rh - 2, '#7a5a50'); R(sc, x + d.rw - 2, y + oy + 1, 1, d.rh - 2, '#2a1818');
    const rune = this.world.ch[d.ch] ? '#8affc0' : '#ff6a5a'; const cxr = x + d.rw / 2 | 0, cyr = y + oy + (d.rh / 2 | 0);
    R(sc, cxr - 2, cyr - 3, 4, 1, rune); R(sc, cxr - 2, cyr - 3, 1, 6, rune); R(sc, cxr + 1, cyr - 3, 1, 3, rune); R(sc, cxr - 2, cyr + 2, 4, 1, rune);
    sc.restore();
  }
  drawEntitiesFront(sc, camX, camY, t) {
    const w = this.world;
    if (this.level.decor) for (const d of this.level.decor) { if (!d.torch || d.x < camX - 10 || d.x > camX + this.VW + 10 || d.y < camY - 20 || d.y > camY + this.VH + 20) continue;
      const x = Math.round(d.x - camX), y = Math.round(d.y - camY), f = Math.sin(t * 11 + d.x * 0.7) > 0 ? 1 : 0, g = Math.sin(t * 7.3 + d.y) > 0.2 ? 1 : 0;
      R(sc, x - 1, y - 2 - f, 3, 4 + f, d.col); R(sc, x, y - 4 - f - g, 1, 3 + g, mix(d.col, '#ffffff', 0.5)); R(sc, x, y - 1, 1, 2, '#fffbe8'); if (Math.sin(t * 5 + d.x) > 0.7) R(sc, x + (g ? 2 : -2), y - 6 - f, 1, 1, '#ffd8a0'); } const inView = (x, y, m) => x > camX - m && x < camX + this.VW + m && y > camY - m && y < camY + this.VH + m;
    // flames
    for (const l of w.lanterns) { if (!inView(l.x * TS, l.y * TS, 20) || l.glow < 0.05) continue; const x = l.x * TS - camX, y = l.y * TS - camY; const f = Math.sin(t * 11 + l.x) > 0 ? 1 : 0; sc.globalAlpha = l.glow; R(sc, x + 6, y + 6 - f, 4, 6 + f, '#ff9a3a'); R(sc, x + 7, y + 7 - f, 2, 4 + f, '#ffe29a'); R(sc, x + 7, y + 9, 2, 2, '#fffbe8'); sc.globalAlpha = 1; }
    for (const k of w.cps) { if (!inView(k.x * TS, k.y * TS, 20)) continue; const on = w.cpPos.id === k.id; const x = k.x * TS - camX, y = k.y * TS - camY; const f = Math.floor(t * 9 + k.x) % 2; if (on) { R(sc, x + 5, y - 1 - f, 6, 6 + f, '#ff8a3a'); R(sc, x + 6, y + f * 0, 4, 4, '#ffd27a'); R(sc, x + 7, y + 2, 2, 2, '#fff8e0'); } else { R(sc, x + 6, y + 3, 4, 2, '#4a5a8a'); R(sc, x + 7, y + 2, 2, 1, '#8aa0ff'); } }
    for (const g of w.gates) { if (g.ch && w.ch[g.ch]) continue; if (!inView(g.rx, g.ry, 20)) continue; const x = g.rx - camX, y = g.ry - camY; sc.globalAlpha = 0.85; R(sc, x, y, g.rw, g.rh, '#120824'); for (let j = 0; j < g.rh; j += 2) { const wob = Math.sin(t * 3 + j * 0.5 + g.x) * 3; R(sc, x + 8 + wob, y + j, 2, 2, j % 4 ? '#7a4cff' : '#2a1458'); R(sc, x + 3 - wob * 0.5, y + j, 1, 2, '#9a6aff'); } R(sc, x, y, 2, g.rh, '#3a2070'); R(sc, x + g.rw - 2, y, 2, g.rh, '#3a2070'); sc.globalAlpha = 1; }
    for (const g of w.ghosts) { if (!inView(g.rx, g.ry, 20)) continue; const v = clamp(g.vis / 1.2, 0, 1); const x = g.rx - camX, y = g.ry - camY; const a = Math.max(v, 0.1 + 0.06 * Math.sin(t * 2 + g.x)); sc.globalAlpha = a; R(sc, x, y, g.rw, 4, '#1d6a6a'); R(sc, x, y, g.rw, 1, '#c8fff0'); R(sc, x + 1, y + 1, g.rw - 2, 2, '#52e0d0'); for (let i = 3; i < g.rw - 3; i += 6) R(sc, x + i, y + 3, 1, 1 + (i % 4), '#9afff0'); if (v > 0.2) for (let i = 0; i < 3; i++) R(sc, x + ((t * 20 + i * 17 + g.x * 3) % g.rw) | 0, y - 2 - (t * 10 + i * 5) % 6 | 0, 1, 1, '#e8fff8'); sc.globalAlpha = 1; }
    for (const s of w.shards) { if (s.got || !inView(s.x * TS, s.y * TS, 20)) continue; const x = Math.round(s.x * TS + 8 - camX), y = Math.round(s.y * TS + 8 - camY + Math.sin(t * 2.4 + s.ph) * 2); R(sc, x - 1, y - 4, 2, 8, '#ffd23f'); R(sc, x - 3, y - 2, 6, 4, '#ffd23f'); R(sc, x - 1, y - 3, 2, 6, '#fff6c8'); R(sc, x - 2, y - 1, 4, 2, '#fff6c8'); if (Math.sin(t * 5 + s.ph) > 0.8) { R(sc, x + 3, y - 4, 1, 3, '#fff'); R(sc, x + 2, y - 3, 3, 1, '#fff'); } }
    for (const r of w.relics) { if (r.got || !inView(r.x * TS, r.y * TS, 20)) continue; const x = Math.round(r.x * TS + 8 - camX), y = Math.round(r.y * TS + 6 - camY + Math.sin(t * 2) * 2); R(sc, x - 4, y - 5, 8, 10, '#1a1030'); R(sc, x - 3, y - 4, 6, 8, '#6a4ad0'); R(sc, x - 2, y - 3, 4, 6, '#c8a8ff'); R(sc, x - 1, y - 2, 2, 4, '#fff'); for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; R(sc, x + Math.round(Math.cos(a) * 8), y + Math.round(Math.sin(a) * 6), 1, 1, '#e8d8ff'); } }
    if (w.exit) { // soft beams of light pouring down from the opening
      const e = w.exit; const cx = e.x * TS + 8 - camX, top = (e.y - 4) * TS - camY;
      if (cx > -120 && cx < this.VW + 120 && top < this.VH + 40) {
        sc.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) { const bx = cx - 60 + i * 20 + Math.sin(t * 0.7 + i * 1.7) * 4, wdt = 8 + (i % 3) * 5, a = 0.10 + 0.05 * Math.sin(t * 1.3 + i);
          const g = sc.createLinearGradient(0, top, 0, top + 150); g.addColorStop(0, `rgba(255,240,250,${a + 0.15})`); g.addColorStop(1, 'rgba(255,200,235,0)'); sc.fillStyle = g;
          sc.beginPath(); sc.moveTo(bx, top); sc.lineTo(bx + wdt, top); sc.lineTo(bx + wdt * 2.2 + (i - 3) * 6, top + 150); sc.lineTo(bx - wdt * 0.6 + (i - 3) * 6, top + 150); sc.closePath(); sc.fill(); }
        sc.globalAlpha = 0.6; sc.drawImage(lightSprite('#fff0fa', true), cx - 70, top - 40, 140, 100); sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
      }
    }
  }
  drawChars(sc, camX, camY, t) {
    const w = this.world;
    const order = [w.p, w.a];
    for (const c of order) {
      const fx = c.x + c.w / 2 - camX, fy = c.y + c.h - camY;
      const o = c === w.sol ? w.umbra : w.sol;
      if (c.ground && Math.abs(c.vx) < 5 && !c.dead && !c.cmd?.mx && Math.abs(w.cx(o) - w.cx(c)) < 90 && Math.abs(w.cx(o) - w.cx(c)) > 3) c.face = Math.sign(w.cx(o) - w.cx(c));
      let pose = poseFor(c, t, w); if (c.emoteKind) pose = this.emotePose(c, pose, t);
      if (c.anim === 'idle' && c.animT > 6 && !c.emoteKind) { pose.sy = 0.86; pose.sx = 1.1; pose.armL = pose.armR = -1; if (Math.sin(t * 0.9 + (c.id === 'sol' ? 0 : 2)) > 0.6) pose.eyes = 'closed'; }
      // shadow blob
      if (c.ground && !c.dead) { sc.globalAlpha = 0.28; R(sc, fx - 4, fy - 1, 8, 2, '#000'); sc.globalAlpha = 1; }
      if (!c.dead) { sc.globalCompositeOperation = 'lighter'; sc.globalAlpha = c.id === 'sol' ? 0.30 : 0.22; const hs = lightSprite(c.id === 'sol' ? '#ffe2a0' : '#8d6cff', true); const hr = c.id === 'sol' ? 17 : 13; sc.drawImage(hs, fx - hr, fy - 6 - hr, hr * 2, hr * 2); sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over'; }
      drawCreature(sc, c.id, fx, fy, c.face || 1, pose, t + (c.id === 'umbra' ? 0.6 : 0));
      if (!c.dead) { // orbiting motes: warm fireflies around Sol, dark wisps around Umbra
        const n = c.id === 'sol' ? 3 : 2; for (let i = 0; i < n; i++) { const a = t * (c.id === 'sol' ? 1.6 : 1.1) + i * (6.283 / n) + (c.id === 'sol' ? 0 : 1.3); const rx = Math.round(fx + Math.cos(a) * (c.id === 'sol' ? 11 : 9)), ry = Math.round(fy - 7 + Math.sin(a * 1.3) * 7);
          R(sc, rx, ry, 1, 1, c.id === 'sol' ? '#fff2b0' : '#b99cff'); if (c.id === 'sol') { sc.globalAlpha = 0.4; R(sc, rx - 1, ry, 3, 1, '#ffd060'); R(sc, rx, ry - 1, 1, 3, '#ffd060'); sc.globalAlpha = 1; } } }
      if (c === w.a && !c.dead && w.respawnT <= 0 && this.state === 'play') { // active marker
        const col = c.id === 'sol' ? '#ffe9a0' : '#b99cff'; const by = Math.round(fy - 26 + Math.sin(t * 4) * 1.5); R(sc, Math.round(fx) - 2, by, 5, 1, col); R(sc, Math.round(fx) - 1, by + 1, 3, 1, col); R(sc, Math.round(fx), by + 2, 1, 1, col);
      }
    }
  }
  emotePose(c, pose, t) {
    const k = c.emoteKind;
    if (k === 'hug') { pose.armL = pose.armR = 1.1; pose.eyes = 'closed'; pose.sx = 1.05; pose.bob = 0; }
    else if (k === 'joy') { pose.eyes = 'happy'; pose.armL = pose.armR = 1.3; pose.bob = -Math.abs(Math.round(Math.sin(t * 12) * 2)); }
    else if (k === 'worry') { pose.eyes = 'open'; pose.armL = pose.armR = 0.2; pose.bob = Math.round(Math.sin(t * 40) * 0.6); }
    else if (k === 'sit') { pose.sy = 0.85; pose.sx = 1.1; pose.eyes = 'closed'; }
    else if (k === 'look') { pose.eyes = 'open'; }
    return pose;
  }
}
