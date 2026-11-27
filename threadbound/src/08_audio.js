// ===== 08_audio.js — THREADBOUND procedural audio (pure WebAudio, no assets) =====
// Design notes:
//  * Gain staging: SFX bus 1.0, music bus 0.45 of the slider value, master 0.85 into a gentle compressor.
//  * Every voice goes through per-name rate limiting + per-name voice caps + global caps, and is
//    stopped/disconnected after its own envelope end (V.end).
//  * Bus volumes use cancel + setTargetAtTime (no zipper noise on slider drags) and land on an exact 0.
//  * Only APIs available on old iOS Safari: no cancelAndHoldAtTime; StereoPanner falls back to an
//    equal-power PannerNode; webkitAudioContext supported; 'interrupted' state handled.
const TBAudio = (function () {
  'use strict';
  const SAFE = true; // tools/audio_check.js flips this to surface hidden exceptions
  const W = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
  const AC = W.AudioContext || W.webkitAudioContext;
  const HAS = Object.prototype.hasOwnProperty;
  const vol = { master: 0.8, music: 0.6, sfx: 0.8 };
  const MASTER_LVL = 0.85, MUS_LVL = 0.45, SFX_LVL = 1;
  const EPS = 0.0001;
  const R = Math.random, rr = (a, b) => a + R() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = a => a[(R() * a.length) | 0];
  const guard = fn => { if (!SAFE) return fn(); try { return fn(); } catch (e) { return undefined; } };
  let ctx = null, dead = !AC, master, comp, sfxBus, musBus, sfxRev, musRev, sfxEcho, musEcho, revIn, echoIn, noiseBuf, silentBuf;
  let tenGain, tenOsc, tenOsc2, tenLast = -1;
  let active = 0, musVoices = 0, musicOn = true, paused = false, timer = null, curV = null;
  let biomeName = null, layerFor = null, layer = null, inten = 0, windX = 0, synthMusic = true;

  // per-name limits: minimum seconds between starts, max concurrent voices
  const GAP = { step: 0.06, drip: 0.12, land: 0.15, rope_snap_soft: 0.15, crumble: 0.12, plate: 0.08, lever: 0.1,
    ui: 0.04, ui_ok: 0.06, swap: 0.06, shard: 0.05, jump_sol: 0.08, jump_umbra: 0.08, door: 0.2, lift: 0.3 };
  const CAP = { step: 3, drip: 2, land: 2, rope_snap_soft: 1, crumble: 2, lift: 1, door: 2, wake: 1, win: 1,
    relic: 1, death: 1, respawn: 1, checkpoint: 1, lantern: 2, pulse: 2, shade: 2 };
  const DEF_GAP = 0.03, DEF_CAP = 3, MAX_SFX = 32, MAX_LIGHT = 20, MAX_MUS = 12;
  const LIGHT = { step: 1, drip: 1, rope_snap_soft: 1, ui: 1, swap: 1, land: 1 };
  const lastAt = {}, byName = {};

  const T = () => (ctx ? ctx.currentTime : 0);
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; return o; }
  function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; return b; }
  function setP(p, v, tc) { try { p.setTargetAtTime(v, T(), tc || 0.05); } catch (e) { try { p.value = v; } catch (_) {} } }
  // smooth, restartable move to v; reaches an exact 0 (true silence) instead of an asymptote
  function rampP(p, v, tc) {
    const t = T();
    try {
      p.cancelScheduledValues(t);
      p.setTargetAtTime(v, t, tc);
      if (v <= 0) p.setValueAtTime(0, t + tc * 7);
    } catch (e) { try { p.value = v; } catch (_) {} }
  }
  function kill(nodes) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.stop) { try { n.stop(0); } catch (e) {} }
      try { n.disconnect(); } catch (e) {}
    }
    nodes.length = 0;
  }
  function lfo(rate, depth, param, nodes, t, stopAt) {
    const o = osc('sine', rate), g = gain(depth);
    o.connect(g); g.connect(param); o.start(t); if (stopAt) o.stop(stopAt); nodes.push(o, g); return o;
  }
  function kick() {
    try {
      if (ctx && ctx.resume && ctx.state !== 'running' && ctx.state !== 'closed') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  // old iOS unlock: start a 1-sample silent buffer inside the user gesture (buffer reused)
  function unlock() {
    try {
      if (!silentBuf) silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource(); s.buffer = silentBuf; s.connect(ctx.destination); s.start(0);
      s.onended = () => { try { s.disconnect(); } catch (e) {} };
    } catch (e) {}
  }
  function panNode(x) {
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = x; return p; }
    if (ctx.createPanner) { // iOS < 14.1
      const p = ctx.createPanner(); p.panningModel = 'equalpower';
      if (p.setPosition) p.setPosition(x, 0, 1 - Math.abs(x)); return p;
    }
    return null;
  }

  // ---------- buffers (created once) ----------
  function makeNoise(sec) {
    const sr = ctx.sampleRate, b = ctx.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; last = last * 0.25 + w * 0.75; d[i] = last; }
    return b;
  }
  function makeIR(sec) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, 2.8) * (i < sr * 0.01 ? i / (sr * 0.01) : 1);
    }
    return b;
  }

  // ---------- graph ----------
  function lv() { const m = musicOn ? vol.music * MUS_LVL : 0; return { master: vol.master * MASTER_LVL, mus: m, sfx: vol.sfx * SFX_LVL }; }
  function build() {
    const L0 = lv();
    comp = ctx.createDynamicsCompressor();
    try { comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.3; } catch (e) {}
    master = gain(L0.master); master.connect(comp); comp.connect(ctx.destination);
    sfxBus = gain(L0.sfx); sfxBus.connect(master);
    musBus = gain(L0.mus); musBus.connect(master);
    noiseBuf = makeNoise(2);
    revIn = gain(1);
    try { // one shared convolver for everything
      const cv = ctx.createConvolver(); cv.buffer = makeIR(1.8);
      const ro = gain(0.45); revIn.connect(cv); cv.connect(ro); ro.connect(master);
    } catch (e) {}
    echoIn = gain(1);
    try {
      const d = ctx.createDelay(2); d.delayTime.value = 0.53;
      const lp = filt('lowpass', 1500, 0.5), fb = gain(0.38), eo = gain(0.45);
      echoIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(eo); eo.connect(master);
      const es = gain(0.25); eo.connect(es); es.connect(revIn);
    } catch (e) {}
    sfxRev = gain(L0.sfx); sfxRev.connect(revIn);
    sfxEcho = gain(L0.sfx); sfxEcho.connect(echoIn);
    musRev = gain(L0.mus); musRev.connect(revIn);
    musEcho = gain(L0.mus); musEcho.connect(echoIn);
    // thread tension tone (always running, silent by default)
    try {
      const t = T(), lp = filt('lowpass', 900, 0.5), g2 = gain(0.25), tn = [];
      tenGain = gain(0); tenOsc = osc('triangle', 160); tenOsc2 = osc('sine', 321);
      tenOsc.connect(lp); tenOsc2.connect(g2); g2.connect(lp); lp.connect(tenGain); tenGain.connect(sfxBus);
      tenOsc.start(t); tenOsc2.start(t);
      lfo(5.2, 7, tenOsc.detune, tn, t); lfo(4.3, 5, tenOsc2.detune, tn, t);
    } catch (e) { tenGain = null; }
    unlock();
    timer = setInterval(tick, 250);
    if (biomeName) { layerFor = biomeName; layer = makeLayer(biomeName); }
  }
  function applyVol(tc) {
    if (!ctx) return;
    const L0 = lv();
    rampP(master.gain, L0.master, tc); rampP(sfxBus.gain, L0.sfx, tc); rampP(sfxRev.gain, L0.sfx, tc); rampP(sfxEcho.gain, L0.sfx, tc);
    rampP(musBus.gain, L0.mus, tc); rampP(musRev.gain, L0.mus, tc); rampP(musEcho.gain, L0.mus, tc);
  }
  function onState() {
    if (!ctx) return;
    if (ctx.state === 'running') resync(layer);
    else if (ctx.state === 'interrupted' && !paused) kick(); // iOS phone call / Siri; may need the next gesture
  }

  // ---------- voices ----------
  // L = biome layer for music voices (else sfx). at = absolute start time.
  function voice(o, rev, echo, L, at) {
    const mus = !!L;
    if (mus && musVoices >= MAX_MUS) return null;
    o = o || {};
    const now = T(), t0 = at != null ? Math.max(at, now + 0.005) : now + 0.01;
    const g = gain(clamp(o.vol == null ? 1 : (+o.vol || 0), 0, 1.2));
    const nodes = [g]; let out = g;
    const pn = clamp(+o.pan || 0, -1, 1);
    if (Math.abs(pn) > 0.04) { try { const p = panNode(pn); if (p) { g.connect(p); out = p; nodes.push(p); } } catch (e) { out = g; } }
    out.connect(mus ? L.notes : sfxBus);
    if (rev) { const s = gain(rev); out.connect(s); s.connect(mus ? musRev : sfxRev); nodes.push(s); }
    if (echo) { const s = gain(echo); out.connect(s); s.connect(mus ? musEcho : sfxEcho); nodes.push(s); }
    if (mus) musVoices++; else active++;
    const V = { out: g, nodes, p: o.pitch > 0 ? clamp(+o.pitch, 0.25, 4) : 1, t: t0, end: t0, mus, name: null };
    if (!mus) curV = V;
    return V;
  }
  // free a voice once its last envelope has ended
  function fin(V) {
    const ms = Math.max(60, (V.end - T() + 0.25) * 1000);
    setTimeout(() => { kill(V.nodes); if (V.mus) musVoices--; else active--; if (V.name) byName[V.name]--; }, ms);
  }
  // envelope: 0 -> peak (a) -> hold (h) -> exp decay (d)
  function env(g, t, a, h, d, pk) {
    const p = g.gain; pk = Math.max(pk, 0.001);
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + a);
    if (h) p.setValueAtTime(pk, t + a + h);
    p.exponentialRampToValueAtTime(EPS, t + a + h + d);
    return t + a + h + d;
  }
  function tone(V, o) {
    const t = V.t + (o.at || 0), a = Math.max(0.002, o.a || 0.005), h = o.h || 0, d = o.d || 0.2, pk = Math.min(0.5, o.peak == null ? 0.3 : o.peak);
    const f = Math.max(20, o.f * V.p), os = osc(o.type, f);
    if (o.det) os.detune.value = o.det;
    if (o.f2) { os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * V.p), t + (o.glide || a + h + d)); }
    const g = gain(0); let src = os;
    if (o.lp) {
      const fl = filt('lowpass', o.lp, o.q); os.connect(fl); src = fl; V.nodes.push(fl);
      if (o.lp2) { fl.frequency.setValueAtTime(o.lp, t); fl.frequency.exponentialRampToValueAtTime(o.lp2, t + (o.lpT || a)); }
    }
    src.connect(g); g.connect(V.out);
    const end = env(g, t, a, h, d, pk);
    if (o.vib) lfo(o.vib[0], o.vib[1], os.detune, V.nodes, t, end + 0.05);
    os.start(t); os.stop(end + 0.05);
    V.nodes.push(os, g); V.end = Math.max(V.end, end + 0.05);
  }
  function noise(V, o) {
    const t = V.t + (o.at || 0), a = Math.max(0.002, o.a || 0.005), h = o.h || 0, d = o.d || 0.2, pk = Math.min(0.5, o.peak == null ? 0.3 : o.peak);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = clamp(o.f * V.p, 20, 18000), fl = filt(o.type || 'lowpass', f, o.q);
    if (o.f2) { fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(clamp(o.f2 * V.p, 20, 18000), t + a + h + d); }
    const g = gain(0); s.connect(fl); let last = fl;
    const end = env(g, t, a, h, d, pk);
    if (o.am) { const ag = gain(1 - o.am[1]); fl.connect(ag); last = ag; V.nodes.push(ag); lfo(o.am[0], o.am[1], ag.gain, V.nodes, t, end + 0.05); }
    last.connect(g); g.connect(V.out);
    s.start(t, R() * 1.5); s.stop(end + 0.05);
    V.nodes.push(s, fl, g); V.end = Math.max(V.end, end + 0.05);
  }
  function bell(V, f, at, d, pk, warm) {
    tone(V, { f, at, a: warm ? 0.006 : 0.003, d, peak: pk });
    tone(V, { f: f * (warm ? 2 : 2.76), at, a: 0.003, d: d * 0.4, peak: pk * (warm ? 0.2 : 0.28) });
    if (!warm) tone(V, { f: f * 5.4, at, a: 0.002, d: d * 0.2, peak: pk * 0.08 });
  }
  function drop(V, k) {
    const f = rr(1450, 1900);
    tone(V, { f, f2: f * rr(0.28, 0.36), glide: rr(0.04, 0.07), a: 0.002, d: rr(0.08, 0.13), peak: 0.08 * k });
    if (R() < 0.6) tone(V, { f: f * 1.55, f2: f * 0.7, glide: 0.04, a: 0.002, d: 0.04, peak: 0.018 * k });
  }

  // ---------- SFX (each returns nothing; the voice is tracked via curV) ----------
  const SFX = {
    step(o) { const V = voice(o, 0.04); V.p *= rr(0.88, 1.14); const k = rr(0.7, 1);
      noise(V, { type: R() < 0.5 ? 'lowpass' : 'bandpass', f: rr(450, 900), q: rr(0.6, 1.3), a: 0.003, d: rr(0.035, 0.065), peak: 0.09 * k });
      tone(V, { f: rr(82, 105), f2: rr(50, 62), a: 0.003, d: rr(0.04, 0.07), peak: 0.06 * k }); },
    jump_sol(o) { const V = voice(o, 0.12); V.p *= rr(0.96, 1.05);
      tone(V, { f: 520, f2: 980, glide: 0.12, a: 0.008, d: 0.16, peak: 0.12 });
      tone(V, { type: 'triangle', f: 1040, f2: 1760, glide: 0.1, a: 0.005, d: 0.1, peak: 0.03 });
      noise(V, { type: 'highpass', f: 3000, a: 0.01, d: 0.08, peak: 0.03 }); },
    jump_umbra(o) { const V = voice(o, 0.08); V.p *= rr(0.96, 1.05);
      tone(V, { type: 'triangle', f: 200, f2: 330, glide: 0.14, a: 0.012, d: 0.16, peak: 0.15, lp: 900 });
      noise(V, { type: 'lowpass', f: 900, f2: 400, a: 0.02, d: 0.12, peak: 0.05 }); },
    land(o) { const V = voice(o, 0.05); V.p *= rr(0.9, 1.1);
      noise(V, { type: 'lowpass', f: rr(320, 440), a: 0.003, d: rr(0.09, 0.13), peak: 0.17 });
      tone(V, { f: rr(105, 125), f2: 48, a: 0.003, d: 0.13, peak: 0.15 }); },
    pulse(o) { const V = voice(o, 0.4);
      tone(V, { f: 660, f2: 1320, glide: 0.25, a: 0.02, h: 0.05, d: 0.5, peak: 0.11 });
      tone(V, { type: 'triangle', f: 990, f2: 1980, glide: 0.25, a: 0.03, d: 0.4, peak: 0.03, lp: 3000 });
      [1760, 2217.5, 2637, 3520].forEach((f, i) => tone(V, { f, at: 0.08 + i * 0.06, a: 0.005, d: 0.6, peak: 0.028 })); },
    shade(o) { const V = voice(o, 0.3);
      noise(V, { type: 'bandpass', f: 1400, f2: 260, q: 1.2, a: 0.08, d: 0.5, peak: 0.16 });
      tone(V, { type: 'sawtooth', f: 82, f2: 70, a: 0.08, d: 0.55, peak: 0.06, lp: 320 });
      tone(V, { type: 'sawtooth', f: 83.6, f2: 69, a: 0.1, d: 0.55, peak: 0.05, lp: 280 }); },
    lever(o) { const V = voice(o, 0.08);
      noise(V, { type: 'bandpass', f: 450, q: 2, a: 0.003, d: 0.07, peak: 0.22 });
      tone(V, { type: 'triangle', f: 150, f2: 85, a: 0.003, d: 0.09, peak: 0.16 });
      noise(V, { type: 'highpass', f: 4000, at: 0.08, a: 0.002, d: 0.02, peak: 0.06 });
      tone(V, { f: 3100, at: 0.08, a: 0.002, d: 0.09, peak: 0.035 }); },
    plate(o) { const V = voice(o, 0.05);
      noise(V, { type: 'bandpass', f: 1300, q: 3, a: 0.002, d: 0.04, peak: 0.2 });
      tone(V, { type: 'triangle', f: 190, f2: 120, a: 0.003, d: 0.09, peak: 0.14 }); },
    door(o) { const V = voice(o, 0.15);
      noise(V, { type: 'lowpass', f: 320, q: 1.5, a: 0.08, h: 0.5, d: 0.22, peak: 0.22, am: [17, 0.4] });
      tone(V, { type: 'sawtooth', f: 46, f2: 40, a: 0.1, h: 0.5, d: 0.25, peak: 0.07, lp: 160 });
      noise(V, { type: 'bandpass', f: 130, at: 0.8, a: 0.006, d: 0.15, peak: 0.24 }); },
    lantern(o) { const V = voice(o, 0.3);
      noise(V, { type: 'bandpass', f: 300, f2: 2200, q: 0.9, a: 0.12, d: 0.35, peak: 0.14 });
      noise(V, { type: 'lowpass', f: 600, a: 0.05, d: 0.3, peak: 0.06 });
      bell(V, 1568, 0.28, 0.9, 0.06, true); },
    shard(o) { const V = voice(o, 0.35, 0.15);
      [1318.5, 1661.2, 1975.5].forEach((f, i) => bell(V, f, i * 0.075, 0.5, 0.065));
      tone(V, { f: 3951, at: 0.22, a: 0.002, d: 0.3, peak: 0.018 }); },
    // memory found: slow magical swell (A add9 pad opening its filter, then shimmering bells)
    relic(o) { const V = voice(o, 0.5, 0.25);
      [220, 277.18, 329.63, 493.88].forEach((f, i) =>
        tone(V, { type: 'triangle', f, det: i % 2 ? 6 : -6, at: i * 0.1, a: 1.4, h: 0.6, d: 2, peak: 0.04, lp: 400, lp2: 2400, lpT: 1.8 }));
      [1318.5, 1661.2, 1975.5, 2637].forEach((f, i) => bell(V, f, 1.1 + i * 0.22, 1.1, 0.026, true)); },
    // calm warm chime: D5 + A5 warm bells over a soft low D
    checkpoint(o) { const V = voice(o, 0.35, 0.12);
      bell(V, 587.33, 0, 1.4, 0.075, true); bell(V, 880, 0.16, 1.6, 0.06, true);
      tone(V, { type: 'triangle', f: 293.66, a: 0.25, h: 0.2, d: 1.2, peak: 0.03, lp: 900 }); },
    // soft, sad falling minor third, no thump
    death(o) { const V = voice(o, 0.4, 0.12);
      tone(V, { type: 'triangle', f: 392, f2: 262, glide: 0.9, a: 0.04, h: 0.15, d: 0.9, peak: 0.08, lp: 1200 });
      tone(V, { f: 311.13, f2: 196, glide: 0.9, at: 0.1, a: 0.06, h: 0.1, d: 0.9, peak: 0.05 });
      noise(V, { type: 'lowpass', f: 300, f2: 120, a: 0.05, d: 0.4, peak: 0.04 }); },
    respawn(o) { const V = voice(o, 0.4);
      tone(V, { f: 330, f2: 660, glide: 0.5, a: 0.25, h: 0.1, d: 0.5, peak: 0.08 });
      tone(V, { type: 'triangle', f: 495, f2: 990, glide: 0.5, a: 0.3, d: 0.5, peak: 0.03, lp: 2000 });
      bell(V, 1320, 0.45, 0.7, 0.035, true); bell(V, 1980, 0.55, 0.6, 0.02, true); },
    swap(o) { const V = voice(o); tone(V, { f: 880, f2: 1320, glide: 0.05, a: 0.003, d: 0.07, peak: 0.07 }); },
    ui(o) { const V = voice(o); tone(V, { type: 'triangle', f: 1500, a: 0.002, d: 0.03, peak: 0.06 }); },
    ui_ok(o) { const V = voice(o, 0.1);
      tone(V, { f: 880, a: 0.003, d: 0.1, peak: 0.08 }); tone(V, { f: 1318.5, at: 0.08, a: 0.003, d: 0.18, peak: 0.08 }); },
    drip(o) { const V = voice(o, 0.12, 0.3); V.p *= rr(0.8, 1.3); drop(V, rr(0.6, 1)); },
    crumble(o) { const V = voice(o, 0.15);
      noise(V, { type: 'lowpass', f: rr(150, 210), a: 0.03, h: 0.3, d: 0.35, peak: 0.22 });
      for (let i = 0; i < 5; i++) noise(V, { type: 'bandpass', f: rr(800, 2500), q: 3, at: rr(0, 0.45), a: 0.002, d: rr(0.02, 0.06), peak: rr(0.06, 0.13) });
      tone(V, { f: 60, f2: 40, a: 0.02, d: 0.5, peak: 0.09 }); },
    lift(o) { const V = voice(o);
      tone(V, { type: 'sawtooth', f: 58, a: 0.06, h: 0.3, d: 0.2, peak: 0.06, lp: 280, vib: [6, 12] });
      tone(V, { f: 116, a: 0.06, h: 0.3, d: 0.2, peak: 0.05, vib: [6, 10] });
      noise(V, { type: 'bandpass', f: 400, q: 2, a: 0.06, h: 0.3, d: 0.2, peak: 0.03 }); },
    // soft rising swell (A minor add9 opening up)
    wake(o) { const V = voice(o, 0.55, 0.2);
      [220, 261.63, 329.63, 493.88].forEach((f, i) =>
        tone(V, { type: 'triangle', f, det: i % 2 ? 6 : -5, at: i * 0.12, a: 1.4, h: 0.3, d: 1.2, peak: 0.04, lp: 500, lp2: 2600, lpT: 2 }));
      noise(V, { type: 'bandpass', f: 400, f2: 3000, q: 1.5, a: 1.5, d: 0.9, peak: 0.03 });
      bell(V, 1760, 1.9, 1.2, 0.04, true); bell(V, 2637, 2.1, 1, 0.022, true); },
    // short gentle warm resolution (~3 s): G major arpeggio over a soft triad
    win(o) { const V = voice(o, 0.45, 0.18);
      [392, 493.88, 587.33, 783.99].forEach((f, i) => bell(V, f, i * 0.16, 1.4, 0.065, true));
      [196, 246.94, 293.66].forEach((f, i) => tone(V, { type: 'triangle', f, det: i % 2 ? 4 : -4, at: 0.45, a: 0.5, h: 0.7, d: 1.3, peak: 0.035, lp: 1600 }));
      bell(V, 1174.66, 0.8, 1.6, 0.028, true); },
    rope_snap_soft(o) { const V = voice(o, 0.08); V.p *= rr(0.88, 1.15);
      tone(V, { type: 'triangle', f: 320, f2: 290, glide: 0.15, a: 0.003, d: 0.18, peak: 0.1, lp: 2400 });
      tone(V, { f: 640, a: 0.003, d: 0.08, peak: 0.03 });
      noise(V, { type: 'highpass', f: 2500, a: 0.002, d: 0.015, peak: 0.035 }); }
  };

  // ---------- biomes / generative music ----------
  const BIOMES = {
    cave:   { root: 110, oct: 1, scale: [0, 3, 5, 7, 10], drone: [55, 55.35], dType: 'sawtooth', dFT: 'lowpass', dLP: 150, dVol: 0.045,
              air: 0.025, airF: 420, windF: 320, wind: 0.25, timbres: ['soft', 'soft', 'soft', 'triangle'], gap: [4, 9], nv: 0.075, d: [2.5, 4],
              pad: [0, 7, 15], padType: 'triangle', padLP: 480, drips: true },
    forest: { root: 146.83, oct: 1, scale: [0, 2, 4, 6, 7, 9, 11], drone: [73.42, 73.7], dType: 'triangle', dFT: 'lowpass', dLP: 420, dVol: 0.035,
              air: 0.018, airF: 1800, windF: 700, wind: 0.3, timbres: ['shimmer', 'soft', 'sine', 'bell'], gap: [3.5, 8], nv: 0.065, d: [2, 3.5],
              pad: [0, 4, 7, 11], padType: 'triangle', padLP: 900, drips: false },
    sky:    { root: 196, oct: 1, scale: [0, 2, 4, 7, 9], drone: [98, 98.3], dType: 'sine', dFT: 'lowpass', dLP: 600, dVol: 0.03,
              air: 0.025, airF: 3200, windF: 900, wind: 0.9, timbres: ['glass', 'glass', 'sine'], gap: [3.5, 8], nv: 0.055, d: [1.5, 3],
              pad: [0, 7, 14], padType: 'sine', padLP: 1500, drips: false },
    city:   { root: 130.81, oct: 1, scale: [0, 2, 4, 5, 7, 9], drone: [65.41, 65.6], dType: 'triangle', dFT: 'lowpass', dLP: 300, dVol: 0.035,
              air: 0.015, airF: 600, windF: 500, wind: 0.35, timbres: ['gold', 'soft', 'triangle'], gap: [4, 8], nv: 0.06, d: [2.5, 4.5],
              pad: [0, 4, 7, 11], padType: 'triangle', padLP: 800, drips: false, ticks: true },
    source: { root: 164.81, oct: 1, scale: [0, 2, 4, 7, 11], drone: [82.41, 82.9, 123.6], dType: 'sawtooth', dFT: 'bandpass', dLP: 700, dQ: 2, dVol: 0.025,
              air: 0.018, airF: 2400, windF: 600, wind: 0.3, timbres: ['choir', 'soft', 'bell', 'sine'], gap: [4, 8], nv: 0.065, d: [3, 5],
              pad: [0, 7, 11, 16], padType: 'triangle', padLP: 900, drips: false }
  };
  const windTarget = L => L.c.wind * 0.04 + windX * 0.11;

  function makeLayer(name) {
    const c = BIOMES[name], L = { c, name, nodes: [] }, N = L.nodes, t = T();
    try {
      L.out = gain(0); L.out.connect(musBus); L.notes = gain(1); L.notes.connect(L.out); N.push(L.out, L.notes);
      // drone
      const dg = gain(c.dVol), df = filt(c.dFT, c.dLP, c.dQ || 0.8); df.connect(dg); dg.connect(L.out); N.push(dg, df); L.df = df;
      c.drone.forEach((f, i) => { const o = osc(c.dType, f); if (i > 1) { const g = gain(0.35); o.connect(g); g.connect(df); N.push(g); } else o.connect(df); o.start(t); N.push(o); });
      lfo(rr(0.04, 0.07), c.dVol * 0.4, dg.gain, N, t);
      // air + wind share one looping noise source
      const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true; ns.start(t, R()); N.push(ns);
      const af = filt('lowpass', c.airF, 0.7), ag = gain(c.air); ns.connect(af); af.connect(ag); ag.connect(L.out); N.push(af, ag);
      lfo(rr(0.05, 0.09), c.airF * 0.4, af.frequency, N, t);
      const wf = filt('bandpass', c.windF, 0.9), wg = gain(0); ns.connect(wf); wf.connect(wg); wg.connect(L.out); N.push(wf, wg); L.wind = wg;
      lfo(rr(0.08, 0.14), c.windF * 0.4, wf.frequency, N, t);
      setP(wg.gain, windTarget(L), 1);
      // crossfade in (linear, 2.5 s)
      L.out.gain.setValueAtTime(0, t); L.out.gain.linearRampToValueAtTime(1, t + 2.5);
    } catch (e) { kill(N); return null; }
    L.nextNote = t + rr(1.5, 3); L.nextPad = t + rr(2, 6); L.nextDrip = t + rr(2, 5); L.nextGust = t + rr(5, 12); L.nextTick = t + rr(3, 8);
    L.deg = c.scale.length + ((R() * 2) | 0);
    return L;
  }
  function dropLayer(L) {
    if (!L) return;
    const t = T(), p = L.out.gain;
    try { p.cancelScheduledValues(t); p.setTargetAtTime(0, t, 0.6); p.setValueAtTime(0, t + 3); } catch (e) { try { p.value = 0; } catch (_) {} }
    setTimeout(() => kill(L.nodes), 3300);
  }
  function resync(L) {
    if (!L) return; const t = T();
    L.nextNote = t + rr(0.8, 2.5); L.nextPad = t + rr(3, 8); L.nextDrip = t + rr(1, 4); L.nextGust = t + rr(4, 10); L.nextTick = t + rr(3, 8);
  }
  function degF(c, deg) { const n = c.scale.length; deg = Math.max(0, deg); return c.root * Math.pow(2, c.oct + Math.floor(deg / n) + c.scale[deg % n] / 12); }

  function mnote(L, f, t, tim, pk, d) {
    const V = voice({ pan: rr(-0.3, 0.3) }, 0.45, 0.35, L, t); if (!V) return;
    const br = 1400 + inten * 2200;
    switch (tim) {
      case 'soft': // warm sine bell: fundamental + soft octave
        tone(V, { f, a: 0.008, d, peak: pk }); tone(V, { f: f * 2, a: 0.006, d: d * 0.35, peak: pk * 0.18 }); break;
      case 'bell': bell(V, f, 0, d, pk * 0.8, true); break;
      case 'triangle': tone(V, { type: 'triangle', f, a: 0.05, d, peak: pk * 0.9, lp: br }); break;
      case 'shimmer':
        tone(V, { f, a: 0.15, d, peak: pk * 0.7 }); tone(V, { f, det: 9, a: 0.2, d, peak: pk * 0.45 }); break;
      case 'glass':
        tone(V, { f: f * 2, a: 0.004, d: d * 0.6, peak: pk }); tone(V, { f: f * 6, a: 0.003, d: d * 0.25, peak: pk * 0.12 }); break;
      case 'gold':
        [[1, 1], [2, 0.4], [3, 0.15]].forEach(m => tone(V, { f: f * m[0], a: 0.003, d: d / (m[0] * 0.5 + 0.5), peak: pk * m[1] })); break;
      case 'choir':
        [-10, 10].forEach(det => tone(V, { type: 'sawtooth', f, det, a: 0.7, h: 0.4, d, peak: pk * 0.25, lp: 900 + inten * 700, q: 1.5 })); break;
      default: tone(V, { f, a: 0.04, d, peak: pk });
    }
    fin(V);
  }
  // one short phrase: stepwise motion in the scale, often resolving to root/fifth; returns its length
  function melody(L, t) {
    const c = L.c, n = c.scale.length, top = n * 2, fifth = Math.max(0, c.scale.indexOf(7));
    const cnt = 2 + ((R() * (2 + inten * 2)) | 0);
    const beat = rr(0.6, 0.85) * (1 - inten * 0.25);
    let tt = t;
    for (let i = 0; i < cnt; i++) {
      const last = i === cnt - 1;
      if (last && R() < 0.7) {
        let best = L.deg, bd = 99;
        [0, fifth, n, n + fifth].forEach(x => { const dd = Math.abs(x - L.deg) + R() * 0.5; if (x <= top && dd < bd) { bd = dd; best = x; } });
        L.deg = best;
      } else L.deg += pick([-1, -1, -1, 1, 1, -2, 2, 0]);
      if (L.deg < 0) L.deg = 1; if (L.deg > top) L.deg = top - 1;
      const d = rr(c.d[0], c.d[1]) * (last ? 1.3 : 1), pk = c.nv * rr(0.75, 1) * (1 + inten * 0.2);
      mnote(L, degF(c, L.deg), tt, pick(c.timbres), pk, d);
      tt += beat * pick([1, 1, 1.5, 2]);
    }
    return tt - t;
  }
  // low warm pad: one shared filter + envelope for all pad oscillators (cheap)
  function pad(L, t) {
    const c = L.c, V = voice({}, 0.5, 0, L, t); if (!V) return;
    const shift = pick([0, 0, 0, c.scale[2], c.scale[c.scale.length - 1] - 12]);
    const a = rr(3, 4.5), h = rr(1.5, 3), d = rr(3.5, 5), pk = 0.02 * (1 + inten * 0.4);
    const lp = filt('lowpass', c.padLP * (1 + inten * 0.5), 0.5), g = gain(0); lp.connect(g); g.connect(V.out);
    const end = env(g, V.t, a, h, d, pk);
    c.pad.forEach((iv, i) => {
      const o = osc(c.padType, c.root * Math.pow(2, (iv + shift) / 12)); o.detune.value = i % 2 ? 6 : -6;
      o.connect(lp); o.start(V.t); o.stop(end + 0.05); V.nodes.push(o);
    });
    V.nodes.push(lp, g); V.end = Math.max(V.end, end + 0.05);
    fin(V);
  }
  function ambDrip(L, t) {
    const V = voice({ pan: rr(-0.9, 0.9), vol: rr(0.15, 0.35) }, 0.35, 0.6, L, t); if (!V) return;
    V.p = rr(0.7, 1.4); drop(V, 1); fin(V);
  }
  function ticks(L, t) {
    const V = voice({ pan: rr(-0.6, 0.6), vol: rr(0.5, 1) }, 0.3, 0.2, L, t); if (!V) return;
    const k = 3 + ((R() * 3) | 0);
    for (let i = 0; i < k; i++) noise(V, { type: 'bandpass', f: i % 2 ? 2400 : 3200, q: 8, at: i * 0.26, a: 0.002, d: 0.025, peak: 0.08 });
    fin(V);
  }
  function gust(L, t) {
    const p = L.wind.gain, base = windTarget(L);
    try { p.setTargetAtTime(base + rr(0.03, 0.08) * (0.5 + L.c.wind), t, 0.9); p.setTargetAtTime(base, t + rr(1.5, 3.5), 1.4); } catch (e) {}
  }
  function due(L, k, now, ahead) { if (L[k] < now - 1) L[k] = now + rr(0.5, 2); return L[k] < ahead; }
  function tick() {
    guard(() => {
      const L = layer;
      if (!ctx || paused || ctx.state !== 'running' || !L || !musicOn || vol.music <= 0 || vol.master <= 0) return;
      const now = T(), ahead = now + 0.4;
      if (synthMusic && due(L, 'nextNote', now, ahead)) { const len = melody(L, Math.max(L.nextNote, now + 0.02)); L.nextNote += len + rr(L.c.gap[0], L.c.gap[1]) / (1 + inten); }
      if (synthMusic && due(L, 'nextPad', now, ahead)) { pad(L, Math.max(L.nextPad, now)); L.nextPad += rr(10, 16); }
      if (L.c.drips && due(L, 'nextDrip', now, ahead)) { ambDrip(L, Math.max(L.nextDrip, now)); L.nextDrip += rr(4, 11); }
      if (due(L, 'nextGust', now, ahead)) { gust(L, Math.max(L.nextGust, now)); L.nextGust += rr(8, 20); }
      if (L.c.ticks && due(L, 'nextTick', now, ahead)) { ticks(L, Math.max(L.nextTick, now)); L.nextTick += rr(5, 11); }
    });
  }

  // ---------- public API ----------
  return {
    init() {
      if (dead) return false;
      try {
        if (!ctx) { ctx = new AC(); build(); try { ctx.onstatechange = onState; } catch (e) {} }
        else if (!paused && ctx.state !== 'running') unlock(); // re-unlock inside this gesture
        if (!paused) kick();
        return true;
      } catch (e) {
        dead = true; if (timer) clearInterval(timer);
        try { ctx && ctx.close && ctx.close(); } catch (_) {}
        ctx = null; return false;
      }
    },
    setVolumes(v) {
      if (!v) return;
      ['master', 'music', 'sfx'].forEach(k => { const x = +v[k]; if (v[k] != null && isFinite(x)) vol[k] = clamp(x, 0, 1); });
      try { applyVol(0.04); } catch (e) {}
    },
    // hooks for the recorded-music player (TBMusic): shares this context and the music bus (so sliders, stop/resume and suspend keep working)
    ext() { return ctx && !dead ? { ctx, bus: musBus, running: ctx.state === 'running', musicOn } : null; },
    setSynthMusic(on) { synthMusic = !!on; try { if (layer && layer.out) setP(layer.out.gain, synthMusic ? 1 : 0.28, 1.5); } catch (e) {} },
    getVolumes() { return { master: vol.master, music: vol.music, sfx: vol.sfx }; },
    play(name, opts) {
      if (dead || typeof name !== 'string' || !HAS.call(SFX, name)) return;
      if (!ctx) this.init();
      if (!ctx || paused) return;
      const st = ctx.state;
      if (st === 'closed') return;
      if (st !== 'running') { kick(); if (st === 'interrupted' || LIGHT[name]) return; }
      if (vol.master <= 0 || vol.sfx <= 0) return;
      const now = T();
      if (lastAt[name] != null && now - lastAt[name] < (GAP[name] || DEF_GAP)) return;
      if ((byName[name] || 0) >= (CAP[name] || DEF_CAP)) return;
      if (active >= MAX_SFX || (active >= MAX_LIGHT && LIGHT[name])) return;
      lastAt[name] = now;
      curV = null;
      guard(() => SFX[name](opts && typeof opts === 'object' ? opts : {}));
      const V = curV; curV = null;
      if (V) { V.name = name; byName[name] = (byName[name] || 0) + 1; fin(V); }
    },
    setTension(t) {
      if (!ctx || !tenGain) return;
      t = clamp(+t || 0, 0, 1);
      if (Math.abs(t - tenLast) < 0.006) return;
      tenLast = t;
      const f = 150 + t * 300;
      setP(tenGain.gain, t < 0.05 ? 0 : ((t - 0.05) / 0.95) * 0.03, 0.12);
      setP(tenOsc.frequency, f, 0.1); setP(tenOsc2.frequency, f * 2.005, 0.1);
    },
    setBiome(name) {
      if (name === biomeName && (!ctx || layerFor === name)) return; // per-frame fast path
      if (typeof name !== 'string' || !HAS.call(BIOMES, name)) return;
      biomeName = name;
      if (!ctx || dead) return;
      layerFor = name;
      if (layer && layer.name === name) return;
      try { dropLayer(layer); } catch (e) {}
      layer = makeLayer(name);
    },
    setIntensity(x) {
      inten = clamp(+x || 0, 0, 1);
      if (layer && layer.df) setP(layer.df.frequency, layer.c.dLP * (1 + inten), 0.5);
    },
    setWind(x) {
      x = clamp(+x || 0, 0, 1);
      if (Math.abs(x - windX) < 0.01) return;
      windX = x;
      if (layer && layer.wind) setP(layer.wind.gain, windTarget(layer), 0.5);
    },
    stopMusic() { if (!musicOn) return; musicOn = false; try { applyVol(0.45); } catch (e) {} }, // ~1.5 s fade
    resumeMusic() {
      const was = musicOn; musicOn = true;
      if (!ctx) return;
      if (!was) { try { applyVol(0.45); } catch (e) {} }
      if (!layer && biomeName) { layerFor = biomeName; layer = makeLayer(biomeName); } else resync(layer);
    },
    suspend() {
      paused = true;
      try { if (ctx && ctx.suspend) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    },
    resume() {
      paused = false;
      if (!ctx) return;
      kick();
      resync(layer);
    }
  };
})();
