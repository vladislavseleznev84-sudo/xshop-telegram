// Node sanity check for src/08_audio.js using a fake WebAudio context.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raw = fs.readFileSync(path.join(__dirname, '../src/08_audio.js'), 'utf8');
// Strict pass: disable the error-swallowing guard() in play() and the scheduler so hidden bugs surface.
const strictSrc = raw.replace('const SAFE = true;', 'const SAFE = false;');
if (strictSrc === raw) { console.error('FAIL: strict patch did not apply'); process.exit(1); }
let src = raw;
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('FAIL:', m); } };

function P(v) {
  return {
    value: v, ev: [],
    // `final` = value the param settles at after all scheduled events (exact for set/linear, asymptotic for target)
    get final() { const e = this.ev[this.ev.length - 1]; return e ? e.v : this.value; },
    get finalExact() { const e = this.ev[this.ev.length - 1]; return e ? e.k !== 'target' : true; },
    setValueAtTime(x, t) { chk(x, t); this.ev.push({ k: 'set', v: x, t }); return this; },
    linearRampToValueAtTime(x, t) { chk(x, t); this.ev.push({ k: 'lin', v: x, t }); return this; },
    exponentialRampToValueAtTime(x, t) { chk(x, t); if (!(x > 0)) throw new Error('exp ramp to ' + x); this.ev.push({ k: 'exp', v: x, t }); return this; },
    setTargetAtTime(x, t, tc) { chk(x, t); if (!(tc > 0)) throw new Error('bad tc'); this.ev.push({ k: 'target', v: x, t }); return this; },
    cancelScheduledValues(t) { chk(0, t); this.ev = this.ev.filter(e => e.t < t); return this; },
    cancelAndHoldAtTime() { throw new Error('cancelAndHoldAtTime is missing on older iOS'); }
  };
}
function chk(x, t) { if (!isFinite(x) || !isFinite(t) || t < 0) throw new Error('non-finite param value/time ' + x + ' @ ' + t); }
let nodes = 0, starts = 0;
function node(extra) {
  nodes++;
  return Object.assign({
    outs: [],
    connect(d) { if (!d) throw new Error('connect(undefined)'); this.outs.push(d); return d; },
    disconnect() {}
  }, extra);
}
function source() {
  let started = false;
  return node({
    frequency: P(440), detune: P(0), playbackRate: P(1), type: 'sine', buffer: null, loop: false,
    start(t) { if (started) throw new Error('double start'); started = true; starts++; },
    stop() { if (!started) throw new Error('stop before start'); }
  });
}
let lastCtx = null;
class FakeCtx {
  constructor() { this.currentTime = 0; this.sampleRate = 44100; this.state = 'suspended'; this.destination = node({}); this.gains = []; lastCtx = this; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { return Promise.resolve(); }
  createGain() { const g = node({ gain: P(1) }); this.gains.push(g); return g; }
  createOscillator() { return source(); }
  createBufferSource() { return source(); }
  createBiquadFilter() { return node({ type: 'lowpass', frequency: P(350), Q: P(1), gain: P(0) }); }
  createBuffer(ch, len, sr) {
    if (!(len > 0) || !(ch > 0)) throw new Error('bad buffer');
    const d = Array.from({ length: ch }, () => new Float32Array(len));
    return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: i => d[i] };
  }
  createConvolver() { return node({ buffer: null, normalize: true }); }
  createDelay() { return node({ delayTime: P(0) }); }
  createDynamicsCompressor() { return this.comp = node({ threshold: P(-24), knee: P(30), ratio: P(12), attack: P(0.003), release: P(0.25) }); }
  createStereoPanner() { return node({ pan: P(0) }); }
  createWaveShaper() { return node({ curve: null }); }
}

let intervalFn = null;
const fakeSetInterval = fn => { intervalFn = fn; return 1; };
const timeouts = [];
const fakeSetTimeout = fn => { timeouts.push(fn); return timeouts.length; };
const flush = () => { while (timeouts.length) timeouts.shift()(); };
const load = win => new Function('window', 'setInterval', 'clearInterval', 'setTimeout', src + '\n;return TBAudio;')(win, fakeSetInterval, () => {}, fakeSetTimeout);

const NAMES = ['step', 'jump_sol', 'jump_umbra', 'land', 'pulse', 'shade', 'lever', 'plate', 'door', 'lantern', 'shard', 'relic',
  'checkpoint', 'death', 'respawn', 'swap', 'ui', 'ui_ok', 'drip', 'crumble', 'lift', 'wake', 'win', 'rope_snap_soft'];
const pick2 = i => ['jump', 'land', 'swap', 'joy', 'spring'][i % 5];
const API = ['voice', 'voiceKinds','init', 'setVolumes', 'getVolumes', 'play', 'setTension', 'setBiome', 'setIntensity', 'setWind', 'stopMusic', 'resumeMusic', 'suspend', 'resume'];

