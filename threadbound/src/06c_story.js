// THREADBOUND — «Нить между нами»: data-driven story engine
// New chapters = add an entry to STORY_DATA.chapters (beats + memories). The engine below needs no changes.
const STORY_DATA = {
  title: 'Нить между нами',
  secret: 'Sol и Umbra — две половины древнего Сердца мира. Оно раскололось в миг катастрофы «Тишина»: Sol сохранил свет, Umbra — память и тьму. Их разделили, чтобы спасти мир.',
  memories: {
    m1: { chapter: 1, title: 'Тёплое', scene: 'heart', line: 'Когда-то у мира было сердце. Оно было тёплым.' },
    m2: { chapter: 1, title: 'Дом', scene: 'village', line: 'Окна гасли одно за другим. Потом пришла Тишина.' },
    m3: { chapter: 1, title: 'Нить', scene: 'thread', line: 'Кто-то держал другой конец нити. Кто-то не отпускал.' },
    // chapters 2–5 (planned): m4..m12 — forest memories, the truth about the Heart, the city, the Source
  },
  chapters: [
    {
      id: 1, name: 'Забытая шахта', sub: 'Пробуждение', biome: 'cave', mechanic: 'Нить: якорь, подтягивание, плиты и рычаги, свет Соли, тень Умбры',
      relics: { r1: 'm1', r2: 'm2', r3: 'm3' },
      beats: [
        { id: 'intro', on: { type: 'begin' }, steps: [
          { a: 'wait', dur: 0.9 }, { a: 'card', title: 'ГЛАВА I', sub: 'Забытая шахта', dur: 3.6 }, { a: 'sub', text: 'Тишина.', dur: 2.4 },
          { a: 'wait', dur: 2.3 }, { a: 'sub', text: 'Что-то тёплое тянется между нами.', dur: 3 }, { a: 'wait', dur: 1.2 },
          { a: 'bubble', who: 'sol', icon: '!', dur: 1.4 }, { a: 'wait', dur: 0.9 }, { a: 'bubble', who: 'umbra', icon: '?', dur: 1.4 }, { a: 'emote', who: 'umbra', kind: 'worry', dur: 1.6 }, { a: 'wait', dur: 1.5 },
          { a: 'hug', dur: 1.5 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.4 },
          { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.4 }, { a: 'sub', text: 'Свет. Где-то наверху.', dur: 3 }, { a: 'zoom', z: 1 },
        ] },
        { id: 'spikes', on: { zone: [17, 140, 22, 149] }, steps: [{ a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.6 }, { a: 'emote', who: 'umbra', kind: 'worry', dur: 1.2 }, { a: 'wait', dur: 0.8 }, { a: 'bubble', who: 'sol', icon: '!', dur: 1.2 }] },
        { id: 'firstDeath', on: { type: 'respawn' }, steps: [{ a: 'wait', dur: 0.4 }, { a: 'emote', who: 'both', kind: 'worry', dur: 1 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.4 }, { a: 'sub', text: 'Ещё раз. Вместе.', dur: 2.6 }] },
        { id: 'firstRescue', on: { type: 'rescue' }, steps: [{ a: 'wait', dur: 0.5 }, { a: 'sub', text: 'Я держу тебя.', dur: 2.6 }] },
        { id: 'cp1', on: { type: 'checkpoint', id: 1 }, steps: [{ a: 'emote', who: 'both', kind: 'joy', dur: 0.9 }, { a: 'sub', text: 'Огонь. Он помнит, что такое тепло.', dur: 3.2 }] },
        { id: 'haul', on: { cond: 'haulDone' }, steps: [
          { a: 'emote', who: 'umbra', kind: 'joy', dur: 0.8 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.6 }, { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.6 }, { a: 'sub', text: 'Нить держит. Даже когда страшно.', dur: 3.4 } ] },
        { id: 'door', on: { type: 'lever', ch: 'door4' }, steps: [{ a: 'sub', text: 'Один держит. Другой идёт вперёд.', dur: 3 }] },
        { id: 'lamps6', on: { cond: 'lamps6' }, steps: [
          { a: 'boost', v: 0.9, dur: 3.5 }, { a: 'emote', who: 'both', kind: 'joy', dur: 1.2 }, { a: 'sub', text: 'Огни помнят друг друга.', dur: 3.2 } ] },
        { id: 'shade', on: { cond: 'shadeFirst' }, steps: [{ a: 'bubble', who: 'sol', icon: 'sweat', dur: 1.6 }, { a: 'sub', text: 'Умбра не боится темноты. Она — из неё.', dur: 3.6 }] },
        { id: 'lift', on: { cond: 'liftRide' }, steps: [
          { a: 'emote', who: 'both', kind: 'sit', dur: 3.4 }, { a: 'bubble', who: 'umbra', icon: 'dots', dur: 2 }, { a: 'bubble', who: 'sol', icon: 'note', dur: 2.4 },
          { a: 'sub', text: 'Они молчат. Но нить дрожит в такт двум сердцам.', dur: 4 } ] },
        { id: 'lamps9', on: { cond: 'lamps9' }, steps: [
          { a: 'lock', dur: 3.4 }, { a: 'zoom', z: 1.25 }, { a: 'boost', v: 1.4, dur: 4 }, { a: 'emote', who: 'both', kind: 'look', dur: 2 },
          { a: 'sub', text: 'Дверь света открылась.', dur: 3 }, { a: 'wait', dur: 2.6 }, { a: 'sub', text: 'Свет зовёт выше.', dur: 3 }, { a: 'zoom', z: 1 } ] },
        { id: 'win', on: { type: 'win' }, steps: [
          { a: 'sub', text: 'Мы шли за светом — и нашли друг друга.', dur: 4 }, { a: 'hug', dur: 2.6 }, { a: 'card', title: 'КОНЕЦ ГЛАВЫ I · ДАЛЕЕ', sub: 'Лес, который помнит', dur: 4.2, tail: 'Глава II — скоро' } ] },
      ],
    },
    { id: 2, name: 'Лес, который помнит', sub: 'Первые воспоминания', biome: 'forest', planned: true, mechanic: 'Живые платформы и грибы-трамплины; нить как мост между деревьями', climax: 'Дерево-архив', emotion: 'Первое объятие, которое они помнят', next: 3 },
    { id: 3, name: 'Замёрзшее небо', sub: 'Правда', biome: 'sky', planned: true, mechanic: 'Лёд, ветер и скольжение; нить как якорь против бури', climax: 'Ледяной алтарь: Сердце было одним', emotion: 'Umbra узнаёт, что хранит память, а не тьму', next: 4 },
    { id: 4, name: 'Город над облаками', sub: 'Происхождение', biome: 'city', planned: true, mechanic: 'Механизмы, движущиеся платформы, синхронные плиты', climax: 'Зал Раскола', emotion: 'Sol видит, как их разделили — добровольно', next: 5 },
    { id: 5, name: 'Источник', sub: 'Выбор', biome: 'source', planned: true, mechanic: 'Смена гравитации; нить становится частью головоломок', climax: 'Выбор: объединить, разделить или помнить', emotion: 'Финал', next: null },
  ],
  endings: {
    merge: { name: 'Одно сердце', scene: 'merge', pages: ['Свет и память стали одним.', 'Сердце мира забилось вновь — и мир проснулся.', 'Где-то в нём двое, которых больше нет, и один, кто помнит их всех.'] },
    separate: { name: 'Два пути', scene: 'two', pages: ['Они остались двумя.', 'Нить натянулась до самого горизонта — и не порвалась.', 'Мир ещё молчит. Но теперь у него есть двое, которые ищут.'] },
    true: { name: 'Нить между нами', scene: 'two', needAll: true, pages: ['Они вспомнили всё.', 'Сердце не раскололось — оно выбрало стать двумя, чтобы никогда не остаться одному.', 'Нить — не цепь. Нить — это «мы».', 'Свет и память вернулись. И остались двое.'] },
  },
};

