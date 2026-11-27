// ===== 08_audio.js — THREADBOUND procedural audio (pure WebAudio, no assets) =====
const TBAudio = (function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
  const AC = W.AudioContext || W.webkitAudioContext;
  const vol = { master: 0.8, music: 0.6, sfx: 0.8 };
  const EPS = 0.0001;
  const R = Math.random, rr = (a, b) => a + R() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = a => a[(R() * a.length) | 0];
  let ctx = null, dead = !AC, master, comp, sfxBus, musBus, sfxRev, musRev, sfxEcho, musEcho, revIn, echoIn, noiseBuf;
  let tenGain, tenOsc, tenOsc2, tenLast = -1;
  let active = 0, musVoices = 0, musicOn = true, paused = false, timer = null;
  let biomeName = null, layer = null, inten = 0, windX = 0;

  const T = () => (ctx ? ctx.currentTime : 0);
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; return o; }
  function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; return b; }
  function setP(p, v, tc) { try { p.setTargetAtTime(v, T(), tc || 0.05); } catch (e) { try { p.value = v; } catch (_) {} } }
  function kill(nodes) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.stop) { try { n.stop(); } catch (e) {} }
      try { n.disconnect(); } catch (e) {}
    }
  }
  function lfo(rate, depth, param, nodes, t) {
    const o = osc('sine', rate), g = gain(depth);
    o.connect(g); g.connect(param); o.start(t); nodes.push(o, g); return o;
  }

  // ---------- buffers ----------
  function makeNoise(sec) {
    const sr = ctx.sampleRate, b = ctx.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; last = last * 0.25 + w * 0.75; d[i] = last; } // slightly softened white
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
  function build() {
    comp = ctx.createDynamicsCompressor();
    try { comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25; } catch (e) {}
    master = gain(vol.master); master.connect(comp); comp.connect(ctx.destination);
    sfxBus = gain(vol.sfx); sfxBus.connect(master);
    musBus = gain(musicOn ? vol.music : 0); musBus.connect(master);
    noiseBuf = makeNoise(2);
    revIn = gain(1);
    try {
      const cv = ctx.createConvolver(); cv.buffer = makeIR(1.8);
      const ro = gain(0.55); revIn.connect(cv); cv.connect(ro); ro.connect(master);
    } catch (e) {}
    echoIn = gain(1);
    try {
      const d = ctx.createDelay(2); d.delayTime.value = 0.53;
      const lp = filt('lowpass', 1700, 0.5), fb = gain(0.42), eo = gain(0.5);
      echoIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(eo); eo.connect(master);
      const es = gain(0.25); eo.connect(es); es.connect(revIn);
    } catch (e) {}
    sfxRev = gain(vol.sfx); sfxRev.connect(revIn);
    sfxEcho = gain(vol.sfx); sfxEcho.connect(echoIn);
    musRev = gain(musicOn ? vol.music : 0); musRev.connect(revIn);
    musEcho = gain(musicOn ? vol.music : 0); musEcho.connect(echoIn);
    // thread tension tone (always running, silent by default)
    try {
      const t = T(), lp = filt('lowpass', 1400, 0.6), g2 = gain(0.3), tn = [];
      tenGain = gain(0); tenOsc = osc('triangle', 160); tenOsc2 = osc('sine', 321);
      tenOsc.connect(lp); tenOsc2.connect(g2); g2.connect(lp); lp.connect(tenGain); tenGain.connect(sfxBus);
      tenOsc.start(t); tenOsc2.start(t);
      lfo(5.2, 9, tenOsc.detune, tn, t); lfo(4.3, 7, tenOsc2.detune, tn, t);
    } catch (e) { tenGain = null; }
    // iOS unlock: play a silent buffer
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {}
    timer = setInterval(tick, 250);
    if (biomeName) layer = makeLayer(biomeName);
  }
  function applyVol(tc) {
    if (!ctx) return;
    const m = musicOn ? vol.music : 0;
    setP(master.gain, vol.master, tc); setP(sfxBus.gain, vol.sfx, tc); setP(sfxRev.gain, vol.sfx, tc); setP(sfxEcho.gain, vol.sfx, tc);
    setP(musBus.gain, m, tc); setP(musRev.gain, m, tc); setP(musEcho.gain, m, tc);
  }

  // ---------- voices ----------
  // L = biome layer for music voices (else sfx). at = absolute start time.
  function voice(o, len, rev, echo, L, at) {
    const mus = !!L;
    if (mus && musVoices > 14) return null;
    o = o || {};
    const now = T(), t0 = at != null ? Math.max(at, now) : now + 0.01;
    const g = gain(clamp(o.vol == null ? 1 : (+o.vol || 0), 0, 2));
    const nodes = [g]; let out = g;
    if (o.pan && ctx.createStereoPanner) {
      try { const p = ctx.createStereoPanner(); p.pan.value = clamp(+o.pan || 0, -1, 1); g.connect(p); out = p; nodes.push(p); } catch (e) { out = g; }
    }
    out.connect(mus ? L.notes : sfxBus);
    if (rev) { const s = gain(rev); out.connect(s); s.connect(mus ? musRev : sfxRev); nodes.push(s); }
    if (echo) { const s = gain(echo); out.connect(s); s.connect(mus ? musEcho : sfxEcho); nodes.push(s); }
    if (mus) musVoices++; else active++;
    setTimeout(() => { kill(nodes); if (mus) musVoices--; else active--; }, (t0 - now + len + 0.4) * 1000);
    return { out: g, nodes, p: o.pitch > 0 ? +o.pitch : 1, t: t0 };
  }
  // envelope: 0 -> peak (a) -> hold (h) -> exp decay (d)
  function env(g, t, a, h, d, pk) {
    const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + a);
    if (h) p.setValueAtTime(pk, t + a + h);
    p.exponentialRampToValueAtTime(EPS, t + a + h + d);
    return t + a + h + d;
  }
  function tone(V, o) {
    const t = V.t + (o.at || 0), a = o.a || 0.005, h = o.h || 0, d = o.d || 0.2, pk = o.peak == null ? 0.3 : o.peak;
    const f = Math.max(20, o.f * V.p), os = osc(o.type, f);
    if (o.det) os.detune.value = o.det;
    if (o.f2) { os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * V.p), t + (o.glide || a + h + d)); }
    const g = gain(0); let src = os;
    if (o.lp) {
      const fl = filt('lowpass', o.lp, o.q); os.connect(fl); src = fl; V.nodes.push(fl);
      if (o.lp2) { fl.frequency.setValueAtTime(o.lp, t); fl.frequency.exponentialRampToValueAtTime(o.lp2, t + (o.lpT || a)); }
    }
    if (o.vib) lfo(o.vib[0], o.vib[1], os.detune, V.nodes, t);
    src.connect(g); g.connect(V.out);
    const end = env(g, t, a, h, d, pk);
    os.start(t); os.stop(end + 0.05);
    V.nodes.push(os, g);
  }
  function noise(V, o) {
    const t = V.t + (o.at || 0), a = o.a || 0.005, h = o.h || 0, d = o.d || 0.2, pk = o.peak == null ? 0.3 : o.peak;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = clamp(o.f * V.p, 20, 18000), fl = filt(o.type || 'lowpass', f, o.q);
    if (o.f2) { fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(clamp(o.f2 * V.p, 20, 18000), t + a + h + d); }
    const g = gain(0); s.connect(fl); let last = fl;
    if (o.am) { const ag = gain(1 - o.am[1]); fl.connect(ag); last = ag; V.nodes.push(ag); lfo(o.am[0], o.am[1], ag.gain, V.nodes, t); }
    last.connect(g); g.connect(V.out);
    const end = env(g, t, a, h, d, pk);
    s.start(t, R() * 1.5); s.stop(end + 0.05);
    V.nodes.push(s, fl, g);
  }
  function bell(V, f, at, d, pk, warm) {
    tone(V, { f, at, a: 0.003, d, peak: pk });
    tone(V, { f: f * (warm ? 2 : 2.76), at, a: 0.002, d: d * 0.45, peak: pk * (warm ? 0.22 : 0.3) });
    if (!warm) tone(V, { f: f * 5.4, at, a: 0.001, d: d * 0.2, peak: pk * 0.1 });
  }
  function drop(V) {
    tone(V, { f: 1700, f2: 520, glide: 0.05, a: 0.002, d: 0.12, peak: 0.12 });
    tone(V, { f: 2600, f2: 1150, glide: 0.04, a: 0.001, d: 0.05, peak: 0.03 });
  }

  // ---------- SFX ----------
  const SFX = {
    step(o) { const V = voice(o, 0.15); V.p *= rr(0.85, 1.2);
      noise(V, { type: 'lowpass', f: 700, q: 0.8, a: 0.003, d: 0.06, peak: 0.2 });
      tone(V, { f: 95, f2: 60, a: 0.003, d: 0.07, peak: 0.16 }); },
    jump_sol(o) { const V = voice(o, 0.3, 0.12);
      tone(V, { f: 520, f2: 980, glide: 0.12, a: 0.008, d: 0.16, peak: 0.15 });
      tone(V, { type: 'triangle', f: 1040, f2: 1760, glide: 0.1, a: 0.005, d: 0.1, peak: 0.04 });
      noise(V, { type: 'highpass', f: 3000, a: 0.01, d: 0.08, peak: 0.04 }); },
    jump_umbra(o) { const V = voice(o, 0.3, 0.08);
      tone(V, { type: 'triangle', f: 200, f2: 330, glide: 0.14, a: 0.012, d: 0.16, peak: 0.18, lp: 900 });
      noise(V, { type: 'lowpass', f: 900, f2: 400, a: 0.02, d: 0.12, peak: 0.07 }); },
    land(o) { const V = voice(o, 0.25);
      noise(V, { type: 'lowpass', f: 380, a: 0.002, d: 0.12, peak: 0.32 });
      tone(V, { f: 120, f2: 48, a: 0.002, d: 0.14, peak: 0.28 }); },
    pulse(o) { const V = voice(o, 1.4, 0.45);
      tone(V, { f: 660, f2: 1320, glide: 0.25, a: 0.02, h: 0.05, d: 0.5, peak: 0.13 });
      tone(V, { type: 'triangle', f: 990, f2: 1980, glide: 0.25, a: 0.03, d: 0.4, peak: 0.04, lp: 3000 });
      [1760, 2217.5, 2637, 3520].forEach((f, i) => tone(V, { f, at: 0.08 + i * 0.06, a: 0.005, d: 0.6, peak: 0.035 })); },
    shade(o) { const V = voice(o, 0.9, 0.3);
      noise(V, { type: 'bandpass', f: 1400, f2: 260, q: 1.2, a: 0.08, d: 0.5, peak: 0.24 });
      tone(V, { type: 'sawtooth', f: 82, f2: 70, a: 0.08, d: 0.55, peak: 0.08, lp: 320 });
      tone(V, { type: 'sawtooth', f: 83.6, f2: 69, a: 0.1, d: 0.55, peak: 0.07, lp: 280 }); },
    lever(o) { const V = voice(o, 0.4, 0.08);
      noise(V, { type: 'bandpass', f: 450, q: 2, a: 0.002, d: 0.07, peak: 0.35 });
      tone(V, { type: 'triangle', f: 150, f2: 85, a: 0.002, d: 0.09, peak: 0.25 });
      noise(V, { type: 'highpass', f: 4000, at: 0.08, a: 0.001, d: 0.02, peak: 0.14 });
      tone(V, { f: 3100, at: 0.08, a: 0.001, d: 0.09, peak: 0.05 }); },
    plate(o) { const V = voice(o, 0.25, 0.05);
      noise(V, { type: 'bandpass', f: 1300, q: 3, a: 0.001, d: 0.04, peak: 0.3 });
      tone(V, { type: 'triangle', f: 190, f2: 120, a: 0.002, d: 0.09, peak: 0.2 }); },
    door(o) { const V = voice(o, 1.1, 0.15);
      noise(V, { type: 'lowpass', f: 320, q: 1.5, a: 0.08, h: 0.5, d: 0.22, peak: 0.34, am: [17, 0.4] });
      tone(V, { type: 'sawtooth', f: 46, f2: 40, a: 0.1, h: 0.5, d: 0.25, peak: 0.09, lp: 160 });
      noise(V, { type: 'bandpass', f: 130, at: 0.8, a: 0.004, d: 0.15, peak: 0.4 }); },
    lantern(o) { const V = voice(o, 1.3, 0.3);
      noise(V, { type: 'bandpass', f: 300, f2: 2200, q: 0.9, a: 0.12, d: 0.35, peak: 0.2 });
      noise(V, { type: 'lowpass', f: 600, a: 0.05, d: 0.3, peak: 0.08 });
      bell(V, 1568, 0.28, 0.9, 0.07); },
    shard(o) { const V = voice(o, 1.2, 0.35, 0.15);
      [1318.5, 1661.2, 1975.5].forEach((f, i) => bell(V, f, i * 0.075, 0.5, 0.08));
      tone(V, { f: 3951, at: 0.22, a: 0.002, d: 0.3, peak: 0.022 }); },
    relic(o) { const V = voice(o, 3.2, 0.5, 0.2);
      [440, 554.4, 659.3, 880].forEach((f, i) => {
        tone(V, { type: 'triangle', f, det: -6, at: i * 0.05, a: 0.5, h: 0.4, d: 1.8, peak: 0.045, lp: 2200 });
        tone(V, { f, det: 7, at: i * 0.05, a: 0.6, h: 0.3, d: 1.8, peak: 0.035 }); });
      [1760, 2217.5, 2637, 3520, 2637, 3520].forEach((f, i) => bell(V, f, 0.3 + i * 0.12, 0.8, 0.032)); },
    checkpoint(o) { const V = voice(o, 1.8, 0.35);
      bell(V, 784, 0, 1.1, 0.1, true); bell(V, 1174.7, 0.18, 1.3, 0.09, true); },
    death(o) { const V = voice(o, 1.3, 0.3);
      tone(V, { type: 'triangle', f: 440, f2: 196, glide: 0.8, a: 0.02, h: 0.2, d: 0.7, peak: 0.13, lp: 1400 });
      tone(V, { f: 330, f2: 147, glide: 0.8, at: 0.12, a: 0.03, h: 0.15, d: 0.7, peak: 0.08 });
      tone(V, { f: 90, f2: 38, at: 0.05, a: 0.004, d: 0.3, peak: 0.28 });
      noise(V, { type: 'lowpass', f: 250, at: 0.05, a: 0.004, d: 0.2, peak: 0.2 }); },
    respawn(o) { const V = voice(o, 1.4, 0.4);
      tone(V, { f: 330, f2: 660, glide: 0.5, a: 0.25, h: 0.1, d: 0.5, peak: 0.1 });
      tone(V, { type: 'triangle', f: 495, f2: 990, glide: 0.5, a: 0.3, d: 0.5, peak: 0.04, lp: 2000 });
      bell(V, 1320, 0.45, 0.7, 0.04); bell(V, 1980, 0.55, 0.6, 0.025); },
    swap(o) { const V = voice(o, 0.15); tone(V, { f: 880, f2: 1320, glide: 0.05, a: 0.003, d: 0.07, peak: 0.08 }); },
    ui(o) { const V = voice(o, 0.08); tone(V, { type: 'triangle', f: 1500, a: 0.001, d: 0.03, peak: 0.07 }); },
    ui_ok(o) { const V = voice(o, 0.35, 0.1);
      tone(V, { f: 880, a: 0.003, d: 0.1, peak: 0.1 }); tone(V, { f: 1318.5, at: 0.08, a: 0.003, d: 0.18, peak: 0.1 }); },
    drip(o) { const V = voice(o, 0.3, 0.15, 0.5); V.p *= rr(0.8, 1.3); drop(V); },
    crumble(o) { const V = voice(o, 0.9, 0.15);
      noise(V, { type: 'lowpass', f: 180, a: 0.03, h: 0.3, d: 0.35, peak: 0.4 });
      for (let i = 0; i < 6; i++) noise(V, { type: 'bandpass', f: rr(800, 2500), q: 3, at: rr(0, 0.45), a: 0.001, d: rr(0.02, 0.06), peak: rr(0.1, 0.22) });
      tone(V, { f: 60, f2: 40, a: 0.02, d: 0.5, peak: 0.12 }); },
    lift(o) { const V = voice(o, 0.7);
      tone(V, { type: 'sawtooth', f: 58, a: 0.06, h: 0.3, d: 0.2, peak: 0.07, lp: 280, vib: [6, 12] });
      tone(V, { f: 116, a: 0.06, h: 0.3, d: 0.2, peak: 0.06, vib: [6, 10] });
      noise(V, { type: 'bandpass', f: 400, q: 2, a: 0.06, h: 0.3, d: 0.2, peak: 0.04 }); },
    wake(o) { const V = voice(o, 3.6, 0.55, 0.2);
      [220, 261.63, 329.63, 493.88].forEach((f, i) => {
        tone(V, { type: 'triangle', f, det: -5, at: i * 0.12, a: 1.4, h: 0.3, d: 1.2, peak: 0.05, lp: 500, lp2: 2600, lpT: 2 });
        tone(V, { f, det: 6, at: i * 0.12, a: 1.5, h: 0.2, d: 1.2, peak: 0.035 }); });
      tone(V, { f: 440, f2: 1760, glide: 2, a: 1.2, h: 0.4, d: 0.8, peak: 0.022 });
      noise(V, { type: 'bandpass', f: 400, f2: 3000, q: 1.5, a: 1.5, d: 0.9, peak: 0.05 });
      bell(V, 1760, 1.9, 1.2, 0.05); bell(V, 2637, 2.1, 1, 0.03); },
    win(o) { const V = voice(o, 4.6, 0.45, 0.15);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(V, f, i * 0.14, 1.2, 0.085, true));
      [261.63, 329.63, 392, 523.25].forEach(f => {
        tone(V, { type: 'triangle', f, det: -5, at: 0.75, a: 0.4, h: 1.6, d: 1.6, peak: 0.045, lp: 2000 });
        tone(V, { f: f * 2, det: 4, at: 0.8, a: 0.5, h: 1.4, d: 1.6, peak: 0.022 }); });
      [1568, 2093, 2637].forEach((f, i) => bell(V, f, 1.3 + i * 0.25, 1.2, 0.032)); },
    rope_snap_soft(o) { const V = voice(o, 0.3, 0.08); V.p *= rr(0.85, 1.2);
      tone(V, { type: 'triangle', f: 320, f2: 290, glide: 0.15, a: 0.002, d: 0.18, peak: 0.12, lp: 2400 });
      tone(V, { f: 640, a: 0.002, d: 0.08, peak: 0.035 });
      noise(V, { type: 'highpass', f: 2500, a: 0.001, d: 0.015, peak: 0.05 }); }
  };
  const LIGHT = { step: 1, drip: 1, rope_snap_soft: 1, ui: 1, swap: 1, land: 1 };

  // ---------- biomes / generative music ----------
  const BIOMES = {
    cave:   { root: 110, oct: 1, scale: [0, 3, 5, 7, 10], drone: [55, 55.35], dType: 'sawtooth', dFT: 'lowpass', dLP: 160, dVol: 0.05,
              air: 0.035, airF: 420, windF: 320, wind: 0.25, timbres: ['sine', 'triangle', 'bell', 'bell'], gap: [2, 6], nv: 0.085, d: [2.5, 4.5],
              pad: [0, 7, 15], padType: 'triangle', padLP: 500, drips: true },
    forest: { root: 146.83, oct: 1, scale: [0, 2, 4, 6, 7, 9, 11], drone: [73.42, 73.7], dType: 'triangle', dFT: 'lowpass', dLP: 420, dVol: 0.04,
              air: 0.02, airF: 1800, windF: 700, wind: 0.3, timbres: ['shimmer', 'shimmer', 'sine', 'bell'], gap: [1.6, 4.5], nv: 0.07, d: [2, 3.5],
              pad: [0, 4, 6, 11], padType: 'triangle', padLP: 900, drips: false },
    sky:    { root: 196, oct: 1, scale: [0, 2, 4, 7, 9], drone: [98, 98.3], dType: 'sine', dFT: 'lowpass', dLP: 600, dVol: 0.03,
              air: 0.03, airF: 3200, windF: 900, wind: 0.9, timbres: ['glass', 'glass', 'sine'], gap: [1.8, 5], nv: 0.06, d: [1.5, 3],
              pad: [0, 7, 14], padType: 'sine', padLP: 1500, drips: false },
    city:   { root: 130.81, oct: 1, scale: [0, 2, 4, 5, 7, 9], drone: [65.41, 65.6], dType: 'triangle', dFT: 'lowpass', dLP: 300, dVol: 0.04,
              air: 0.015, airF: 600, windF: 500, wind: 0.35, timbres: ['gold', 'gold', 'triangle'], gap: [2, 5], nv: 0.065, d: [2.5, 4.5],
              pad: [0, 4, 7, 11], padType: 'triangle', padLP: 800, drips: false, ticks: true },
    source: { root: 164.81, oct: 1, scale: [0, 2, 4, 7, 11], drone: [82.41, 82.9, 123.6], dType: 'sawtooth', dFT: 'bandpass', dLP: 700, dQ: 2, dVol: 0.03,
              air: 0.02, airF: 2400, windF: 600, wind: 0.3, timbres: ['choir', 'choir', 'bell', 'sine'], gap: [2, 5], nv: 0.07, d: [3, 5],
              pad: [0, 7, 11, 16], padType: 'sawtooth', padLP: 900, drips: false }
  };
  const windTarget = L => L.c.wind * 0.05 + windX * 0.14;

  function makeLayer(name) {
    const c = BIOMES[name], L = { c, name, nodes: [] }, N = L.nodes, t = T();
    try {
      L.out = gain(0); L.out.connect(musBus); L.notes = gain(1); L.notes.connect(L.out); N.push(L.out, L.notes);
      // drone
      const dg = gain(c.dVol), df = filt(c.dFT, c.dLP, c.dQ || 0.8); df.connect(dg); dg.connect(L.out); N.push(dg, df); L.df = df;
      c.drone.forEach((f, i) => { const o = osc(c.dType, f); if (i > 1) { const g = gain(0.35); o.connect(g); g.connect(df); N.push(g); } else o.connect(df); o.start(t); N.push(o); });
      lfo(rr(0.04, 0.07), c.dVol * 0.5, dg.gain, N, t);
      // air + wind share one looping noise source
      const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true; ns.start(t, R()); N.push(ns);
      const af = filt('lowpass', c.airF, 0.7), ag = gain(c.air); ns.connect(af); af.connect(ag); ag.connect(L.out); N.push(af, ag);
      lfo(rr(0.05, 0.09), c.airF * 0.5, af.frequency, N, t);
      const wf = filt('bandpass', c.windF, 0.9), wg = gain(0); ns.connect(wf); wf.connect(wg); wg.connect(L.out); N.push(wf, wg); L.wind = wg;
      lfo(rr(0.08, 0.14), c.windF * 0.4, wf.frequency, N, t);
      setP(wg.gain, windTarget(L), 1);
      setP(L.out.gain, 1, 1.2);
    } catch (e) { kill(N); return null; }
    L.nextNote = t + rr(1, 3); L.nextPad = t + rr(4, 10); L.nextDrip = t + rr(1, 4); L.nextGust = t + rr(5, 12); L.nextTick = t + rr(3, 8);
    L.deg = c.scale.length + ((R() * 3) | 0);
    return L;
  }
  function dropLayer(L) {
    if (!L) return;
    setP(L.out.gain, 0, 0.8);
    setTimeout(() => kill(L.nodes), 4500);
  }
  function resync(L) {
    if (!L) return; const t = T();
    L.nextNote = t + rr(0.8, 2.5); L.nextPad = t + rr(3, 8); L.nextDrip = t + rr(1, 4); L.nextGust = t + rr(4, 10); L.nextTick = t + rr(3, 8);
  }
  function degF(c, deg) { const n = c.scale.length; deg = Math.max(0, deg); return c.root * Math.pow(2, c.oct + Math.floor(deg / n) + c.scale[deg % n] / 12); }

  function mnote(L, f, t, tim, pk, d) {
    const V = voice({ pan: rr(-0.35, 0.35) }, d + 0.6, 0.5, 0.4, L, t); if (!V) return;
    const br = 1400 + inten * 2600;
    switch (tim) {
      case 'bell': bell(V, f, 0, d, pk); break;
      case 'triangle': tone(V, { type: 'triangle', f, a: 0.05, d, peak: pk, lp: br }); break;
      case 'shimmer':
        tone(V, { f, a: 0.15, d, peak: pk * 0.7 }); tone(V, { f, det: 9, a: 0.2, d, peak: pk * 0.5 });
        tone(V, { f: f * 2, det: -5, a: 0.25, d: d * 0.7, peak: pk * 0.18 }); break;
      case 'glass':
        tone(V, { f: f * 2, a: 0.004, d: d * 0.6, peak: pk }); tone(V, { f: f * 6, a: 0.002, d: d * 0.25, peak: pk * 0.15 }); break;
      case 'gold':
        [[1, 1], [2, 0.45], [3, 0.2], [4.16, 0.12], [5.43, 0.06]].forEach(m => tone(V, { f: f * m[0], a: 0.003, d: d / (m[0] * 0.5 + 0.5), peak: pk * m[1] })); break;
      case 'choir':
        [-10, 10].forEach(det => tone(V, { type: 'sawtooth', f, det, a: 0.7, h: 0.4, d, peak: pk * 0.3, lp: 900 + inten * 800, q: 2 })); break;
      default: tone(V, { f, a: 0.04, d, peak: pk });
    }
  }
  function melody(L, t) {
    const c = L.c, n = c.scale.length;
    const cnt = 1 + (R() < 0.45 + inten * 0.3 ? 1 : 0) + (R() < 0.15 + inten * 0.35 ? 1 : 0);
    let tt = t;
    for (let i = 0; i < cnt; i++) {
      L.deg += pick([-2, -1, -1, 1, 1, 2, 0, 3, -3]);
      if (L.deg < 0) L.deg = 1; if (L.deg > n * 2) L.deg = n * 2 - 1;
      const d = rr(c.d[0], c.d[1]), pk = c.nv * rr(0.6, 1) * (1 + inten * 0.3);
      mnote(L, degF(c, L.deg), tt, pick(c.timbres), pk, d);
      if (R() < 0.18 + inten * 0.25) mnote(L, degF(c, L.deg + 2), tt + rr(0.05, 0.3), pick(c.timbres), pk * 0.5, d);
      tt += rr(0.4, 1.1) * (1 - inten * 0.3);
    }
  }
  function pad(L, t) {
    const c = L.c, V = voice({}, 12.5, 0.6, 0, L, t); if (!V) return;
    const shift = pick([0, 0, c.scale[2], c.scale[c.scale.length - 1] - 12]), pk = 0.02 * (1 + inten * 0.5);
    const a = rr(2.5, 4), h = rr(1, 3), d = rr(3, 5);
    c.pad.forEach(iv => {
      const f = c.root * Math.pow(2, (iv + shift) / 12);
      [-7, 7].forEach(det => tone(V, { type: c.padType, f, det, a, h, d, peak: pk, lp: c.padLP * (1 + inten * 0.6) }));
    });
  }
  function ambDrip(L, t) {
    const V = voice({ pan: rr(-0.9, 0.9), vol: rr(0.12, 0.35) }, 0.4, 0.35, 0.7, L, t); if (!V) return;
    V.p = rr(0.7, 1.5); drop(V);
  }
  function ticks(L, t) {
    const V = voice({ pan: rr(-0.6, 0.6), vol: rr(0.5, 1) }, 3, 0.3, 0.2, L, t); if (!V) return;
    const k = 4 + ((R() * 5) | 0);
    for (let i = 0; i < k; i++) noise(V, { type: 'bandpass', f: i % 2 ? 2400 : 3200, q: 8, at: i * 0.26, a: 0.001, d: 0.025, peak: 0.12 });
    if (R() < 0.5) tone(V, { type: 'triangle', f: 110, f2: 80, at: k * 0.26, a: 0.003, d: 0.15, peak: 0.06 });
  }
  function gust(L, t) {
    const p = L.wind.gain, base = windTarget(L);
    try { p.setTargetAtTime(base + rr(0.04, 0.1) * (0.5 + L.c.wind), t, 0.9); p.setTargetAtTime(base, t + rr(1.5, 3.5), 1.4); } catch (e) {}
  }
  function tick() {
    try {
      const L = layer;
      if (!ctx || paused || ctx.state !== 'running' || !L || !musicOn) return;
      const now = T(), ahead = now + 0.4;
      if (L.nextNote < now - 1) resync(L);
      if (L.nextNote < ahead) { melody(L, Math.max(L.nextNote, now + 0.02)); L.nextNote += rr(L.c.gap[0], L.c.gap[1]) / (1 + inten * 1.2); }
      if (L.nextPad < ahead) { pad(L, Math.max(L.nextPad, now)); L.nextPad += rr(14, 28) / (1 + inten * 0.5); }
      if (L.c.drips && L.nextDrip < ahead) { ambDrip(L, Math.max(L.nextDrip, now)); L.nextDrip += rr(2.5, 9); }
      if (L.nextGust < ahead) { gust(L, Math.max(L.nextGust, now)); L.nextGust += rr(8, 20); }
      if (L.c.ticks && L.nextTick < ahead) { ticks(L, Math.max(L.nextTick, now)); L.nextTick += rr(4, 10); }
    } catch (e) {}
  }

  // ---------- public API ----------
  return {
    init() {
      if (dead) return false;
      try {
        if (!ctx) { ctx = new AC(); build(); }
        if (ctx.state !== 'running' && !paused && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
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
      try { applyVol(0.05); } catch (e) {}
    },
    getVolumes() { return { master: vol.master, music: vol.music, sfx: vol.sfx }; },
    play(name, opts) {
      if (dead || !SFX[name]) return;
      if (!ctx) this.init();
      if (!ctx || paused) return;
      if (active > 40 || (active > 24 && LIGHT[name])) return;
      try { SFX[name](opts || {}); } catch (e) {}
    },
    setTension(t) {
      if (!ctx || !tenGain) return;
      t = clamp(+t || 0, 0, 1);
      if (Math.abs(t - tenLast) < 0.006) return;
      tenLast = t;
      const f = 150 + t * 320;
      setP(tenGain.gain, t < 0.05 ? 0 : ((t - 0.05) / 0.95) * 0.045, 0.08);
      setP(tenOsc.frequency, f, 0.08); setP(tenOsc2.frequency, f * 2.005, 0.08);
    },
    setBiome(name) {
      if (!BIOMES[name]) return;
      biomeName = name;
      if (!ctx || dead) return;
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
    stopMusic() { musicOn = false; try { applyVol(0.5); } catch (e) {} },
    resumeMusic() {
      musicOn = true;
      if (!ctx) return;
      try { applyVol(0.8); } catch (e) {}
      if (!layer && biomeName) layer = makeLayer(biomeName); else resync(layer);
    },
    suspend() {
      paused = true;
      try { if (ctx && ctx.suspend) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    },
    resume() {
      paused = false;
      try { if (ctx && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
      resync(layer);
    }
  };
})();
