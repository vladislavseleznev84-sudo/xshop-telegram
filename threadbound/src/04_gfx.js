// THREADBOUND — procedural pixel-art generation (tiles, backgrounds, characters, lights)
const ZONES = {
  A: { void: '#12060c', dark: '#1b0a11', rock: '#3d1619', rim: '#d0592f', rimD: '#7c2b24', accent: '#ff7a3a', amb: '#5b3040', haze: '#6a1f26' },
  B: { void: '#170c08', dark: '#20110b', rock: '#4c2814', rim: '#eba54a', rimD: '#8f4c22', accent: '#ffb04a', amb: '#614230', haze: '#6e3a18' },
  C: { void: '#100a1d', dark: '#1a1230', rock: '#3d2c62', rim: '#c093ee', rimD: '#6e4fa8', accent: '#c59bff', amb: '#4d476e', haze: '#3a2a66' },
  D: { void: '#2b2050', dark: '#2d2152', rock: '#5c4796', rim: '#ffbfe6', rimD: '#9e70cc', accent: '#ffd9f2', amb: '#8d7dac', haze: '#a65a9e' },
};
// Per-level colour sets. keys: [row, zoneKey] keyframes (bottom→top), interpolated. Chapter files register their own sets/themes.
const ZONE_SETS = { cave: { keys: [[160, 'A'], [120, 'A'], [104, 'B'], [84, 'B'], [66, 'C'], [48, 'C'], [34, 'D'], [0, 'D']], style: { A: 'mine', B: 'mine', C: 'crystal', D: 'light' } } };
const BG_THEMES = {}, PROP_STYLES = {}, TILE_TEX = {}, SKINS = {
  // plank / door / lift colours: [outline, highlight, body, shade, support]
  cave: { plank: ['#2a140e', '#e7a35a', '#9a5a2e', '#5a2e1a', '#4a2614'], door: ['#1a0c12', '#4a3030', '#7a5a50', '#2a1818'], lift: ['#2a140e', '#e7a35a', '#8a5a30', '#4a2a18'], glyph: '#ff6a5a' },
};
let ZONE_KEYS = ZONE_SETS.cave.keys, ZONE_STYLE = ZONE_SETS.cave.style, CUR_SKIN = 'cave';
const zoneCache = {};
function setZoneSet(name, skin) { const z = ZONE_SETS[name] || ZONE_SETS.cave; ZONE_KEYS = z.keys; ZONE_STYLE = z.style; CUR_SKIN = skin || name || 'cave'; if (!SKINS[CUR_SKIN]) CUR_SKIN = 'cave'; for (const k in zoneCache) delete zoneCache[k]; }
function skin() { return SKINS[CUR_SKIN] || SKINS.cave; }
function zoneBlendAt(row) { // → {a, b, t} neighbouring zone keys and blend 0..1
  row = Math.max(0, row); let a = ZONE_KEYS[0], b = ZONE_KEYS[0];
  for (let i = 0; i < ZONE_KEYS.length - 1; i++) { if (row <= ZONE_KEYS[i][0] && row >= ZONE_KEYS[i + 1][0]) { a = ZONE_KEYS[i]; b = ZONE_KEYS[i + 1]; break; } }
  if (row > ZONE_KEYS[0][0]) a = b = ZONE_KEYS[0]; if (row < ZONE_KEYS[ZONE_KEYS.length - 1][0]) a = b = ZONE_KEYS[ZONE_KEYS.length - 1];
  return { a: a[1], b: b[1], t: a[0] === b[0] ? 0 : smooth((a[0] - row) / (a[0] - b[0])) };
}
function zoneKeyAt(row) { const z = zoneBlendAt(row); return z.t < 0.5 ? z.a : z.b; }
function styleAt(row) { return ZONE_STYLE[zoneKeyAt(row)] || 'mine'; }
function zoneAt(row) {
  row = Math.max(0, Math.min(400, Math.round(row)));
  if (zoneCache[row]) return zoneCache[row];
  let a = ZONE_KEYS[0], b = ZONE_KEYS[0];
  for (let i = 0; i < ZONE_KEYS.length - 1; i++) { if (row <= ZONE_KEYS[i][0] && row >= ZONE_KEYS[i + 1][0]) { a = ZONE_KEYS[i]; b = ZONE_KEYS[i + 1]; break; } }
  const t = a[0] === b[0] ? 0 : (a[0] - row) / (a[0] - b[0]);
  const za = ZONES[a[1]], zb = ZONES[b[1]], out = { t: smooth(t) };
  for (const k in za) out[k] = mix(za[k], zb[k], out.t);
  out.rgb = {}; for (const k of ['dark', 'rock', 'rim', 'rimD', 'accent']) out.rgb[k] = hex(out[k]);
  return (zoneCache[row] = out);
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function R(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

function buildZoneOnly(lv) { setZoneSet(lv.zoneSet, lv.skin); }
// ───────── tile layer (whole world, pre-rendered once) ─────────
function buildTileLayer(lv) {
  const W = lv.W, H = lv.H, tiles = lv.tiles, PW = W * TS, PH_ = H * TS;
  const cv = mkCanvas(PW, PH_), ctx = cv.getContext('2d');
  const img = ctx.createImageData(PW, PH_); const d = img.data;
  const T = (x, y) => (x < 0 || x >= W ? 1 : y < 0 ? 1 : y >= H ? 0 : tiles[y * W + x]);
  setZoneSet(lv.zoneSet, lv.skin);
  const vis = (t) => (t === T_ROCK || t === T_BRICK || t === T_ILLU || t === T_ICE); // solid-looking
  const open = (x, y) => !vis(T(x, y));
  // distance-to-open in tiles
  const dist = new Uint8Array(W * H).fill(9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) dist[y * W + x] = 0;
  for (let pass = 1; pass <= 6; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (dist[y * W + x] !== 9) continue;
    let m = 9;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; m = Math.min(m, dist[ny * W + nx]); }
    if (m < 9 && m + 1 === pass) dist[y * W + x] = pass;
  }
  const put = (x, y, rgb, a) => { const i = (y * PW + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a === undefined ? 255 : a; };
  for (let ty = 0; ty < H; ty++) {
    const z = zoneAt(ty).rgb;
    for (let tx = 0; tx < W; tx++) {
      const t = T(tx, ty);
      if (!vis(t)) continue;
      const oL = open(tx - 1, ty), oR = open(tx + 1, ty), oU = open(tx, ty - 1), oD = open(tx, ty + 1);
      const oUL = open(tx - 1, ty - 1), oUR = open(tx + 1, ty - 1), oDL = open(tx - 1, ty + 1), oDR = open(tx + 1, ty + 1);
      const dt = dist[ty * W + tx];
      for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
        const X = tx * TS + px, Y = ty * TS + py;
        // distance in px to nearest exposed edge
        let e = 99; let top = false;
        if (oL) e = Math.min(e, px); if (oR) e = Math.min(e, 15 - px);
        if (oU) { if (py < e) top = true; e = Math.min(e, py); } if (oD) e = Math.min(e, 15 - py);
        if (!oL && !oU && oUL) e = Math.min(e, Math.hypot(px, py)); if (!oR && !oU && oUR) e = Math.min(e, Math.hypot(15 - px, py));
        if (!oL && !oD && oDL) e = Math.min(e, Math.hypot(px, 15 - py)); if (!oR && !oD && oDR) e = Math.min(e, Math.hypot(15 - px, 15 - py));
        const depth = Math.min(e, (dt - 1) * 16 + 10 + (e === 99 ? 0 : 0));
        const n1 = hash2(X, Y, 3), n2 = hash2(X >> 2, Y >> 2, 7), n3 = hash2(X >> 3, Y >> 3, 11);
        const nv = (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.16;
        let col;
        if (t === T_ICE) {
          const kk = clamp(depth / 14, 0, 1); col = e < 1 ? (top ? [250, 254, 255] : [205, 238, 255]) : e < 2 ? [176, 220, 252] : mix2([146, 204, 246], [64, 110, 186], kk);
          if (((X + Y * 2) % 23) < 2 && depth > 2) col = mix2(col, [255, 255, 255], 0.4); if (((X * 3 - Y) % 37) < 1 && depth > 3) col = mix2(col, [255, 255, 255], 0.25);
        } else if (t === T_BRICK) {
          const row = Math.floor(py / 4), off = row % 2 ? 4 : 0; const bx = (px + off) % 8; const mortar = py % 4 === 0 || bx === 0;
          const base = mortar ? z.dark : mix2(z.rock, z.rim, 0.22 + nv * 0.5);
          col = mortar ? base : base;
          if (e < 1.5) col = mix2(z.rim, z.rimD, top ? 0 : 0.5);
          else if (!mortar && e < 3) col = mix2(col, z.rim, 0.25);
        } else if (e < 1) col = top ? z.rim : mix2(z.rim, z.rimD, 0.55);
        else if (e < 2) col = mix2(z.rimD, z.rock, 0.35 + (top ? -0.1 : 0.1));
        else if (e < 3.5) col = mix2(z.rock, z.rimD, 0.2 + nv);
        else {
          const k = clamp((depth - 3) / 22, 0, 1); col = mix2(mix2(z.rock, z.dark, 0.35), z.dark, k);
          // strata, glowing ore veins and sparkle in the deep rock so big masses never look flat
          const sv = vnoise(X * 0.07 + Y * 0.025, Y * 0.11, 5), vv = Math.abs(vnoise(X * 0.045, Y * 0.045 + 3, 9) - 0.5);
          if (vv < 0.008 && depth > 9) col = mix2(col, z.accent, 0.2 * (1 - vv / 0.008) + 0.05);
          else if (sv > 0.66 && depth > 6) col = mix2(col, z.rimD, 0.12);
          if (depth > 8 && hash2(X, Y, 77) < 0.0016) col = mix2(z.accent, [255, 255, 255], 0.5);
        }
        { const th = TILE_TEX[ZONE_STYLE[zoneKeyAt(ty)]]; if (th && t !== T_ICE) col = th(col, X, Y, depth, e, top, z, nv, t) || col; }
        // texture
        const tv = 1 + nv * (t === T_BRICK ? 0.5 : 1);
        put(X, Y, [clamp(col[0] * tv, 0, 255), clamp(col[1] * tv, 0, 255), clamp(col[2] * tv, 0, 255)]);
      }
      // illusion hint: faint crack
      if (t === T_ILLU) {
        const a = hex(zoneAt(ty).accent);
        let cx = 3 + ((tx * 7) % 5), cy = 0;
        for (cy = 0; cy < 16; cy++) { cx += (hash2(tx, ty * 16 + cy, 5) > 0.5 ? 1 : -1) * (cy % 3 === 0 ? 1 : 0); const X = tx * TS + clamp(cx, 1, 14), Y = ty * TS + cy; put(X, Y, [a[0] * 0.55 + 20, a[1] * 0.5 + 10, a[2] * 0.55 + 20]); }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  // features drawn with canvas calls: stalactites, pebbles, planks, spikes
  for (let ty = 0; ty < H; ty++) {
    const zc = zoneAt(ty);
    for (let tx = 0; tx < W; tx++) {
      const t = T(tx, ty);
      const r1 = hash2(tx, ty, 21), r2 = hash2(tx, ty, 22), r3 = hash2(tx, ty, 23);
      if (vis(t) && t !== T_BRICK && open(tx, ty + 1) && ty + 1 < H && r1 < 0.55) { // stalactite
        const len = 3 + Math.floor(r2 * 9), cx = tx * TS + 3 + Math.floor(r3 * 10), y0 = (ty + 1) * TS;
        for (let k = 0; k < len; k++) { const wd = Math.max(1, Math.round((len - k) / len * 4)); R(ctx, cx - (wd >> 1), y0 + k, wd, 1, k === 0 ? zc.rimD : mix(zc.rock, zc.dark, k / len)); if (wd > 1) R(ctx, cx - (wd >> 1), y0 + k, 1, 1, zc.rim); }
      }
      if (vis(t) && t !== T_BRICK && open(tx, ty - 1) && ty > 0 && r1 > 0.7) { // pebbles on floor
        const x = tx * TS + 2 + Math.floor(r2 * 11); R(ctx, x, ty * TS - 1, 2, 1, zc.rimD); R(ctx, x + 1, ty * TS - 2, 1, 1, zc.rim);
      }
      if (t === T_PLAT) {
        const x = tx * TS, y = ty * TS;
        const pk = skin().plank;
        R(ctx, x, y, 16, 4, pk[0]); R(ctx, x, y, 16, 1, pk[1]); R(ctx, x, y + 1, 16, 2, pk[2]); R(ctx, x, y + 3, 16, 1, pk[3]);
        R(ctx, x + 5, y + 1, 1, 2, mix(pk[2], pk[0], 0.4)); R(ctx, x + 11, y + 1, 1, 2, mix(pk[2], pk[0], 0.4)); R(ctx, x + 2, y + 1, 1, 1, '#d9d2c4'); R(ctx, x + 13, y + 1, 1, 1, '#d9d2c4');
        if (T(tx - 1, ty) !== T_PLAT) R(ctx, x, y + 4, 2, 3, pk[4]); if (T(tx + 1, ty) !== T_PLAT) R(ctx, x + 14, y + 4, 2, 3, pk[4]);
      }
      if (t === T_SPIKE) {
        const x = tx * TS, y = ty * TS;
        for (let k = 0; k < 4; k++) {
          const bx = x + 1 + k * 4, h = 8 + ((k * 37 + tx * 5) % 3) * 2; 
          for (let r = 0; r < h; r++) { const wd = Math.max(1, Math.round((h - r) / h * 4)); R(ctx, bx + 2 - (wd >> 1), y + 16 - h + r, wd, 1, r < 2 ? '#ffd7c8' : mix('#e0415a', '#5a1030', r / h)); }
          R(ctx, bx + 1, y + 16 - h + 3, 1, h - 4, '#ff8a9c');
        }
      }
    }
  }
  // ---- props: crates, barrels, rails, mushrooms, rubble, chains, cobwebs, beams, wall torches ----
  lv.decor = [];
  const busy = new Set(); for (const e of lv.ents) { const ex = Math.floor(e.x), ey = Math.floor(e.y); const w_ = e.w || 1, h_ = e.h || 1; for (let dy = -1; dy <= h_; dy++) for (let dx = -1; dx <= w_; dx++) busy.add((ex + dx) + ',' + (ey + dy)); }
  const free = (x, y) => !busy.has(x + ',' + y);
  const dark = (c, k) => mix(c, '#000000', k);
  const crate = (x, y, w, h, zc) => { R(ctx, x, y, w, h, '#1a0c08'); R(ctx, x + 1, y + 1, w - 2, h - 2, '#6e4020'); R(ctx, x + 1, y + 1, w - 2, 1, '#b07a42'); R(ctx, x + 1, y + h - 2, w - 2, 1, '#4a2a14'); R(ctx, x + 1, y + 1, 1, h - 2, '#8a5a30'); for (let k = 0; k < w - 2; k++) { R(ctx, x + 1 + k, y + 1 + ((k * (h - 3)) / (w - 2) | 0), 1, 1, '#4a2a14'); } R(ctx, x + 2, y + 2, 1, 1, '#d8c8a8'); R(ctx, x + w - 3, y + h - 3, 1, 1, '#d8c8a8'); };
  const barrel = (x, y, zc) => { R(ctx, x + 1, y, 8, 12, '#1a0c08'); R(ctx, x, y + 2, 10, 8, '#1a0c08'); R(ctx, x + 1, y + 1, 8, 10, '#7a4a24'); R(ctx, x + 1, y + 1, 2, 10, '#b57a40'); R(ctx, x + 7, y + 1, 2, 10, '#4a2a14'); R(ctx, x, y + 3, 10, 1, '#3a2a30'); R(ctx, x, y + 8, 10, 1, '#3a2a30'); R(ctx, x + 2, y + 3, 1, 1, '#d0c8c0'); };
  const shroom = (x, y, zc, n) => { for (let k = 0; k < n; k++) { const sx = x + k * 5 - 4, h = 4 + (k * 7 + x) % 5, col = k % 2 ? zc.accent : mix(zc.accent, '#80ffe8', 0.6); R(ctx, sx + 1, y - h, 1, h, '#4a3a60'); R(ctx, sx - 1, y - h - 2, 5, 2, col); R(ctx, sx, y - h - 3, 3, 1, mix(col, '#ffffff', 0.5)); R(ctx, sx + 1, y - h - 1, 1, 1, '#ffffff'); } lv.decor.push({ x: x, y: y - 6, col: mix(zc.accent, '#80ffe8', 0.4), glow: 1 }); };
  const rubble = (x, y, zc) => { for (let k = 0; k < 6; k++) { const rx = x + k * 2 - 6 + ((k * 5) % 3), rw = 2 + (k % 3), rh = 1 + (k % 2) + (k === 2 ? 1 : 0); R(ctx, rx, y - rh, rw, rh, dark(zc.rock, 0.25)); R(ctx, rx, y - rh, rw, 1, zc.rimD); } };
  const rails = (x, y, tiles) => { R(ctx, x, y - 1, tiles * 16, 1, '#8a8a98'); R(ctx, x, y - 3, tiles * 16, 1, '#5a5a68'); for (let k = 0; k < tiles * 4; k++) { R(ctx, x + k * 4, y - 2, 2, 2, '#3a2418'); } };
  const chain = (x, y, len) => { for (let k = 0; k < len; k++) { R(ctx, x + (k % 2), y + k * 2, 1, 2, k % 2 ? '#8a8aa0' : '#4a4a5e'); } R(ctx, x - 2, y + len * 2, 5, 2, '#3a3a4a'); R(ctx, x - 1, y + len * 2 + 2, 3, 1, '#6a6a7e'); };
  const web = (x, y, dx) => { ctx.globalAlpha = 0.5; for (let k = 0; k < 9; k++) { R(ctx, x + dx * k, y, 1, 1, '#c8c8d8'); R(ctx, x, y + k, 1, 1, '#c8c8d8'); R(ctx, x + dx * (k >> 1), y + k - (k >> 1), 1, 1, '#c8c8d8'); } ctx.globalAlpha = 1; };
  lv.puddles = []; let lastTorch = -99;
  for (let ty = 3; ty < H - 3; ty++) {
    const zc = zoneAt(ty), zone = styleAt(ty), hook = PROP_STYLES[zone];
    for (let tx = 1; tx < W - 1; tx++) {
      const t = T(tx, ty); const r = hash2(tx, ty, 61);
      if (hook) { hook({ ctx, lv, T, open, free, R, mix, hash2, zc, TS, W, H, busy, dark }, tx, ty, t, r); continue; }
      // floors
      if (t === T_ROCK && open(tx, ty - 1) && T(tx, ty - 1) === T_AIR && free(tx, ty - 1) && T(tx - 1, ty - 1) !== T_SPIKE && T(tx + 1, ty - 1) !== T_SPIKE) {
        const fx = tx * TS, fy = ty * TS;
        if (r < 0.035 && zone === 'mine') crate(fx + 2, fy - 12, 12, 12, zc);
        else if (r < 0.055 && zone === 'mine') { crate(fx + 1, fy - 10, 10, 10, zc); crate(fx + 5, fy - 19, 9, 9, zc); }
        else if (r < 0.075 && zone === 'mine') barrel(fx + 3, fy - 12, zc);
        else if (r < 0.12 && zone !== 'mine') shroom(fx + 8, fy, zc, 2 + ((tx * 3 + ty) % 3));
        else if (r < 0.16) rubble(fx + 8, fy, zc);
        else if (r > 0.9 && r < 0.93 && zone !== 'light' && T(tx - 1, ty - 1) === T_AIR && T(tx + 1, ty - 1) === T_AIR && T(tx, ty - 1) === T_AIR) lv.puddles.push({ x: fx + 2, y: fy - 1, w: 12, c: zc.accent });
        else if (r < 0.19 && zone === 'mine' && T(tx + 1, ty) === T_ROCK && T(tx + 1, ty - 1) === T_AIR && free(tx + 1, ty - 1)) rails(fx, fy, 2);
      }
      // ceilings
      if (t === T_ROCK && T(tx, ty + 1) === T_AIR && ty + 1 < H) {
        const cx_ = tx * TS + 8, cy_ = (ty + 1) * TS;
        if (r < 0.03 && zone !== 'light' && free(tx, ty + 1)) chain(cx_ - 1, cy_, 3 + ((tx * 7 + ty) % 5));
        if (T(tx - 1, ty + 1) === T_ROCK && free(tx, ty + 1) && r > 0.7 && zone === 'mine') web(tx * TS, cy_, 1);
        if (T(tx + 1, ty + 1) === T_ROCK && free(tx, ty + 1) && r > 0.7 && r < 0.78 && zone === 'mine') web(tx * TS + 15, cy_, -1);
      }
      // wall torches (mine + crystal lamps)
      if (t === T_ROCK && ty - lastTorch > 6 && ty < H - 6 && r < 0.018 && free(tx, ty) && zone !== 'light') {
        const side = T(tx + 1, ty) === T_AIR && T(tx + 1, ty - 1) === T_AIR ? 1 : T(tx - 1, ty) === T_AIR && T(tx - 1, ty - 1) === T_AIR ? -1 : 0;
        if (side && T(tx + side, ty + 1) === T_AIR) {
          const bx = side > 0 ? (tx + 1) * TS : tx * TS - 1; R(ctx, bx - (side > 0 ? 0 : 3), ty * TS + 8, 4, 2, '#2a140e'); R(ctx, bx - (side > 0 ? -1 : 2), ty * TS + 3, 2, 6, '#3a1c10'); R(ctx, bx - (side > 0 ? 0 : 3), ty * TS + 2, 4, 2, '#1c0e0a');
          lv.decor.push({ x: bx + (side > 0 ? 2 : -2), y: ty * TS + 1, col: zone === 'mine' ? '#ff9a4a' : '#c59bff', torch: 1 }); lastTorch = ty; }
      }
    }
  }
  // timber arches across wide open spans (very dark, so they never read as platforms)
  for (let ty = 8; ty < H - 6; ty += 1) {
    if (ty > 112 || ty < 70) { if (!(ty > 118 || (ty > 84 && ty < 112))) continue; }
    for (let tx = 2; tx < W - 8; tx++) {
      if (!(T(tx - 1, ty) === T_ROCK && T(tx, ty) === T_AIR) || hash2(tx, ty, 71) > 0.05) continue;
      let x2 = tx; while (x2 < W - 1 && T(x2, ty) === T_AIR && T(x2, ty - 1) === T_ROCK) x2++;
      if (T(x2, ty) !== T_ROCK || x2 - tx < 6 || x2 - tx > 14) continue; let clear = true; for (let q = tx; q < x2 && clear; q++) if (!free(q, ty)) clear = false; if (!clear) continue;
      const zc = zoneAt(ty); const wc = mix('#1a0c08', zc.rimD, 0.2), wl = mix(wc, zc.rim, 0.3);
      R(ctx, tx * TS, ty * TS, (x2 - tx) * TS, 5, wc); R(ctx, tx * TS, ty * TS, (x2 - tx) * TS, 1, wl); R(ctx, tx * TS, ty * TS + 5, (x2 - tx) * TS, 1, dark(wc, 0.5));
      for (let k = 0; k < 8; k++) { R(ctx, tx * TS + k, ty * TS + 5 + k, 2, 1, wc); R(ctx, x2 * TS - k - 2, ty * TS + 5 + k, 2, 1, wc); }
      R(ctx, tx * TS, ty * TS - 2, 4, 9, wc); R(ctx, x2 * TS - 4, ty * TS - 2, 4, 9, wc);
    }
  }
  // glowing crystal clusters on ceilings / floors (also used as soft light sources)
  for (let ty = 2; ty < H - 1; ty++) for (let tx = 1; tx < W - 1; tx++) {
    const t = T(tx, ty); if (t !== T_ROCK) continue;
    const r = hash2(tx, ty, 41); const down = open(tx, ty + 1), up = open(tx, ty - 1);
    if (!(down || up) || r > 0.05) continue;
    const zc = zoneAt(ty); const dir = down ? 1 : -1; const bx = tx * TS + 3 + Math.floor(hash2(tx, ty, 42) * 9); const by = down ? (ty + 1) * TS : ty * TS - 1;
    const n = 2 + Math.floor(hash2(tx, ty, 43) * 3);
    for (let k = 0; k < n; k++) {
      const len = 3 + Math.floor(hash2(tx + k, ty, 44) * 6), ox = bx + k * 2 - n, lean = (k - n / 2) * 0.35;
      for (let i = 0; i < len; i++) { const x = Math.round(ox + lean * i), y = by + dir * i; R(ctx, x, y, i < len - 1 ? 2 : 1, 1, i === len - 1 ? '#ffffff' : mix(zc.accent, '#ffffff', i / len * 0.6)); R(ctx, x, y, 1, 1, mix(zc.accent, '#000000', 0.35)); }
    }
    lv.decor.push({ x: bx, y: by + dir * 3, col: zc.accent });
  }
  return cv;
}
function vnoise(x, y, seed) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(x0, y0, seed), b = hash2(x0 + 1, y0, seed), c = hash2(x0, y0 + 1, seed), d = hash2(x0 + 1, y0 + 1, seed); return lerp(lerp(a, b, sx), lerp(c, d, sx), sy); }
function mix2(a, b, t) { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

// ───────── seamless parallax backgrounds ─────────
function buildBgLayers(key) {
  const z = ZONES[key]; const S = 512;
  const far = mkCanvas(S, S), mid = mkCanvas(S, S), fg = mkCanvas(S, 96), arch = mkCanvas(S, S);
  const rnd = rng(key.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) * 977);
  if (BG_THEMES[key]) { const fgb0 = mkCanvas(S, 80); BG_THEMES[key]({ far, mid, fg, arch, fgb: fgb0, z, S, rnd, R, mix, hash2, mkCanvas, lerp, clamp }); return { far, mid, fg, fgb: fgb0, arch }; }
  const wrap = (ctx, fn, ox, oy) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  // far: soft glow + columns
  let c = far.getContext('2d');
  for (let i = 0; i < 9; i++) {
    const x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 90;
    wrap(c, (dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, z.haze + '66'); g.addColorStop(1, z.haze + '00'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); });
  }
  for (let i = 0; i < 7; i++) {
    const x = rnd() * S, w = 26 + rnd() * 40; const col = mix(z.void, z.rock, 0.35 + rnd() * 0.25);
    wrap(c, (dx, dy) => { if (dy) return; R(c, x + dx, 0, w, S, col); R(c, x + dx, 0, 2, S, mix(col, z.rim, 0.25)); for (let k = 0; k < 14; k++) R(c, x + dx + rnd() * w, rnd() * S, 2 + rnd() * 4, 1, mix(col, z.dark, 0.6)); });
  }
  // stalactites hanging in far layer
  for (let i = 0; i < 12; i++) {
    const x = rnd() * S, len = 30 + rnd() * 100, wd = 8 + rnd() * 14; const col = mix(z.void, z.rock, 0.5);
    wrap(c, (dx, dy) => { if (dy) return; for (let k = 0; k < len; k += 2) { const w2 = Math.max(2, Math.round(wd * (1 - k / len))); R(c, x + dx - w2 / 2, (i * 41) % 400 + k, w2, 2, col); } });
  }
  // arch: ruined arcades & buttresses between far and mid (depth)
  c = arch.getContext('2d');
  { const acol = mix(z.void, z.rock, 0.55), alit = mix(acol, z.rim, 0.35);
    for (let i = 0; i < 4; i++) {
      const cx = (i * 140 + rnd() * 60) | 0, r = 34 + (rnd() * 26 | 0), cy = (60 + rnd() * 300) | 0, th = 7;
      for (let a = 0; a <= 180; a += 2) { const rad = a * Math.PI / 180; for (let k = 0; k < th; k++) { const rr_ = r - k; const x = cx - Math.cos(rad) * rr_, y = cy - Math.sin(rad) * rr_; for (const dx of [-S, 0, S]) R(c, x + dx, y, 2, 2, k === 0 ? alit : acol); } }
      for (const sx of [cx - r, cx + r - th]) for (const dx of [-S, 0, S]) { R(c, sx + dx, cy, th, 90 + (rnd() * 60 | 0), acol); R(c, sx + dx, cy, 1, 100, alit); }
      for (const dx of [-S, 0, S]) R(c, cx - r + dx - 6, cy + 90, r * 2 + 12, 5, acol);
    }
    for (let i = 0; i < 18; i++) { const x = rnd() * S, y = rnd() * S; R(c, x, y, 2 + (rnd() * 4 | 0), 1, alit); }
    for (let i = 0; i < 7; i++) { const x = rnd() * S, y = rnd() * S, w = 3 + (rnd() * 3 | 0); R(c, x, y, w, w, z.accent); R(c, x - 1, y - 1, w + 2, w + 2, mix(acol, z.accent, 0.25)); }
  }
  // mid: timber scaffolds / crystals
  c = mid.getContext('2d');
  const wood = (k) => mix(z.dark, '#6a3a1e', k), woodL = mix(z.rimD, '#c98a4a', 0.4);
  if (key === 'A' || key === 'B') {
    for (let i = 0; i < 6; i++) {
      const x = Math.round(rnd() * S / 8) * 8, w = 6;
      R(c, x, 0, w, S, wood(0.5)); R(c, x, 0, 1, S, woodL); R(c, x + w - 1, 0, 1, S, wood(0.15));
      for (let k = 0; k < S; k += 48 + Math.floor(rnd() * 20)) R(c, x - 1, k, w + 2, 3, wood(0.7));
    }
    for (let i = 0; i < 9; i++) { // horizontal beams & braces
      const y = Math.round(rnd() * S / 8) * 8, x = rnd() * S, len = 70 + rnd() * 120;
      R(c, x, y, len, 5, wood(0.55)); R(c, x, y, len, 1, woodL);
      for (let k = 0; k < 28; k++) R(c, x + k * 3 - 14 + (k % 2), y + 5 + k, 2, 1, wood(0.45)); // brace
    }
    for (let i = 0; i < 5; i++) { // tiny hanging lanterns
      const x = rnd() * S, y = rnd() * S;
      R(c, x, y - 18, 1, 18, wood(0.3)); R(c, x - 2, y, 5, 5, '#2a140e'); R(c, x - 1, y + 1, 3, 3, z.accent); R(c, x, y + 2, 1, 1, '#fff2c8');
    }
  } else {
    for (let i = 0; i < 10; i++) { // crystal columns hanging/rising
      const x = rnd() * S, y = rnd() < 0.5 ? 0 : S, len = 60 + rnd() * 140, w = 10 + rnd() * 16;
      const col = mix(z.dark, z.rock, 0.7);
      wrap(c, (dx, dy) => { if (dy) return; const dir = y === 0 ? 1 : -1; for (let k = 0; k < len; k++) { const ww = Math.max(2, Math.round(w * (1 - k / len))); R(c, x + dx - ww / 2, y + dir * k - (dir < 0 ? 1 : 0), ww, 1, k % 7 === 0 ? mix(col, z.accent, 0.5) : col); R(c, x + dx - ww / 2, y + dir * k, 1, 1, mix(col, z.rim, 0.6)); } });
    }
    for (let i = 0; i < 40; i++) { const x = rnd() * S, y = rnd() * S; R(c, x, y, 1, 1, z.accent); }
    if (key === 'D') { // distant snowy peaks
      for (let i = 0; i < 4; i++) {
        const x = i * 150 + rnd() * 40, h = 90 + rnd() * 70, w = 120 + rnd() * 60;
        for (let k = 0; k < h; k++) { const ww = Math.round(w * (k / h)); R(c, x - ww / 2, S - h + k, ww, 1, mix('#6a56a8', '#c9a8ee', 1 - k / h)); if (k < h * 0.22) R(c, x - ww / 2, S - h + k, ww, 1, '#f4eaff'); }
      }
    }
  }
  // foreground silhouettes (hang from the top of screen)
  c = fg.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = rnd() * S, len = 20 + rnd() * 70, w = 8 + rnd() * 18;
    for (let k = 0; k < len; k++) { const ww = Math.max(1, Math.round(w * (1 - k / len))); for (const dx of [-S, 0, S]) R(c, x + dx - ww / 2, k, ww, 1, '#05010a'); }
  }
  for (let x = 0; x < S; x += 4) { const h = 3 + Math.round(hash2(x, 1, 9) * 6); R(c, x, 0, 4, h, '#05010a'); }
  const fgb = mkCanvas(S, 80); c = fgb.getContext('2d');
  for (let i = 0; i < 7; i++) { const x = rnd() * S, h = 14 + rnd() * 26, w = 60 + rnd() * 90; for (let k = 0; k < h; k++) { const ww = Math.round(w * Math.sqrt(1 - ((h - k) / h) ** 2)); for (const dx of [-S, 0, S]) R(c, x + dx - ww / 2, 80 - h + k, ww, 1, '#05010a'); } }
  for (let x = 0; x < S; x += 3) { const h = 4 + Math.round(hash2(x, 7, 9) * 8); R(c, x, 80 - h, 3, h, '#05010a'); }
  return { far, mid, fg, fgb, arch };
}

// ───────── lights ─────────
const lightCache = {};
function lightSprite(color, soft) {
  const k = color + (soft || '');
  if (lightCache[k]) return lightCache[k];
  const S = 128, c = mkCanvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  const [r, gg, b] = hex(color);
  g.addColorStop(0, `rgba(${r},${gg},${b},1)`); g.addColorStop(soft ? 0.25 : 0.35, `rgba(${r},${gg},${b},${soft ? 0.55 : 0.6})`);
  g.addColorStop(0.7, `rgba(${r},${gg},${b},0.18)`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return (lightCache[k] = c);
}

// ───────── characters ─────────
const CPAL = {
  sol: { out: '#3a2447', body: '#f7e7c6', shade: '#dcbf92', hi: '#fff8e2', acc: '#ffd23f', accD: '#e29a1a', eye: '#2a1a33', glow: '#ffe9a0', cheek: '#ffb347' },
  umbra: { out: '#0a0a1f', body: '#303a8a', shade: '#1b1f55', hi: '#5560c0', acc: '#9a63ff', accD: '#5a34b8', eye: '#b8f6ff', glow: '#b9a0ff', cheek: '#6fe3ff' },
};
function blobRows(w, h) {
  // returns [{x0,x1}] per row (top→bottom) for a rounded creature body
  const rows = [];
  for (let y = 0; y < h; y++) {
    const cy = h * 0.46, ry = y < cy ? cy : h - cy;
    const k = (y + 0.5 - cy) / (ry + 0.2);
    let hw = (w / 2) * Math.sqrt(Math.max(0, 1 - k * k * (y < cy ? 1 : 0.55)));
    hw = Math.max(hw, y >= h - 2 ? w * 0.33 : 0);
    rows.push(hw);
  }
  return rows;
}
// pose: {sx,sy (squash/stretch), foot:[lx,ly,rx,ry], armL, armR, eyes:'open'|'closed'|'x'|'happy', tilt, flash, alpha, bob}
function drawCreature(ctx, id, fx, fy, face, pose, t) {
  const P = CPAL[id], sol = id === 'sol';
  const sx = pose.sx || 1, sy = pose.sy || 1;
  const bw = Math.round(12 * sx), bh = Math.round(11 * sy);
  const bob = pose.bob || 0;
  const fcx = Math.round(fx), by = Math.round(fy - 2 + bob); // feet column / bottom of the body
  const lean = pose.lean || 0, shk = pose.shake || 0; const bx = fcx + lean + shk;
  const top = by - bh, cxp = bx;
  const rows = blobRows(bw, bh);
  const flash = pose.flash;
  const C = (c) => (flash ? '#ffffff' : c);
  ctx.globalAlpha = pose.alpha === undefined ? 1 : pose.alpha;
  const mv = Math.max(-1, Math.min(1, (pose.vx || 0) / 90)); // scarf / tail drift
  // ── tail (Umbra): three segments with a glowing tip; Sol has a tiny warm tail flick
  if (!sol) {
    for (let k = 0; k < 4; k++) { const wv = Math.sin(t * 3.2 - k * 0.9) * (1 + k * 0.5); const tx = cxp - face * (6 + k * 2) - Math.round(mv * k), ty = by - 4 - k * 2 + Math.round(wv * 0.6);
      R(ctx, tx - 1, ty - 1, 3, 3, C(P.out)); R(ctx, tx, ty, 2, 2, C(k === 3 ? '#c8b0ff' : P.shade)); if (k === 3) R(ctx, tx, ty, 1, 1, C('#ffffff')); }
  } else { const wv = Math.round(Math.sin(t * 5) * 1); R(ctx, cxp - face * 7, by - 5 + wv, 2, 2, C(P.out)); R(ctx, cxp - face * 7, by - 5 + wv, 1, 1, C(P.acc)); }
  // ── feet
  const f = pose.foot || [0, 0, 0, 0];
  R(ctx, fcx - 5 + f[0], by - 1 + f[1], 4, 3, C(P.out)); R(ctx, fcx - 4 + f[0], by - 1 + f[1], 2, 2, C(P.accD));
  R(ctx, fcx + 1 + f[2], by - 1 + f[3], 4, 3, C(P.out)); R(ctx, fcx + 2 + f[2], by - 1 + f[3], 2, 2, C(P.acc));
  // ── body: outline → base → shading (lit from the upper left) with a dither band
  for (let y = 0; y < bh; y++) { const hw = rows[y]; const x0 = Math.round(cxp - hw), w = Math.round(hw * 2); if (w > 0) R(ctx, x0 - 1, top + y, w + 2, 1, C(P.out)); }
  R(ctx, cxp - 3, top - 1, 6, 1, C(P.out));
  for (let y = 0; y < bh; y++) {
    const hw = rows[y]; const x0 = Math.round(cxp - hw), w = Math.round(hw * 2); if (w <= 0) continue;
    const k = y / bh; const base = k > 0.6 ? P.shade : P.body;
    R(ctx, x0, top + y, w, 1, C(base));
    if (k > 0.5 && k <= 0.64) for (let q = 0; q < w; q += 2) R(ctx, x0 + q + (y & 1), top + y, 1, 1, C(P.shade)); // dither
    if (k < 0.42) { const hl = Math.max(2, Math.round(w * 0.34)); R(ctx, x0 + (face > 0 ? 1 : w - 1 - hl), top + y, hl, 1, C(P.hi)); }
    if (k > 0.3) R(ctx, x0 + (face > 0 ? w - 1 : 0), top + y, 1, 1, C(sol ? '#c9a878' : '#232a6e')); // shadow-side rim
  }
  if (!sol) R(ctx, cxp + face * 2, top + 1, 2, 1, C(P.hi)); else R(ctx, cxp - face * 3, top + 2, 1, 1, C('#ffffff'));
  // belly marking
  if (sol) { R(ctx, cxp - 2, top + bh - 5, 4, 3, C(P.hi)); R(ctx, cxp - 1, top + bh - 4, 2, 1, C('#fff')); }
  else { R(ctx, cxp - 1 + face, top + bh - 6, 1, 4, C(P.acc)); R(ctx, cxp - 3 + face, top + bh - 5, 1, 2, C(P.accD)); R(ctx, cxp + 2 + face, top + bh - 5, 1, 2, C(P.accD)); R(ctx, cxp + face, top + bh - 7, 1, 1, C('#d8c8ff')); }
  // ── scarf: a bright band with a fluttering end — instantly tells them apart
  const sc1 = pose.scarf ? pose.scarf[0] : sol ? '#ffcf3f' : '#9a63ff', sc2 = pose.scarf ? pose.scarf[1] : sol ? '#e2931a' : '#5a34b8';
  const sy0 = top + Math.round(bh * 0.5); const sw = Math.round(rows[Math.min(bh - 1, Math.round(bh * 0.5))] * 2);
  R(ctx, cxp - (sw >> 1) - 1, sy0, sw + 2, 2, C(P.out)); R(ctx, cxp - (sw >> 1), sy0, sw, 1, C(sc1)); R(ctx, cxp - (sw >> 1), sy0 + 1, sw, 1, C(sc2));
  { const fl = Math.sin(t * 7 + (sol ? 0 : 1.7)); const ex = cxp - face * ((sw >> 1) + 1), dir = -face; for (let k = 0; k < 3; k++) { const ox = ex + dir * (k + Math.round(-mv * 1.5 * face * -1)) , oy = sy0 + 1 + Math.round(fl * (k * 0.6)) + (k > 1 ? 1 : 0); R(ctx, ox, oy, 2, 2, C(P.out)); R(ctx, ox, oy, 1, 1, C(sc1)); } }
  // ── head tuft / ears
  const sw2 = Math.sin(t * 3) > 0.6 ? 1 : 0, ew = Math.round(Math.sin(t * 2.3 + 1) > 0.9 ? 1 : 0);
  if (sol) {
    R(ctx, cxp - 1 - sw2, top - 5, 3, 5, C(P.out)); R(ctx, cxp - sw2, top - 4, 1, 4, C(P.acc)); R(ctx, cxp + 1 - sw2, top - 7, 3, 3, C(P.out)); R(ctx, cxp + 1 - sw2, top - 6, 2, 2, C('#fff4b0')); R(ctx, cxp + 2 - sw2, top - 6, 1, 1, C('#ffffff'));
  } else {
    R(ctx, cxp - 6, top - 4 - ew, 4, 5, C(P.out)); R(ctx, cxp - 5, top - 3 - ew, 2, 4, C(P.accD)); R(ctx, cxp - 5, top - 3 - ew, 1, 2, C(P.acc));
    R(ctx, cxp + 2, top - 4, 4, 5, C(P.out)); R(ctx, cxp + 3, top - 3, 2, 4, C(P.accD)); R(ctx, cxp + 4, top - 3, 1, 2, C(P.acc));
  }
  // ── eyes (glossy): big, with a highlight; Umbra's glow in the dark
  const lk = pose.look || [0, 0]; const ey = top + Math.round(bh * 0.3) + lk[1]; const ex = cxp + face * 2 + lk[0];
  const mode = pose.eyes || 'open';
  const eo = [ex - 4 + (face > 0 ? 1 : 0), ex + 1 + (face > 0 ? 1 : 0)];
  if (mode === 'open') {
    for (const e of eo) { if (sol) { R(ctx, e, ey, 2, 4, C(P.eye)); R(ctx, e + (face > 0 ? 1 : 0), ey, 1, 1, '#ffffff'); R(ctx, e + (face > 0 ? 0 : 1), ey + 3, 1, 1, '#6a5a8a'); } else { R(ctx, e - 1, ey - 1, 4, 5, C('#242a78')); R(ctx, e, ey, 2, 3, C(P.eye)); R(ctx, e, ey, 1, 1, '#ffffff'); R(ctx, e + 1, ey + 2, 1, 1, C('#6fe3ff')); } }
  } else if (mode === 'closed') { for (const e of eo) { R(ctx, e - 1, ey + 2, 4, 1, C(P.out)); } }
  else if (mode === 'happy') { for (const e of eo) { R(ctx, e - 1, ey + 2, 1, 1, C(P.out)); R(ctx, e, ey + 1, 2, 1, C(P.out)); R(ctx, e + 2, ey + 2, 1, 1, C(P.out)); } }
  else if (mode === 'x') { for (const e of eo) { R(ctx, e, ey, 1, 1, C(P.out)); R(ctx, e + 2, ey, 1, 1, C(P.out)); R(ctx, e + 1, ey + 1, 1, 1, C(P.out)); R(ctx, e, ey + 2, 1, 1, C(P.out)); R(ctx, e + 2, ey + 2, 1, 1, C(P.out)); } }
  if (mode === 'open' || mode === 'happy') { R(ctx, ex - 5 + (face > 0 ? 1 : 0), ey + 4, 2, 1, C(P.cheek)); R(ctx, ex + 3 + (face > 0 ? 1 : 0), ey + 4, 2, 1, C(P.cheek)); if (sol) { R(ctx, ex - 5 + (face > 0 ? 1 : 0), ey + 5, 2, 1, C('#ff9a60')); R(ctx, ex + 3 + (face > 0 ? 1 : 0), ey + 5, 2, 1, C('#ff9a60')); } }
  // ── tiny mouth (adds expression: gasp, laugh, yawn, smile)
  if (pose.mouth && mode !== 'x') { const mxp = Math.round((eo[0] + eo[1]) / 2) + 1, myp = ey + 5, mo = '#3a1a30';
    if (pose.mouth === 'o') R(ctx, mxp - 1, myp, 2, 2, C(mo));
    else if (pose.mouth === 'open') { R(ctx, mxp - 1, myp, 3, 2, C(mo)); R(ctx, mxp, myp + 1, 1, 1, C('#ff7a8a')); }
    else if (pose.mouth === 'smile') { R(ctx, mxp - 1, myp, 1, 1, C(P.out)); R(ctx, mxp, myp + 1, 1, 1, C(P.out)); R(ctx, mxp + 1, myp, 1, 1, C(P.out)); }
    else if (pose.mouth === 'wavy') { R(ctx, mxp - 1, myp + (shk ? 1 : 0), 1, 1, C(mo)); R(ctx, mxp, myp + (shk ? 0 : 1), 1, 1, C(mo)); R(ctx, mxp + 1, myp + (shk ? 1 : 0), 1, 1, C(mo)); } }
  // ── arms
  const arm = (side, a) => {
    if (a === undefined || a === null) return;
    const ax = cxp + side * (bw / 2 - 0.5), ay = top + bh * 0.55;
    const ox = Math.round(ax + side * 1), oy = Math.round(ay - a * 4);
    R(ctx, ox - 1, oy - 1, 3, 3, C(P.out)); R(ctx, ox, oy - 1, 1, 2, C(P.body)); R(ctx, ox, oy + 1, 1, 1, C(P.acc));
  };
  arm(-1, pose.armL); arm(1, pose.armR);
  ctx.globalAlpha = 1;
  return { hx: cxp, hy: top + Math.round(bh * 0.4), top };
}
// pose by animation state
function poseFor(c, t, world) {
  const a = c.anim, T = c.animT, p = { sx: 1, sy: 1, foot: [0, 0, 0, 0], eyes: 'open', bob: 0, armL: -1, armR: -1, vx: c.vx };
  const blink = (Math.sin(t * 1.3 + (c.id === 'sol' ? 0 : 2)) > 0.985) || (Math.floor(t * 0.7 + (c.id === 'sol' ? 0 : 1.3)) % 5 === 0 && (t * 0.7) % 1 < 0.08);
  if (blink) p.eyes = 'closed';
  switch (a) {
    case 'idle': p.bob = Math.round(Math.sin(t * 2.2 + (c.id === 'umbra' ? 1.4 : 0)) * 0.5 + 0.3); p.sy = 1 + Math.sin(t * 2.2) * 0.02; break;
    case 'walk': case 'run': {
      const sp = a === 'run' ? 14 : 9; const ph = Math.sin(T * sp);
      p.foot = [0, ph > 0 ? -1 : 0, 0, ph > 0 ? 0 : -1]; p.bob = Math.abs(ph) > 0.7 ? -1 : 0; p.armL = ph * 0.8; p.armR = -ph * 0.8; if (a === 'run') p.sx = 0.96; break;
    }
    case 'jump': p.sy = 1.15; p.sx = 0.9; p.foot = [0, 1, 0, 1]; p.armL = p.armR = 1; break;
    case 'fall': p.sy = 1.1; p.sx = 0.94; p.foot = [-1, 0, 1, 0]; p.armL = p.armR = 0.9; p.eyes = 'open'; break;
    case 'land': { const k = 1 - Math.min(1, T / 0.14); p.sy = 1 - 0.2 * k * Math.max(0.5, c.impact); p.sx = 1 + 0.2 * k; break; }
    case 'climb': p.armL = p.armR = 1.2; p.foot = [0, Math.sin(T * 10) > 0 ? -1 : 0, 0, Math.sin(T * 10) > 0 ? 0 : -1]; p.sy = 1.08; break;
    case 'swing': p.armL = p.armR = 1.2; p.foot = [Math.sin(T * 5), 1, -Math.sin(T * 5), 1]; p.sy = 1.08; break;
    case 'interact': p.armR = 1; p.armL = 0.4; p.sx = 1.04; break;
    case 'damage': p.eyes = 'x'; p.flash = Math.floor(T * 20) % 2 === 0; break;
    case 'death': p.eyes = 'x'; p.alpha = Math.max(0, 1 - c.dead * 0.7); p.sy = 0.9; break;
    case 'celebrate': { const hop = Math.abs(Math.sin(T * 7)); p.bob = -Math.round(hop * 5); p.armL = p.armR = 1.3; p.eyes = 'happy'; p.foot = [0, 1, 0, 1]; break; }
    case 'sleep': p.eyes = 'closed'; p.sy = 0.82; p.sx = 1.15; p.bob = Math.round(Math.sin(t * 1.4) * 0.5 + 0.5); break;
  }
  if (c.id === 'umbra' && c.shade > 0) p.alpha = 0.55;
  return p;
}
