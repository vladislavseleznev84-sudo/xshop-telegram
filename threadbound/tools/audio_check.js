// Node sanity check for src/08_audio.js using a fake WebAudio context.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raw = fs.readFileSync(path.join(__dirname, '../src/08_audio.js'), 'utf8');
// Strict pass: remove the error-swallowing try/catch in play() and the scheduler so hidden bugs surface.
const strictSrc = raw.replace('try { SFX[name](opts || {}); } catch (e) {}', 'SFX[name](opts || {});')
  .replace('function tick() {\n    try {', 'function tick() {\n    {').replace('    } catch (e) {}\n  }\n\n  // ---------- public API', '    }\n  }\n\n  // ---------- public API');
if (strictSrc.split('catch (e) {}').length >= raw.split('catch (e) {}').length - 1) { console.error('FAIL: strict patch did not apply'); process.exit(1); }
let src = raw;
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('FAIL:', m); } };

function P(v) {
  return {
    value: v,
    setValueAtTime(x, t) { chk(x, t); return this; },
    linearRampToValueAtTime(x, t) { chk(x, t); return this; },
    exponentialRampToValueAtTime(x, t) { chk(x, t); if (!(x > 0)) throw new Error('exp ramp to ' + x); return this; },
    setTargetAtTime(x, t, tc) { chk(x, t); if (!(tc > 0)) throw new Error('bad tc'); return this; },
    cancelScheduledValues() { return this; }
  };
}
function chk(x, t) { if (!isFinite(x) || !isFinite(t) || t < 0) throw new Error('non-finite param value/time ' + x + ' @ ' + t); }
let nodes = 0;
function node(extra) {
  nodes++;
  return Object.assign({
    connect(d) { if (!d) throw new Error('connect(undefined)'); return d; },
    disconnect() {}
  }, extra);
}
function source() {
  let started = false;
  return node({
    frequency: P(440), detune: P(0), playbackRate: P(1), type: 'sine', buffer: null, loop: false,
    start(t) { if (started) throw new Error('double start'); started = true; },
    stop() { if (!started) throw new Error('stop before start'); }
  });
}
let lastCtx = null;
class FakeCtx {
  constructor() { this.currentTime = 0; this.sampleRate = 44100; this.state = 'suspended'; this.destination = node({}); lastCtx = this; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { return Promise.resolve(); }
  createGain() { return node({ gain: P(1) }); }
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
  createDynamicsCompressor() { return node({ threshold: P(-24), knee: P(30), ratio: P(12), attack: P(0.003), release: P(0.25) }); }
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
const API = ['init', 'setVolumes', 'getVolumes', 'play', 'setTension', 'setBiome', 'setIntensity', 'setWind', 'stopMusic', 'resumeMusic', 'suspend', 'resume'];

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
  const n0 = nodes; for (let i = 0; i < 200; i++) A.play('step'); ok(nodes - n0 < 200 * 8, 'step voice cap limits nodes'); flush();
  const n1 = nodes; A.play('step'); ok(nodes > n1, 'step plays again after voices freed');
  A.setVolumes({ master: 0.5, music: 0.2, sfx: 1 }); A.setVolumes({ music: 'x', sfx: 3 }); A.setVolumes(null);
  const v = A.getVolumes(); ok(v.master === 0.5 && v.music === 0.2 && v.sfx === 1, 'setVolumes ' + JSON.stringify(v));
  for (let i = 0; i <= 100; i++) { A.setTension(i / 100); A.setTension(NaN); }
  const run = sec => { for (let s = 0; s < sec * 4; s++) { lastCtx.currentTime += 0.25; intervalFn && intervalFn(); if (s % 8 === 0) flush(); } flush(); };
  ok(typeof intervalFn === 'function', 'scheduler installed');
  ['cave', 'forest', 'sky', 'city', 'source', 'cave', 'bogus'].forEach(b => {
    A.setBiome(b); A.setIntensity(Math.random()); A.setWind(Math.random()); run(60);
  });
  A.setIntensity(1); run(60); A.setIntensity(0);
  A.stopMusic(); run(10); A.resumeMusic(); run(10);
  A.suspend(); run(5); A.play('ui'); A.resume(); lastCtx.state = 'running'; run(10);
  console.log('nodes created:', nodes);
} catch (e) { fail++; console.error('THREW (' + mode + '):', e && e.stack || e); }
}

console.log(fail ? fail + ' failure(s)' : 'audio_check OK');
process.exit(fail ? 1 : 0);