// Chapters register extra memory vignettes here: MEMORY_SCENES.key = (c, t, h) => {...} drawn on a 192x108 canvas (h = {P(x,y,w,h,col), circ(cx,cy,r,col), glow(x,y,r,col,a), cre(id,x,y,face,armAnim), ground()})
const MEMORY_SCENES = {};
const COND = {
  haulDone(s, w) { return s.g._haul > 40 && !w.reeling && w.umbra.ground && w.sol.ground && Math.abs(w.cx(w.sol) - w.cx(w.umbra)) < 40; },
  lamps6(s, w) { return w.lanterns.filter((l) => l.ch === 'lamps6').every((l) => l.lit); },
  lamps9(s, w) { return w.lanterns.filter((l) => l.ch === 'lamps9').every((l) => l.lit); },
  shadeFirst(s, w) { return w.umbra.shade > 0 && w.gates.some((g) => s.g._overlapG(w.umbra, g)); },
  liftRide(s, w) { const l = w.lifts[0]; return l && l._mv && l.py < l.oy - 40 && w.sol.ground && w.umbra.ground && w.sol.gref === l && w.umbra.gref === l; },
};

class Story {
  constructor(g) { this.g = g; this.cards = []; this.seq = null; this.pending = []; this.boost = { v: 0, t: 0, d: 1 }; this.ov = null; this.hug = null; this.done = new Set(); }
  get flags() { return this.g.storyFlags; }
  reset(world) { this.w = world; this.cards = []; this.seq = null; this.pending = []; this.hug = null; this.ov = null; this.boost = { v: 0, t: 0, d: 1 }; this.done = new Set(Object.keys(this.flags.beats || {})); this.w.script = null; }
  begin(intro) { this.flags.beats = this.flags.beats || {}; const id = (this.g.chapter || 1) === 1 ? 'intro' : 'intro' + this.g.chapter; if (intro) { this.done.delete(id); this.start(id); } }
  beat(id) { for (const c of STORY_DATA.chapters) if (c.beats) { const b = c.beats.find((x) => x.id === id); if (b) return b; } return null; }
  curBeats() { const c = STORY_DATA.chapters[(this.g.chapter || 1) - 1]; return (c && c.beats) || []; }
  start(id) { const b = this.beat(id); if (!b || this.done.has(id)) return; this.done.add(id); this.flags.beats = this.flags.beats || {}; this.flags.beats[id] = 1; this.pending.push({ steps: b.steps, i: 0, wait: 0, id }); }
  onEvent(e) {
    for (const b of this.curBeats()) {
      if (this.done.has(b.id) || !b.on || !b.on.type || b.on.type !== e.type) continue;
      if (b.on.id !== undefined && b.on.id !== e.id) continue; if (b.on.ch && b.on.ch !== e.ch) continue;
      this.start(b.id);
    }
    if (e.type === 'relic') this.collectMemory(e);
    if (e.type === 'shard' && this.w && Math.random() < 0.6) { const o = this.w.p; o.emoteKind = 'joy'; o.emoteT = 0.6; }
  }
  collectMemory(e) {
    const ch = STORY_DATA.chapters[(this.g.chapter || 1) - 1]; const mid = ch.relics && ch.relics[e.id]; if (!mid) return;
    this.flags.mem = this.flags.mem || {}; if (this.flags.mem[mid]) return; this.flags.mem[mid] = 1;
    const after = (ch.after && ch.after[mid]) || { m1: [{ a: 'emote', who: 'both', kind: 'look', dur: 1.4 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }],
      m2: [{ a: 'emote', who: 'umbra', kind: 'worry', dur: 1.4 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.4 }, { a: 'wait', dur: 0.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }],
      m3: [{ a: 'hug', dur: 1.8 }, { a: 'sub', text: 'Может, это были мы?', dur: 3 }] }[mid] || [];
    this.pending.unshift({ steps: [{ a: 'wait', dur: 0.6 }, { a: 'memory', id: mid }, { a: 'wait', dur: 0.4 }].concat(after), i: 0, wait: 0, id: 'mem_' + mid });
  }
  update(dt) {
    const w = this.w, g = this.g; if (!w) return;
    // fire condition & zone beats
    for (const b of this.curBeats()) {
      if (this.done.has(b.id) || !b.on) continue;
      if (b.on.cond && COND[b.on.cond] && COND[b.on.cond](this, w)) this.start(b.id);
      if (b.on.zone) { const z = b.on.zone, tx = w.cx(w.a) / TS, ty = w.cy(w.a) / TS; if (tx >= z[0] && tx <= z[2] + 1 && ty >= z[1] && ty <= z[3] + 1) this.start(b.id); }
    }
    // sequence runner
    if (!this.seq && this.pending.length) this.seq = this.pending.shift();
    const s = this.seq;
    if (s) {
      s.wait -= dt;
      let guard = 0;
      while (s && s.wait <= 0 && guard++ < 30) {
        if (this.hug) { s.wait = 0.05; break; }
        if (g.state === 'story') { s.wait = 0.1; break; }
        const st = s.steps[s.i]; if (!st) { this.seq = null; break; }
        s.i++; s.wait = this.exec(st) || 0;
        if (s.i >= s.steps.length && s.wait <= 0 && !this.hug) { this.seq = null; break; }
      }
    }
    if (this.hug) this.updateHug(dt);
    // ambient reactions: the waiting partner gets lonely
    this._lonely = (this._lonely || 0) + dt;
    if (!w.follow && this._lonely > 9 && !this.hug) { const d = Math.abs(w.cx(w.a) - w.cx(w.p)) + Math.abs(w.cy(w.a) - w.cy(w.p)); if (d > 64) { g.bubbles.push({ who: w.p.id, icon: 'dots', t: 0, dur: 1.8 }); } this._lonely = 0; }
    // boost envelope
    if (this.boost.t > 0) this.boost.t -= dt;
    for (const c of this.cards) c.t += dt; this.cards = this.cards.filter((c) => c.t < c.dur);
    // emote timers
    for (const c of w.chars) { if (c.emoteT > 0) { c.emoteT -= dt; if (c.emoteT <= 0) c.emoteKind = null; } }
  }
  exec(st) {
    const g = this.g, w = this.w; const who = (k) => (k === 'both' ? [w.sol, w.umbra] : [w[k]]);
    switch (st.a) {
      case 'wait': return st.dur;
      case 'sub': g.subs.push({ text: st.text, t: 0, dur: st.dur || 3, col: st.col }); return st.wait || 0;
      case 'bubble': g.bubbles.push({ who: st.who, icon: st.icon, t: 0, dur: st.dur || 1.5 }); g.voice(st.who, { '!': 'gasp', '?': 'think', heart: 'hug', spark: 'wow', sweat: 'worry', dots: 'hum', note: 'hum', up: 'joy' }[st.icon] || 'joy', { vol: 0.8 }); return 0;
      case 'emote': who(st.who).forEach((c) => { g.voice(c.id, { joy: 'giggle', worry: 'worry', hug: 'hug', sit: 'yawn', look: 'think' }[st.kind] || 'joy', { vol: 0.75 }); c.emoteKind = st.kind; c.emoteT = st.dur; if (st.kind === 'joy') this.g.parts.burst(w.cx(c), c.y - 4, 6, '#ffe9a0', 40, 0.8, -20, true); }); return 0;
      case 'lock': g.lock = Math.max(g.lock, st.dur); return 0;
      case 'zoom': g.camZoomT = st.z; return 0;
      case 'boost': this.boost = { v: st.v, t: st.dur, d: st.dur }; return 0;
      case 'card': this.cards.push({ title: st.title, sub: st.sub, tail: st.tail, t: 0, dur: st.dur || 3.5 }); return 0;
      case 'hug': {
        // only walk together when it is safe and close; otherwise just share a warm look
        const near = Math.abs(w.cx(w.sol) - w.cx(w.umbra)) < 56 && Math.abs((w.sol.y + w.sol.h) - (w.umbra.y + w.umbra.h)) < 6 && w.sol.ground && w.umbra.ground;
        if (!near) { g.bubbles.push({ who: 'sol', icon: 'heart', t: 0, dur: 1.6 }); g.bubbles.push({ who: 'umbra', icon: 'heart', t: 0, dur: 1.6 }); return 1.2; }
        this.hug = { t: 0, phase: 0, dur: st.dur || 2.4, heart: 0, prevFollow: w.follow }; g.lock = Math.max(g.lock, 8); return 0;
      }
      case 'memory': this.openMemory(st.id); return 0;
    }
    return 0;
  }
  ambientBoost() { const b = this.boost; if (b.t <= 0) return 0; const k = Math.min(1, b.t / Math.max(0.01, b.d)); return b.v * Math.sin(k * Math.PI) * 0.8; }
  // ───────── hug: the two walk to each other and embrace ─────────
  updateHug(dt) {
    const w = this.w, h = this.hug, a = w.a, p = w.p; h.t += dt; this.g.lock = Math.max(this.g.lock, 1);
    const dx = w.cx(p) - w.cx(a);
    if (h.phase === 0) {
      w.follow = false; w.script = { [a.id]: { mx: Math.abs(dx) > 13 ? sgn(dx) * 0.6 : 0 }, [p.id]: { mx: Math.abs(dx) > 26 ? -sgn(dx) * 0.6 : 0 } };
      if (Math.abs(dx) <= 14 || h.t > 2.2) { h.phase = 1; h.t = 0; w.script = { [a.id]: { mx: 0 }, [p.id]: { mx: 0 } }; a.face = sgn(dx) || 1; p.face = -a.face; [a, p].forEach((c) => { c.emoteKind = 'hug'; c.emoteT = h.dur + 0.3; }); }
    } else if (h.phase === 1) {
      w.script = { [a.id]: { mx: 0 }, [p.id]: { mx: 0 } };
      h.heart -= dt; if (h.heart <= 0) { h.heart = 0.35; const hx = (w.cx(a) + w.cx(p)) / 2, hy = Math.min(a.y, p.y) - 6; this.g.parts.add({ x: hx + (Math.random() - 0.5) * 8, y: hy, vx: (Math.random() - 0.5) * 8, vy: -16, life: 1.4, col: '#ff6a8a', size: 2, add: true }); this.g.parts.add({ x: hx, y: hy + 2, vx: (Math.random() - 0.5) * 10, vy: -22, life: 1.2, col: '#ffe9a0', size: 1, add: true }); }
      if (h.t === dt || h.t < dt * 1.5) { try { TBAudio.play('checkpoint', { vol: 0.8 }); } catch (e) {} }
      if (h.t >= h.dur) { w.follow = h.prevFollow !== false; this.hug = null; w.script = null; this.g.lock = Math.min(this.g.lock, 0.2); }
    }
  }
  // ───────── memory vignettes ─────────
  openMemory(id, fromAlbum) {
    const m = STORY_DATA.memories[id]; if (!m) return;
    this.ov = { kind: 'memory', id, m, t: 0, fromAlbum: !!fromAlbum }; this.g.setState('story'); this.g.persist();
    try { TBAudio.play('relic'); TBAudio.setIntensity(0.1); } catch (e) {}
  }
  updateOverlay(dt, first) {
    const o = this.ov; if (!o) { this.g.setState('play'); return; }
    o.t += dt;
    if (o.kind === 'memory') { if ((first && this.g.inpF && this.g.inpF.anyTapPressed && o.t > 2.4) || o.t > 16) this.closeOverlay(); }
    else if (o.kind === 'epilogue') { if (first && this.g.inpF && this.g.inpF.anyTapPressed && o.t > 1.2) { o.page++; o.t = 0; if (o.page >= o.pages.length) { if (o.key === 'true') this.g.unlock('trueend'); this.g.storyFlags.ending = o.key; this.g.persist(); this.ov = { kind: 'credits', t: 0 }; } } }
    else if (o.kind === 'credits') { if (o.t > 95 || (first && this.g.inpF && this.g.inpF.anyTapPressed && o.t > 3)) { this.ov = null; this.g.toMenu(); } }
  }
  closeOverlay() { const fa = this.ov && this.ov.fromAlbum; this.ov = null; if (fa) { this.g.setState('album'); return; } this.g.setState('play'); this.g.fadeIn(2); try { TBAudio.setIntensity(0.3); } catch (e) {} }
  onWin() { this.start((this.g.chapter || 1) === 1 ? 'win' : 'win' + this.g.chapter); }
  skipIntro() {
    const w = this.w, g = this.g; if (!this.seq || this.seq.id !== 'intro') return false;
    this.seq = null; this.hug = null; w.script = null; w.follow = true; w.sol.asleep = w.umbra.asleep = 0; w.chars.forEach((c) => { c.emoteKind = null; c.emoteT = 0; });
    g.lock = 0; g.camZoomT = 1; g.subs = [{ text: 'Свет. Где-то наверху.', t: 0, dur: 2.5 }]; this.cards = []; return true;
  }
  // ───────── endings (final chapter; also previewable from the Achievements screen) ─────────
  memoriesFound() { return Object.keys(this.flags.mem || {}).length; }
  allMemories() { return this.memoriesFound() >= Object.keys(STORY_DATA.memories).length; }
  openEndingChoice(preview) { this.ov = { kind: 'choice', t: 0, preview: !!preview }; this.g.setState('story'); }
  playEnding(key) { const e = STORY_DATA.endings[key]; this.ov = { kind: 'epilogue', t: 0, page: 0, pages: e.pages, scene: e.scene, name: e.name, key }; }
  drawCards(h, W, H) {
    const g = this.g; const u = clamp(H / 390, 0.8, 1.25);
    for (const c of this.cards) {
      const a = clamp(Math.min(c.t / 0.8, (c.dur - c.t) / 0.9), 0, 1); h.globalAlpha = a;
      const y = H * 0.4; g.T(c.title, W / 2, y - 34 * u, 15 * u, '#c8b8ff', 'center', 700);
      h.save(); h.font = `800 ${44 * u}px ${UIF}`; h.textAlign = 'center'; h.textBaseline = 'middle'; h.shadowColor = 'rgba(255,170,90,0.7)'; h.shadowBlur = 18; h.fillStyle = '#ffe9b8'; h.fillText(c.sub, W / 2, y + 6 * u); h.restore();
      h.fillStyle = 'rgba(255,214,150,0.6)'; h.fillRect(W / 2 - 60 * u, y + 34 * u, 120 * u, 2); if (c.tail) g.T(c.tail, W / 2, y + 56 * u, 15 * u, '#c8b8ff', 'center', 500);
      h.globalAlpha = 1;
    }
  }
  drawOverlay(h, W, H) {
    const o = this.ov, g = this.g; if (!o) return; const u = clamp(H / 390, 0.8, 1.25);
    if (o.kind === 'credits') {
      h.fillStyle = 'rgba(4,1,10,0.99)'; h.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) { const sx = (i * 137.5) % W, sy = (i * 71 + o.t * (6 + (i % 5) * 3)) % H; h.fillStyle = `rgba(255,240,220,${0.2 + (i % 4) * 0.12})`; h.fillRect(sx, sy, 1 + (i % 3 === 0 ? 1 : 0), 1 + (i % 3 === 0 ? 1 : 0)); }
      const L = [['THREADBOUND', 44, '#ffe3a6'], ['Нить между нами', 18, '#e8d8ff'], ['', 0], ['Идея, мир и характеры', 13, '#9f8ad8'], ['Вы', 20, '#fff2d6'], ['', 0], ['Разработка, графика, сюжет, звук', 13, '#9f8ad8'], ['Claude', 20, '#fff2d6'], ['', 0], ['Музыка', 13, '#9f8ad8'], ['Первые композиции — ElevenLabs Music', 14, '#fff2d6'], ...((window.TBMusic && TBMusic.credits || []).filter(c => c.license).flatMap(c => [[c.title + ' — ' + c.author, 15, '#fff2d6'], ['released under CC-BY 4.0 · scottbuckley.com.au', 11, '#c8b8ff']])), ['Синтезированные эффекты и голоса героев', 14, '#c8b8ff'], ['', 0], ['Герои', 13, '#9f8ad8'], ['Sol — свет', 20, '#ffe9a0'], ['Umbra — память', 20, '#b99cff'], ['', 0], ['Спасибо, что дошли до конца.', 20, '#fff2d6'], ['Нить — не цепь. Нить — это «мы».', 16, '#ffd98a']];
      let y = H + 20 - o.t * 34; for (const [txt, sz, col] of L) { if (txt) g.T(txt, W / 2, y, sz * u, col, 'center', sz > 30 ? 900 : 600); y += (sz || 14) * u + 18 * u; }
      if (o.t > 3) { h.globalAlpha = 0.5 + 0.4 * Math.sin(o.t * 4); g.T('коснись экрана', W / 2, H - 12 * u, 12 * u, '#c8b8ff', 'center', 500); h.globalAlpha = 1; }
      return;
    }
    if (o.kind === 'memory' || o.kind === 'epilogue') {
      const fa = clamp(o.t / 0.8, 0, 1); const sceneKey = o.kind === 'memory' ? o.m.scene : o.scene;
      h.fillStyle = `rgba(4,1,10,${0.99 * fa})`; h.fillRect(0, 0, W, H);
      const bw = Math.min(W * 0.7, H * 1.25), bh = bw * 9 / 16, bx = (W - bw) / 2, by = H * 0.08;
      if (!this.mc) { this.mc = mkCanvas(192, 108); this.mctx = this.mc.getContext('2d'); }
      const mc = this.mctx; mc.clearRect(0, 0, 192, 108); this.scene2(mc, sceneKey, o.kind === 'epilogue' ? o.t + o.page * 3 : o.t);
      h.globalAlpha = fa; h.imageSmoothingEnabled = false; h.drawImage(this.mc, bx, by, bw, bh); h.lineWidth = 3; h.strokeStyle = 'rgba(255,214,150,0.5)'; h.strokeRect(bx, by, bw, bh); h.globalAlpha = 1;
      if (o.kind === 'memory') {
        g.T(`ВОСПОМИНАНИЕ · ${o.m.title.toUpperCase()}`, W / 2, by + bh + 22 * u, 13 * u, '#b9a0ff', 'center', 800);
        const a = clamp((o.t - 1.2) / 1.0, 0, 1); h.globalAlpha = a; g.T(o.m.line, W / 2, by + bh + 52 * u, 19 * u, '#fff2d6', 'center', 600); h.globalAlpha = 1;
        if (o.t > 2.4) { h.globalAlpha = 0.5 + 0.4 * Math.sin(o.t * 4); g.T('коснись экрана', W / 2, H - 10 * u, 12 * u, '#c8b8ff', 'center', 500); h.globalAlpha = 1; }
        g.T(`${this.memoriesFound()} / ${Object.keys(STORY_DATA.memories).length}`, bx + bw - 6, by + 14, 13 * u, '#ffd98a', 'right', 800);
      } else {
        const a = clamp(o.t / 1.2, 0, 1); h.globalAlpha = a; g.T(o.pages[o.page], W / 2, by + bh + 46 * u, 20 * u, '#fff2d6', 'center', 600); h.globalAlpha = 1;
        g.T(o.name, W / 2, by + bh + 80 * u, 14 * u, '#b9a0ff', 'center', 800); if (o.t > 1.2) { h.globalAlpha = 0.5 + 0.4 * Math.sin(o.t * 4); g.T('коснись экрана', W / 2, H - 20 * u, 13 * u, '#c8b8ff', 'center', 500); h.globalAlpha = 1; }
      }
    } else if (o.kind === 'choice') {
      h.fillStyle = 'rgba(4,1,10,0.93)'; h.fillRect(0, 0, W, H); g.T('Сердце мира ждёт', W / 2, H * 0.14, 30 * u, '#ffe3a6', 'center', 800); g.T('Свет и память разделены. Что вы выберете?', W / 2, H * 0.14 + 34 * u, 16 * u, '#e8d8ff', 'center', 500);
      let y = H * 0.34; const bw = Math.min(W - 40, 420 * u), x = W / 2 - bw / 2;
      g.btn('Объединить — мир оживёт, но они станут одним', x, y, bw, 52 * u, () => this.playEnding('merge'), { size: 15 * u }); y += 62 * u;
      g.btn('Остаться двумя — искать другой путь', x, y, bw, 52 * u, () => this.playEnding('separate'), { size: 15 * u }); y += 62 * u;
      if (this.allMemories() || o.preview) g.btn('✦ Вспомнить всё — истинный финал', x, y, bw, 52 * u, () => this.playEnding('true'), { size: 15 * u, stroke: '#ffe9a0', fill: 'rgba(80,50,10,0.8)' }); else g.T('Собери все воспоминания, чтобы открыть третий путь', W / 2, y + 26 * u, 14 * u, '#8a7aa8', 'center', 500);
      g.btn('Назад', W / 2 - 70, H - 56 * u, 140, 38 * u, () => { this.ov = null; g.setState('ach'); }, { size: 16 });
    }
  }
  // tiny pixel scenes (192×108) — drawn with the same creature renderer as the game
  scene2(c, key, t) {
    const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    const circ = (cx, cy, r, col) => { c.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
    const g = c.createLinearGradient(0, 0, 0, 108); g.addColorStop(0, '#0b0620'); g.addColorStop(1, '#1d0c2e'); c.fillStyle = g; c.fillRect(0, 0, 192, 108);
    for (let i = 0; i < 40; i++) { const x = (i * 53) % 192, y = (i * 29) % 70; if ((Math.sin(t * 2 + i) > -0.3)) P(x, y, 1, 1, i % 5 ? '#6a5aa0' : '#fff'); }
    const glow = (x, y, r, col, a) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
    const cre = (id, x, y, face, anim) => drawCreature(c, id, x, y, face, { sx: 1, sy: 1, foot: [0, 0, 0, 0], eyes: 'open', armL: anim || -1, armR: anim || -1 }, t);
    const ground = () => { P(0, 92, 192, 16, '#120818'); P(0, 92, 192, 1, '#3a2450'); };
    if (MEMORY_SCENES[key]) { MEMORY_SCENES[key](c, t, { P, circ, glow, cre, ground }); return; }
    if (key === 'heart') {
      ground(); const r = 13 + Math.sin(t * 2) * 1.2; glow(96, 50, 60, '#ffb347', 0.8); circ(96, 50, r + 2, '#ffb347'); circ(96, 50, r, '#ffe9a0'); circ(96, 50, r - 5, '#fffbe8');
      cre('umbra', 52, 92, 1, 0.9); cre('sol', 140, 92, -1, 0.9); for (let i = 0; i < 12; i++) P(96 + Math.sin(t + i * 2) * 30, 50 - ((t * 14 + i * 9) % 50), 1, 1, '#ffe9a0');
    } else if (key === 'village') {
      for (let i = 0; i < 3; i++) { c.fillStyle = ['#140a22', '#1a0e2c', '#0e0618'][i]; c.beginPath(); c.moveTo(0, 108); for (let x = 0; x <= 192; x += 8) c.lineTo(x, 70 + i * 8 + Math.sin(x * 0.08 + i * 2) * 7); c.lineTo(192, 108); c.fill(); }
      const lit = Math.max(1, 44 - Math.floor(t * 4.2)); for (let i = 0; i < 44; i++) { const x = 12 + (i * 37) % 170, y = 74 + (i * 17) % 28; const on = i < lit; if (on) { P(x, y, 3, 3, '#ffd27a'); P(x - 1, y - 1, 5, 5, 'rgba(255,200,100,0.2)'); } else P(x, y, 3, 3, '#1a1030'); }
      const bm = Math.max(0, 1 - t / 9); glow(96, 30, 50, '#ffe9a0', bm * 0.7); P(95, 0, 2, 74, `rgba(255,233,160,${bm * 0.5})`);
    } else if (key === 'thread') {
      ground(); const k = clamp(t / 5, 0, 1); const ax = 30 + k * 30, bx = 162 - k * 30;
      const steps = 40; for (let i = 0; i <= steps; i++) { const s = i / steps; const x = lerp(ax, bx, s), y = 82 + Math.sin(s * 3.14) * 12 * (1 - k * 0.6) - 2; const a = clamp(t / 2 - s, 0, 1); P(x, y, 2, 2, `rgba(${lerp(255, 150, s) | 0},${lerp(214, 110, s) | 0},255,${a})`); }
      cre('sol', ax, 92, 1, -1); cre('umbra', bx, 92, -1, -1); glow((ax + bx) / 2, 80, 40, '#b39aff', 0.4 * k);
      P(4, 20, 3, 40, `rgba(255,255,255,${0.08 + 0.05 * Math.sin(t * 3)})`); // a hand somewhere out of frame
    } else if (key === 'merge') {
      const k = clamp(t / 5, 0, 1); const x1 = lerp(40, 96, k), x2 = lerp(152, 96, k); const rr_ = 9 + k * 10;
      glow(96, 54, 40 + k * 50, '#ffe9a0', 0.4 + k * 0.5); if (k < 1) { circ(x1, 54, 9, '#ffe9a0'); circ(x2, 54, 9, '#6a4ad0'); } else { circ(96, 54, 20, '#fff4d0'); circ(96, 54, 12, '#fff'); }
      for (let i = 0; i < 20; i++) P(96 + Math.cos(i + t) * (20 + k * 30 + i), 54 + Math.sin(i * 2 + t) * 20, 1, 1, i % 2 ? '#ffe9a0' : '#b9a0ff');
    } else { // 'two'
      ground(); cre('sol', 82, 92, 1, -1); cre('umbra', 110, 92, -1, -1); glow(96, 70, 70, '#b39aff', 0.35); for (let i = 0; i <= 20; i++) { const s = i / 20; P(lerp(84, 108, s), 82 + Math.sin(s * 3.14) * 4, 1, 1, '#ffd98a'); }
    }
  }
}
