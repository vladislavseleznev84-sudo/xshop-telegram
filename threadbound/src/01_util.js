// THREADBOUND — utilities
const TS = 16; // tile size in px
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// cheap 2D hash noise 0..1
function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + (seed || 0) * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mix(c1, c2, t) {
  const a = hex(c1), b = hex(c2);
  const r = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return '#' + r.map((v) => v.toString(16).padStart(2, '0')).join('');
}