for (const mode of ['normal', 'strict']) {
src = mode === 'strict' ? strictSrc : raw;
try {
  // 1) No WebAudio available: everything is a no-op
  const A0 = load({});
  API.forEach(k => ok(typeof A0[k] === 'function', 'missing ' + k));
  ok(A0.init() === false, 'init without WebAudio should return false');
  NAMES.forEach(n => A0.play(n)); A0.setBiome('cave'); A0.setTension(0.5); A0.stopMusic(); A0.resumeMusic(); A0.suspend(); A0.resume();
  ok(JSON.stringify(A0.getVolumes()) === JSON.stringify({ master: 0.8, music: 0.6, sfx: 0.8 }), 'defaults');

  // 2) Fake context (webkit prefix path)
  const A = load({ webkitAudioContext: FakeCtx });
  A.setBiome('cave'); // before init: deferred
  ok(A.init() === true, 'init true'); ok(A.init() === true, 'init repeat');
  ok(lastCtx.state === 'running', 'resumed');
  NAMES.forEach(n => { A.play(n); A.play(n, { vol: 0.5, pan: -0.7, pitch: 1.3 }); A.play(n, { vol: 2, pan: 5, pitch: -1 }); });
  A.play('nope'); A.play(undefined); A.play('toString'); A.play('__proto__', {});
  flush(); lastCtx.currentTime += 1;
  // rate limiting: 20 calls in the same instant -> at most 3 voices (expect exactly 1)
  let maxPer = 0;
  for (let i = 0; i < 6; i++) { lastCtx.currentTime += 0.5; const s0 = starts; A.play('step'); maxPer = Math.max(maxPer, starts - s0); flush(); }
  ok(maxPer > 0, 'single step starts sources');
  lastCtx.currentTime += 1;
  { const s0 = starts; for (let i = 0; i < 20; i++) A.play('step'); const v = (starts - s0) / maxPer; ok(v <= 1, 'step rate limit: ' + v + ' voices from 20 same-instant calls'); flush(); }
  // per-name voice cap: steps every 70 ms without voices being freed -> capped at 3
  lastCtx.currentTime += 1;
  { const s0 = starts; for (let i = 0; i < 20; i++) { lastCtx.currentTime += 0.07; A.play('step'); } ok(starts - s0 <= 3 * maxPer, 'step voice cap 3: ' + (starts - s0) + ' sources'); }
  { const s0 = starts; for (let i = 0; i < 10; i++) { lastCtx.currentTime += 0.2; A.play('rope_snap_soft'); } ok(starts - s0 <= 3, 'rope cap 1: ' + (starts - s0)); }
  flush();
  { lastCtx.currentTime += 1; const n1 = nodes; A.play('step'); ok(nodes > n1, 'step plays again after voices freed'); flush(); }
  // 200 calls at a frame rate do not explode
  { const n0 = nodes; for (let i = 0; i < 200; i++) { lastCtx.currentTime += 0.016; A.play('step'); A.play('drip'); A.play('land'); if (i % 30 === 0) flush(); } ok(nodes - n0 < 200 * 12, 'frame-rate spam bounded: ' + (nodes - n0)); flush(); }
  // volumes: master gain node is the one feeding the compressor
  const masterG = lastCtx.gains.find(g => g.outs.includes(lastCtx.comp));
  ok(!!masterG, 'found master gain');
  const before = masterG.gain.final;
  A.setVolumes({ master: 0.3 }); ok(Math.abs(masterG.gain.final - before) > 1e-6 && masterG.gain.final > 0, 'setVolumes changes master gain');
  const busFinals = () => lastCtx.gains.filter(g => g.outs.includes(masterG)).map(g => g.gain.final).join(',');
  const b0 = busFinals(); A.setVolumes({ music: 0.1, sfx: 0.4 }); ok(busFinals() !== b0, 'setVolumes changes music/sfx bus gains');
  for (let i = 0; i < 50; i++) A.setVolumes({ master: i / 50 }); // slider drag
  A.setVolumes({ master: 0 });
  ok(masterG.gain.final === 0 && masterG.gain.finalExact, 'volume 0 -> master gain exactly 0 (' + masterG.gain.final + ')');
  ok(A.getVolumes().master === 0, 'getVolumes reflects 0');
  { const s0 = starts; lastCtx.currentTime += 1; A.play('ui'); ok(starts === s0, 'no voices at master 0'); }
  A.setVolumes({ master: 0.8, music: 0.6, sfx: 0.8 });
  // setBiome every frame: same value creates no nodes
  A.setBiome('cave'); { const n0 = nodes; for (let i = 0; i < 100; i++) A.setBiome('cave'); ok(nodes === n0, 'setBiome same value creates nodes: ' + (nodes - n0)); }
  // generative music node budget (~10 nodes/s)
  { flush(); const n0 = nodes, sec = 300; for (let s = 0; s < sec * 4; s++) { lastCtx.currentTime += 0.25; intervalFn && intervalFn(); if (s % 8 === 0) flush(); }
    const rate = (nodes - n0) / sec; ok(rate <= 10, 'music nodes/s ' + rate.toFixed(2)); console.log('cave music nodes/s:', rate.toFixed(2)); flush(); }
  A.setVolumes({ master: 0.5, music: 0.2, sfx: 1 }); A.setVolumes({ music: 'x', sfx: 3 }); A.setVolumes(null);
  const v = A.getVolumes(); ok(v.master === 0.5 && v.music === 0.2 && v.sfx === 1, 'setVolumes ' + JSON.stringify(v));
  for (let i = 0; i <= 100; i++) { A.setTension(i / 100); A.setTension(NaN); }
  const run = sec => { for (let s = 0; s < sec * 4; s++) { lastCtx.currentTime += 0.25; intervalFn && intervalFn(); if (s % 8 === 0) flush(); } flush(); };
  ok(typeof intervalFn === 'function', 'scheduler installed');
  ['cave', 'forest', 'sky', 'city', 'source', 'cave', 'bogus'].forEach(b => {
    A.setBiome(b); A.setIntensity(Math.random()); A.setWind(Math.random()); run(5); const n0 = nodes; run(120);
    const rate = (nodes - n0) / 120; ok(rate <= 12, b + ' music nodes/s ' + rate.toFixed(2)); if (mode === 'normal') console.log(b + ' music nodes/s:', rate.toFixed(2));
  });
  A.setIntensity(1); run(60); A.setIntensity(0);
  A.stopMusic(); run(10); A.resumeMusic(); run(10);
  A.suspend(); run(5); A.play('ui'); A.resume(); lastCtx.state = 'running'; run(10);
  // iOS 'interrupted' state: play is a no-op, init/resume try to resume
  lastCtx.state = 'interrupted'; { const s0 = starts; lastCtx.currentTime += 1; A.play('ui'); ok(starts === s0, 'no play while interrupted'); }
  A.init(); ok(lastCtx.state === 'running', 'init resumes from interrupted');
  lastCtx.state = 'interrupted'; A.resume(); ok(lastCtx.state === 'running', 'resume() calls ctx.resume');
  console.log('nodes created:', nodes);

  // 2b) hero voices: every who x kind, rate limit, interrupts, volume 0
  {
    const KINDS = ['jump', 'land', 'hurt', 'death', 'pulse', 'shade', 'shard', 'joy', 'hug', 'worry', 'swap', 'spring', 'effort', 'rescue', 'cheer', 'yawn', 'hum', 'gasp', 'call', 'giggle', 'wow', 'think'];
    const V0 = load({}); ok(V0.voice('sol', 'jump') === false, 'voice without WebAudio is a no-op');
    const V = load({ AudioContext: FakeCtx }); ok(typeof V.voice === 'function', 'voice() api'); V.init();
    const vk = V.voiceKinds(); KINDS.forEach(k => ok(vk.includes(k), 'voice kind exists: ' + k));
    for (const w of ['sol', 'umbra']) for (const k of KINDS) {
      lastCtx.currentTime += 2; const s0 = starts, n0 = nodes; const r = V.voice(w, k, { vol: 0.8, pan: w === 'sol' ? -0.5 : 0.5, pitch: 1.1 });
      ok(r === true && starts > s0, 'voice ' + w + ' ' + k + ' plays'); ok(nodes - n0 <= 40, 'voice ' + w + ' ' + k + ' is light: ' + (nodes - n0) + ' nodes'); flush();
    }
    lastCtx.currentTime += 2;
    ok(V.voice('bob', 'jump') === false && V.voice('sol', 'nope') === false && V.voice('sol', 'toString') === false && V.voice('umbra', '__proto__') === false && V.voice() === false, 'bad who/kind ignored');
    ok(V.voice('sol', 'jump', { vol: 9, pan: 7, pitch: -2 }) === true, 'out-of-range opts are clamped'); lastCtx.currentTime += 2; ok(V.voice('umbra', 'hum', 'x') === true, 'non-object opts ok'); flush();
    // rate limit: one utterance per hero, >= 0.9 s apart (non-critical)
    lastCtx.currentTime += 3; ok(V.voice('sol', 'jump') === true, 'rate limit: first voice');
    lastCtx.currentTime += 0.3; ok(V.voice('sol', 'joy') === false, 'rate limit: 0.3 s later blocked');
    ok(V.voice('umbra', 'joy') === true, 'rate limit: the other hero is independent');
    lastCtx.currentTime += 0.4; ok(V.voice('sol', 'wow') === false, 'rate limit: 0.7 s later still blocked');
    lastCtx.currentTime += 0.3; ok(V.voice('sol', 'wow') === true, 'rate limit: 1.0 s later allowed');
    flush(); lastCtx.currentTime += 3;
    { let n = 0; for (let i = 0; i < 100; i++) { lastCtx.currentTime += 0.05; if (V.voice('sol', pick2(i))) n++; if (i % 10 === 0) flush(); } ok(n >= 3 && n <= 6, 'spam 100 calls / 5 s -> ' + n + ' voices'); }
    // critical reactions interrupt; the same outcry does not stack
    flush(); lastCtx.currentTime += 3; ok(V.voice('sol', 'yawn') === true, 'yawn');
    lastCtx.currentTime += 0.2; ok(V.voice('sol', 'joy') === false, 'busy hero ignores non-critical');
    ok(V.voice('sol', 'hurt') === true, 'hurt interrupts yawn'); ok(V.voice('sol', 'hurt') === false, 'same outcry not stacked');
    lastCtx.currentTime += 0.4; ok(V.voice('sol', 'death') === true, 'death interrupts hurt'); ok(V.voice('umbra', 'gasp') === true, 'partner gasps');
    lastCtx.currentTime += 0.1; ok(V.voice('sol', 'land') === false, 'nothing right after a death cry'); flush();
    // volume: sfx 0 or master 0 -> silent (no sources started)
    lastCtx.currentTime += 3; V.setVolumes({ sfx: 0 }); { const s0 = starts; ok(V.voice('sol', 'cheer') === false && V.voice('umbra', 'hurt') === false && starts === s0, 'sfx volume 0 -> voices silent'); }
    V.setVolumes({ sfx: 0.8, master: 0 }); { const s0 = starts; lastCtx.currentTime += 3; ok(V.voice('sol', 'cheer') === false && starts === s0, 'master volume 0 -> voices silent'); }
    V.setVolumes({ master: 0.8 }); lastCtx.currentTime += 3; ok(V.voice('sol', 'cheer') === true, 'voices back after volume restored');
    // the voice bus sits inside the sfx bus, ~-8 dB
    const mg = lastCtx.gains.find(g => g.outs.includes(lastCtx.comp)), sfxB = lastCtx.gains.find(g => g.outs.includes(mg) && g.outs.length === 1 && lastCtx.gains.some(h => h.outs.includes(g) && h.gain.value < 0.6 && h.gain.value > 0.2));
    const vb = sfxB && lastCtx.gains.find(h => h.outs.includes(sfxB) && h.gain.value < 0.6 && h.gain.value > 0.2);
    ok(!!vb && vb.gain.value <= 0.45, 'voice bus feeds the sfx bus at <= 0.45 (' + (vb && vb.gain.value) + ')');
    // suspended context: no voice, tries to resume
    flush(); lastCtx.state = 'suspended'; lastCtx.currentTime += 3; ok(V.voice('umbra', 'jump') === false, 'no voice while suspended'); ok(lastCtx.state === 'running', 'voice() kicks resume');
    V.suspend(); lastCtx.currentTime += 3; ok(V.voice('umbra', 'jump') === false, 'no voice while app paused'); V.resume(); lastCtx.state = 'running';
    lastCtx.currentTime += 3; ok(V.voice('umbra', 'jump') === true, 'voice after resume'); flush();
  }

  // 3) Old iOS: no StereoPanner (PannerNode fallback) and no panner at all
  class OldCtx extends FakeCtx { }
  OldCtx.prototype.createStereoPanner = undefined;
  OldCtx.prototype.createPanner = function () { return node({ panningModel: 'HRTF', setPosition(x, y, z) { if (!isFinite(x + y + z)) throw new Error('bad pos'); } }); };
  const B = load({ webkitAudioContext: OldCtx }); ok(B.init() === true, 'old init');
  NAMES.forEach(n => { lastCtx.currentTime += 0.3; B.play(n, { pan: -0.8 }); }); B.setBiome('cave'); run(20);
  class NoPanCtx extends FakeCtx { }
  NoPanCtx.prototype.createStereoPanner = undefined;
  const C = load({ AudioContext: NoPanCtx }); ok(C.init() === true, 'nopan init');
  NAMES.forEach(n => { lastCtx.currentTime += 0.3; C.play(n, { pan: 0.8 }); }); C.setBiome('forest'); run(20);
} catch (e) { fail++; console.error('THREW (' + mode + '):', e && e.stack || e); }
}

console.log(fail ? fail + ' failure(s)' : 'audio_check OK');
process.exit(fail ? 1 : 0);
