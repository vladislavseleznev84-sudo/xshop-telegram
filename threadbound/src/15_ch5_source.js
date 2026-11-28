// THREADBOUND — Chapter V: THE SOURCE («Источник») — the final chapter
// Level + theme + story, all in this one file. LEVELS[4] = buildLevel5.
// New mechanics: gravity zones (walk on the ceiling), the thread as a puzzle element (resonator crystals), everything combined.
// Ten chambers climbing from the Landing (row 194) to the Source (row ~26).

function buildLevel5() {
  const W = 64, H = 200;
  const tiles = new Uint8Array(W * H).fill(T_ROCK);
  const ents = [];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = v; };
  const fill = (x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, v); };
  const air = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_AIR);
  const rock = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ROCK);
  const plat = (x, y, w) => fill(x, y, x + w - 1, y, T_PLAT);
  const spikes = (x1, y, x2) => fill(x1, y, x2, y, T_SPIKE);
  const illu = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ILLU);
  const E = (o) => { ents.push(o); return o; };
  const bloom = (x, y, w) => E({ t: 'ghost', x, y, w, perm: true });
  const spring = (x, y, w, power) => E({ t: 'spring', x, y, w: w || 2, power: power || 480 });
  const grav = (x, y, w, h) => E({ t: 'grav', x, y, w, h, dir: -1 });
  const sign = (x, y, text) => E({ t: 'sign', x, y, text });
  const mural = (x, y, text) => E({ t: 'mural', x, y, text });
  const shard = (x, y, id) => E({ t: 'shard', x, y, id });
  let cpN = 0; const cp = (x, y) => E({ t: 'cp', x, y, id: ++cpN });

  // ───────── C1 · THE LANDING (floor row 194) ─────────
  air(2, 182, 61, 193);
  rock(15, 193, 16, 193);                                  // a little bump
  air(22, 194, 23, 196); spikes(22, 196, 23, 196);          // two-tile pit with thorns
  shard(22.5, 190.5, 's1');
  cp(28, 193);                                             // cp 1
  rock(33, 191, 46, 193);                                  // ledge A: 3 up (Umbra: thread)
  spring(39, 190, 2);                                 // light spring → island B
  rock(42, 186, 53, 187);                                  // island B (5 above ledge A)
  shard(47, 184.2, 's2');
  plat(54, 184, 3); plat(52, 182, 3); plat(51, 180, 4);                      // planks up to the garden
  // ───────── C2 · THE GARDEN OF LIGHT (floor row 180): bloom bridge + bloom ladder + secret ─────────
  air(3, 167, 60, 179); air(51, 180, 60, 181);
  cp(47, 179);                                             // cp 2
  sign(44, 179, 'Спящие цветы. ✦ Соль будит их — и они остаются навсегда');
  air(30, 180, 37, 181);                                   // a chasm in the floor; flowers bridge it
  bloom(30, 180, 4); bloom(34, 180, 4);
  shard(33.5, 177.6, 's3');
  air(4, 164, 10, 179);                                    // the ladder shaft up to C3
  [[7, 178], [4, 176], [8, 174], [4, 172], [8, 170], [4, 168], [8, 166]].forEach((p) => bloom(p[0], p[1], 3));
  mural(12, 179, 'Свет видит сквозь камень. Тьма — сквозь свет.');
  rock(3, 167, 3, 179); air(1, 169, 2, 171); illu(3, 169, 3, 171);              // secret 1: a pocket behind a cracked wall
  E({ t: 'relic', x: 1, y: 171, id: 'r1', text: 'Я помню тепло. Оно открыло глаза — и увидело мир.' });
  // ───────── C3 · THE WELL OF FALLING LIGHT (floor row 164): the first gravity zone ─────────
  air(3, 152, 60, 163); plat(4, 164, 7);
  cp(14, 163);                                             // cp 3
  sign(21, 163, 'Здесь свет падает ВВЕРХ. Шагни в поток — и иди по потолку. ⇄ — сменить героя');
  rock(24, 152, 37, 156);                                  // ceiling block: its underside (row 157) is the new floor
  rock(28, 160, 30, 163);                                  // a wall too high to climb
  grav(27, 157, 5, 7);
  shard(29.5, 158.6, 's4');
  shard(44, 161, 's5');
  air(54, 146, 60, 166);                                   // the lift shaft
  E({ t: 'lift', x: 54, y: 164, w: 4, x2: 54, y2: 146, auto: true, oneway: true, speed: 50, pause: 2.4 });
  sign(50, 163, 'Платформа света: ждите, пока она вернётся');
  // ───────── C4 · THE FIELD OF THORNS (floor row 146): crossing on the ceiling, two flights and a stepping-stone ─────────
  air(3, 128, 60, 145);
  cp(48, 145);                                             // cp 4
  air(29, 146, 34, 148); spikes(29, 148, 34, 148);          // thorn field 1
  air(19, 146, 24, 148); spikes(19, 148, 24, 148);          // thorn field 2   (the island between: x 25..28)
  rock(16, 128, 36, 138);                                  // ceiling: underside at row 139
  rock(31, 139, 31, 139); rock(21, 139, 21, 139);          // two hanging blocks: hop over them
  grav(29, 139, 6, 9); grav(19, 139, 6, 9);
  sign(40, 145, 'Шипы внизу. Над ними — потолок: шагни в поток. Прыжок на потолке уходит ВНИЗ');
  sign(27, 145, '⚓ — напарник ждёт, ⇄ — сменить героя. Переходите по очереди');
  E({ t: 'relic', x: 33, y: 142.5, id: 'r2', text: 'Он разделил себя — чтобы никогда не остаться одним.' });
  cp(12, 145);                                             // cp 5
  air(3, 126, 9, 127);
  for (let i = 0; i < 10; i++) plat(i % 2 === 0 ? 4 : 7, 144 - i * 2, 3);   // stairs of light to C5
  shard(8, 135, 's6');
  // ───────── C5 · THE FIRST RESONANCE (floor row 126): the thread rings a crystal ─────────
  air(3, 114, 60, 125);
  cp(13, 125);                                             // cp 6
  sign(18, 125, 'Кристалл-резонатор звенит, когда нить проходит сквозь него. Один — выше, другой — ниже');
  plat(28, 124, 3); plat(31, 122, 3); rock(34, 121, 41, 122);
  E({ t: 'sensor', x: 36, y: 123, w: 3, h: 2, ch: 'res5', latch: true });
  rock(45, 114, 46, 125); air(45, 122, 46, 125);
  E({ t: 'door', x: 45, y: 122, w: 2, h: 4, ch: 'res5' });
  shard(38, 119.5, 's7');
  cp(53, 125);                                             // cp 7
  spring(49, 125, 2);
  rock(53, 121, 60, 122);                                  // Q1 (5 above the floor)
  spring(56, 120, 2);
  rock(47, 116, 51, 117);                                  // Q2
  spring(47, 115, 2);
  air(61, 118, 63, 120); E({ t: 'gate', x: 61, y: 118, w: 1, h: 3 });   // secret 2: shadow gate
  E({ t: 'relic', x: 62, y: 120, id: 'r3', text: 'Мы вернёмся. Мы обязательно вернёмся.' });
  mural(58, 120, 'Тень проходит там, где свет отступает.');
  // ───────── C6 · THE REST (floor row 111): a quiet balcony under the stars ─────────
  air(3, 98, 60, 110); air(45, 111, 60, 113);
  rock(3, 111, 44, 113);
  cp(24, 110);                                             // cp 8 — the fire of memory: the rest scene
  shard(34, 108.4, 's8');
  shard(12, 108.4, 's10');
  mural(30, 110, 'Они молчат. Но нить дрожит в такт двум сердцам.');
  for (let i = 0; i < 6; i++) plat(i % 2 === 0 ? 4 : 7, 109 - i * 2, 3);       // stairs up (S 109..99)
  // ───────── C7 · THE CHOIR OF ISLANDS (floor row 98): moving islands ─────────
  air(3, 87, 60, 97);
  rock(10, 98, 22, 100);                                   // I0
  cp(14, 97);                                              // cp 9
  E({ t: 'lift', x: 23, y: 98, w: 4, x2: 29, y2: 98, auto: true, oneway: true, speed: 36, pause: 2 });
  rock(33, 98, 46, 100);                                   // I1
  cp(36, 97);                                              // cp 10
  sign(31, 97, 'Острова поют по очереди. Подожди свой — и шагни');
  E({ t: 'lift', x: 48, y: 98, w: 4, x2: 48, y2: 92, auto: true, oneway: true, speed: 30, pause: 2.4 });
  rock(52, 92, 60, 94);                                    // I2
  shard(42, 94.6, 's9');
  // ───────── C8 · TWO WORLDS (floor row 84): one hero on the ceiling, one on the floor — the thread rings between ─────────
  air(10, 77, 52, 78);                                     // the upper corridor (gravity pulls up)
  air(10, 81, 52, 83);                                     // the lower corridor
  air(53, 77, 60, 83); air(53, 84, 60, 91); plat(53, 84, 8);// the arrival chamber
  [[56, 90], [58, 88], [56, 86]].forEach((p) => plat(p[0], p[1], 3));   // stairs up from C7
  air(3, 77, 9, 83);                                       // the far chamber
  plat(53, 82, 3); plat(55, 80, 3); rock(58, 79, 60, 83);  // stairs to the pedestal of light (its top is inside the flow)
  grav(10, 77, 51, 2);
  sign(54, 83, 'Один — по потолку, другой — по полу. Нить звенит в кристаллах между вами. ⚓ — напарник ждёт / следует');
  E({ t: 'sensor', x: 44, y: 79, w: 3, h: 2, ch: 'c8a', latch: true });
  E({ t: 'door', x: 42, y: 81, w: 1, h: 3, ch: 'c8a' }); E({ t: 'door', x: 42, y: 77, w: 1, h: 2, ch: 'c8a' });
  E({ t: 'sensor', x: 33, y: 79, w: 3, h: 2, ch: 'c8b', latch: true });
  E({ t: 'door', x: 31, y: 81, w: 1, h: 3, ch: 'c8b' }); E({ t: 'door', x: 31, y: 77, w: 1, h: 2, ch: 'c8b' });
  E({ t: 'sensor', x: 22, y: 79, w: 3, h: 2, ch: 'c8c', latch: true });
  E({ t: 'door', x: 20, y: 81, w: 1, h: 3, ch: 'c8c' }); E({ t: 'door', x: 20, y: 77, w: 1, h: 2, ch: 'c8c' });
  shard(30, 82.4, 's11'); shard(48, 78.2, 's12');
  cp(55, 83);                                              // cp 11
  cp(4, 83);                                               // cp 12
  // ───────── C9 · THE GRAVITY STAIRCASE (floor row 62) ─────────
  air(3, 44, 60, 76); air(3, 62, 9, 83);
  rock(10, 67, 60, 76);
  E({ t: 'lift', x: 6, y: 84, w: 4, x2: 6, y2: 62, auto: true, oneway: true, speed: 44, pause: 2.4 });
  air(6, 84, 9, 84);                                       // the lift's pit
  rock(10, 62, 25, 66);                                    // G0
  cp(12, 61);                                              // cp 13
  rock(18, 50, 38, 54); grav(20, 55, 6, 7);                // stage 1 column + ceiling
  rock(26, 57, 46, 66);                                    // G1
  cp(30, 56);                                              // cp 14
  rock(38, 44, 58, 49); grav(40, 50, 6, 7);                // stage 2
  rock(46, 52, 60, 66);                                    // G2
  rock(42, 50, 43, 50);                                    // a hanging block in stage 2: hop over it
  cp(58, 51);                                              // cp 15
  // ───────── C10 · THE SOURCE ─────────
  for (let y = 6; y <= 29; y++) for (let x = 0; x < W; x++) { const a = (x - 40) / 20.5, b = (y - 19) / 13.5; if (a * a + b * b <= 1) set(x, y, T_AIR); }
  air(48, 30, 51, 49); air(48, 52, 51, 52);
  E({ t: 'lift', x: 48, y: 52, w: 4, x2: 48, y2: 30, auto: true, oneway: true, speed: 40, pause: 3 });
  rock(35, 29, 45, 29); rock(37, 28, 43, 28); rock(39, 27, 41, 27);
  shard(30, 27, 's13'); shard(50, 24, 's14');
  cp(47, 29);                                              // cp 16
  E({ t: 'exit', x: 40, y: 25, ending: true });

  const start = { sol: { x: 6 * TS, y: 193 * TS }, umbra: { x: 8.5 * TS, y: 193 * TS } };
  return { id: 5, W, H, tiles, ents, start, name: 'Источник', biome: 'source', zoneSet: 'source', skin: 'source', startRow: 194, exitRow: 26, links: [
      [32, 194, 34, 191, 'hoist C1 (3-tile ledge)'], [40, 191, 43, 186, 'spring C1'],
      [26, 164, 36, 164, 'gravity: over the wall C3'], [55, 164, 55, 146, 'lift C3→C4'],
      [35, 146, 18, 146, 'gravity: two ceiling flights over the thorns C4'],
      [50, 126, 43, 111, 'spring chain C5 (three springs)'],
      [22, 98, 33, 98, 'lift H1 C7'], [46, 98, 52, 92, 'lift V1 C7'],
      [8, 84, 8, 62, 'lift C8→C9'], [19, 62, 46, 52, 'gravity staircase C9 (two flips)'], [49, 52, 49, 30, 'lift to the Source'],
    ], help: {
      1: 'Вперёд, через шипы. Умбра — ниже: Соль наверху держит кнопку нити, и она подтянется. Пружина — бегом.',
      2: 'Цветы спят. ✦ Соль будит их рядом — мост и лестница вырастут навсегда.',
      3: 'Шагни в поток света — он перевернёт мир. Иди по потолку мимо стены, потом ⇄ и веди второго.',
      4: 'Шипы можно перейти только по потолку. Прыжок на потолке уходит вниз. ⚓ — пусть напарник ждёт.',
      5: 'Лестницу света — вверх. Дальше будет кристалл-резонатор.',
      6: 'Один встаёт на уступ, другой остаётся внизу (⚓): нить пройдёт сквозь кристалл — дверь откроется.',
      7: 'Три пружины подряд: прыгай на каждую и держи направление.',
      8: 'Отдохните. Огонь памяти — и ступени наверх слева.',
      9: 'Острова движутся сами. Подожди свой — и шагни.',
      10: 'Подъёмник справа. Ступай на него, когда он вернётся.',
      11: 'Взойди на пьедестал света — он поднимет к потолку. Другой остаётся внизу (⚓), потом снова «следовать».',
      12: 'Подъёмник света — слева. Заходите оба.',
      13: 'Шагни в поток — потолок станет полом. Выходи на уступ за ним.',
      14: 'Второй поток. Прыгай через выступ на потолке.',
      15: 'Подъёмник к Источнику. Он совсем рядом.',
      16: 'Подойдите к Сердцу — вместе.',
    } };
}
LEVELS[4] = buildLevel5;

// ═════════════════════════════ THEME: the place where the Heart was born ═════════════════════════════
Object.assign(ZONES, {
  // X1 — void-blue base: deep indigo crystal, turquoise runes
  X1: { void: '#050824', dark: '#0d1240', rock: '#2a3a8a', rim: '#8ee4ff', rimD: '#4c66cc', accent: '#5af0ff', amb: '#5e6eb8', haze: '#2c4cc0' },
  // X2 — the golden middle: violet stone, molten-gold light
  X2: { void: '#180d38', dark: '#2a1a56', rock: '#5f4698', rim: '#ffe49c', rimD: '#ac8cd6', accent: '#ffd36a', amb: '#a28ac8', haze: '#d08a40' },
  // X3 — the blinding summit: pale lilac crystal, white light
  X3: { void: '#3a2e72', dark: '#4e4290', rock: '#8e82ca', rim: '#ffffff', rimD: '#cfc0ff', accent: '#e6fff4', amb: '#e0d8f6', haze: '#fff2d6' },
});
ZONE_SETS.source = { keys: [[200, 'X1'], [136, 'X1'], [112, 'X2'], [70, 'X2'], [46, 'X3'], [0, 'X3']], style: { X1: 'source', X2: 'source', X3: 'source' } };
SKINS.source = {
  plank: ['#0a1648', '#e4fdff', '#62cef0', '#2c62b6', '#1a3a7c'],          // glass-crystal planks
  door: ['#0a0a2c', '#3c4cac', '#a4d0ff', '#1a2266'],                       // sealed crystal
  lift: ['#0a1648', '#fff4cc', '#c8a6ff', '#6a4cb8'],                       // platforms of light
  glyph: '#ff9ae8',
};
const SRC_RUNES = [
  ['..#..', '.###.', '#.#.#', '..#..', '#.#.#', '.###.', '..#..'],
  ['#...#', '##.##', '#.#.#', '..#..', '#.#.#', '##.##', '#...#'],
  ['.###.', '#...#', '..#..', '.###.', '..#..', '#...#', '.###.'],
  ['#####', '..#..', '.###.', '#.#.#', '.###.', '..#..', '#####'],
  ['.#.#.', '#####', '.#.#.', '..#..', '.#.#.', '#####', '.#.#.'],
];
TILE_TEX.source = (col, X, Y, depth, e, top, z, nv, t) => {
  if (t === T_BRICK) return;
  let r = col[0], g = col[1], b = col[2];
  if (e >= 2.5) {
    // luminous crystal lattice: faint diagonal facet edges and lens-shaped glints
    const a = (X + Y) % 20, c2 = (X - Y + 4000) % 20;
    if (a === 0 || c2 === 0) { r *= 1.16; g *= 1.16; b *= 1.2; }
    else if (((X >> 2) + (Y >> 2)) % 7 === 0 && depth > 4) { r *= 1.05; g *= 1.05; b *= 1.08; }
    // faint glowing runes deep inside the stone
    if (depth > 7) {
      const tx = X >> 4, ty = Y >> 4;
      if (hash2(tx, ty, 91) < 0.05) {
        const gx = (X & 15) - 5, gy = (Y & 15) - 4;
        if (gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && SRC_RUNES[(tx * 7 + ty * 3) % 5][gy][gx] === '#') {
          const k = 0.5; r = r * (1 - k) + z.accent[0] * k; g = g * (1 - k) + z.accent[1] * k; b = b * (1 - k) + z.accent[2] * k;
        }
      }
    }
  }
  return [r, g, b];
};
PROP_STYLES.source = (h, tx, ty, t, r) => {
  const ctx = h.ctx, R = h.R, mix = h.mix, zc = h.zc, T = h.T;
  const x0 = tx * 16, y0 = ty * 16;
  if (tx === 1 && ty === 3) {                                // gravity wells: light curtains + chevrons so the flow reads at a glance
    for (const e of h.lv.ents) if (e.t === 'grav') {
      const zx = e.x * 16, zy = e.y * 16, zw = e.w * 16, zh = e.h * 16;
      ctx.globalAlpha = 0.7;
      for (let k = 0; k < zh; k += 2) { R(ctx, zx, zy + k, 1, 1, '#d2b4ff'); R(ctx, zx + zw - 1, zy + k, 1, 1, '#d2b4ff'); }
      ctx.globalAlpha = 0.5; R(ctx, zx, zy, zw, 1, '#c8a0ff'); R(ctx, zx, zy + zh - 1, zw, 1, '#c8a0ff');
      ctx.globalAlpha = 0.85;
      for (let cx = zx + 8; cx < zx + zw - 4; cx += 20) for (let j = 0; j < 3; j++) { R(ctx, cx - j, zy + 3 + j, 1, 1, '#f0e0ff'); R(ctx, cx + j, zy + 3 + j, 1, 1, '#f0e0ff'); R(ctx, cx - j, zy + zh - 6 + j, 1, 1, '#f0e0ff'); R(ctx, cx + j, zy + zh - 6 + j, 1, 1, '#f0e0ff'); }
      ctx.globalAlpha = 1;
    }
  }
  if (tx === 2 && ty === 3) {                                // resonator crystals: a faint halo and a light of their own, so they read even when silent
    for (const e of h.lv.ents) if (e.t === 'sensor') {
      const cx = (e.x + e.w / 2) * 16, cy = (e.y + e.h / 2) * 16, rx = e.w * 8 + 6, ry = e.h * 8 + 5;
      ctx.globalAlpha = 0.55;
      for (let a = 0; a < 6.2832; a += 0.12) R(ctx, Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1, '#9af0ff');
      ctx.globalAlpha = 1; h.lv.decor.push({ x: cx, y: cy, col: '#7af0ff', glow: 1 });
    }
  }
  // The Heart of the World above its pedestal (drawn once, lit by the exit light)
  if (tx === 40 && ty === 24) {
    const hx = x0 + 8, hy = y0 + 4;
    for (let k = 0; k < 7; k++) { const a = 0.05 + 0.02 * (7 - k); ctx.globalAlpha = a; ctx.fillStyle = k % 2 ? '#ffe9a0' : '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy, 34 - k * 4, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.2832, len = i % 2 ? 22 : 34; for (let d = 14; d < len; d += 2) { ctx.globalAlpha = 0.55 * (1 - d / 40); R(ctx, Math.round(hx + Math.cos(an) * d), Math.round(hy + Math.sin(an) * d), 1, 1, i % 3 ? '#fff4c0' : '#c8b0ff'); } }
    ctx.globalAlpha = 1;
    const hrt = ['..###..###..', '.#####.#####.', '#############', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'];
    const ox = hx - 13, oy = hy - 14;
    const cell = (i, j, c) => R(ctx, ox + i * 2, oy + j * 2, 2, 2, c);
    hrt.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const ni = i + dx, nj = j + dy; if (!(hrt[nj] && hrt[nj][ni] === '#')) R(ctx, ox + i * 2 + dx * 2, oy + j * 2 + dy * 2, 2, 2, '#2a0a5e'); } });
    hrt.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') { const left = i < 6; cell(i, j, j < 3 ? (left ? '#ffc24a' : '#b090ff') : (left ? '#ff8a1a' : '#6a3ad8')); } });
    cell(2, 1, '#ffffff'); cell(3, 2, '#ffffff'); cell(8, 1, '#ffffff'); cell(5, 4, '#fff6d0'); cell(7, 4, '#e8dcff');
    for (let i = 0; i < 26; i++) { const an = i * 2.4, rr = 18 + (i * 7) % 22; R(ctx, Math.round(hx + Math.cos(an) * rr), Math.round(hy + Math.sin(an) * rr * 0.8), 1, 1, i % 2 ? '#ffffff' : '#ffd98a'); }
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.2832; h.lv.decor.push({ x: hx + Math.cos(an) * 20, y: hy + Math.sin(an) * 15, col: i % 2 ? '#ffe9a0' : '#d8c4ff', glow: 1 }); }
    h.lv.decor.push({ x: hx, y: hy, col: '#ffffff', glow: 1 });
    return;
  }
  if (t !== T_ROCK && t !== T_PLAT && t !== T_AIR) return;
  if (t === T_ROCK) {
    // floors: crystal clusters, rune stones, rising wisps
    if (T(tx, ty - 1) === T_AIR && h.free(tx, ty - 1) && T(tx - 1, ty - 1) !== T_SPIKE && T(tx + 1, ty - 1) !== T_SPIKE) {
      if (r < 0.1) {
        const n = 2 + ((tx + ty) % 2);
        for (let k = 0; k < n; k++) {
          const sx = x0 + 3 + k * 4 + ((tx * 3 + k) % 3), hh = 4 + ((k * 5 + tx) % 5), c1 = k % 2 ? zc.accent : mix(zc.accent, '#ffffff', 0.5);
          R(ctx, sx, y0 - hh, 2, hh, mix(c1, zc.dark, 0.35)); R(ctx, sx, y0 - hh - 1, 1, 1, c1); R(ctx, sx, y0 - hh, 1, hh, c1); R(ctx, sx + 1, y0 - hh + 1, 1, 1, '#ffffff');
        }
        if (r < 0.03) h.lv.decor.push({ x: x0 + 8, y: y0 - 5, col: zc.accent, glow: 1 });
      } else if (r < 0.16) {
        R(ctx, x0 + 4, y0 - 4, 7, 4, mix(zc.dark, zc.rock, 0.6)); R(ctx, x0 + 4, y0 - 4, 7, 1, zc.rimD);
        const g = SRC_RUNES[(tx + ty) % 5]; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) if (g[j * 2][i] === '#') R(ctx, x0 + 5 + i, y0 - 3 + (j > 0 ? 1 : 0), 1, 1, zc.accent);
      } else if (r < 0.3) {
        ctx.globalAlpha = 0.7; const len = 6 + ((tx * 5 + ty) % 8), wx = x0 + 3 + ((tx * 7) % 10);
        for (let k = 0; k < len; k += 2) R(ctx, wx + ((k >> 2) % 2), y0 - 2 - k, 1, 1, k % 4 ? mix(zc.rim, zc.accent, 0.5) : '#ffffff');
        ctx.globalAlpha = 1;
      }
    }
    // ceilings: hanging threads of light with a bead
    if (T(tx, ty + 1) === T_AIR && h.free(tx, ty + 1) && r > 0.5 && r < 0.64) {
      const len = 8 + ((tx * 7 + ty) % 6) * 4, vx = x0 + 4 + ((tx * 3) % 9);
      ctx.globalAlpha = 0.65; for (let k = 0; k < len; k++) R(ctx, vx, y0 + 16 + k, 1, 1, k % 4 === 3 ? '#ffffff' : mix(zc.rim, zc.dark, 0.5)); ctx.globalAlpha = 1;
      R(ctx, vx - 1, y0 + 16 + len, 3, 1, zc.accent); R(ctx, vx, y0 + 16 + len + 1, 1, 1, '#ffffff'); R(ctx, vx, y0 + 16 + len - 1, 1, 1, '#ffffff');
      if (r < 0.53) h.lv.decor.push({ x: vx, y: y0 + 16 + len, col: zc.accent, glow: 1 });
    }
  }
};
function sourceBG(o, cfg) {
  const { far, arch, mid, fg, fgb, z, S, rnd, R, mix } = o;
  const w9 = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  const wx = (fn) => { for (const dx of [-S, 0, S]) fn(dx); };
  const glow = (c, x, y, r, col, a) => w9((dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); });
  const ring = (c, x, y, r, lw, col, al, dash) => w9((dx, dy) => { c.save(); c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); c.arc(x + dx, y + dy, r, 0, 6.2832); c.stroke(); c.restore(); });
  const poly = (c, pts, fill, edge, al) => w9((dx, dy) => { c.save(); c.globalAlpha = al; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] + dx, p[1] + dy) : c.moveTo(p[0] + dx, p[1] + dy))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); } c.restore(); });
  // ── far: radiant haze, huge slow rings, stars
  let c = far.getContext('2d');
  for (let i = 0; i < cfg.haze; i++) glow(c, rnd() * S, rnd() * S, 80 + rnd() * 130, z.haze, cfg.hazeA);
  if (cfg.wash) { c.globalAlpha = cfg.wash; c.fillStyle = z.haze; c.fillRect(0, 0, S, S); c.globalAlpha = 1; }
  for (let i = 0; i < cfg.rings; i++) { const x = rnd() * S, y = rnd() * S, r = 90 + rnd() * 120; ring(c, x, y, r, 2, z.rim, 0.2); ring(c, x, y, r - 9, 1, z.accent, 0.16, [2, 8]); ring(c, x, y, r + 12, 1, z.rimD, 0.14, [1, 5]); ring(c, x, y, r * 0.55, 1, z.rim, 0.1); }
  for (let i = 0; i < cfg.stars; i++) { const k = rnd(); c.globalAlpha = 0.25 + rnd() * 0.7; R(c, (rnd() * S) | 0, (rnd() * S) | 0, 1, 1, k < 0.6 ? '#ffffff' : k < 0.85 ? z.accent : '#ffe9a0'); }
  for (let i = 0; i < cfg.sparkles; i++) { const x = (rnd() * S) | 0, y = (rnd() * S) | 0, m = 2 + (rnd() * 3 | 0); c.globalAlpha = 0.55; R(c, x - m, y, m * 2 + 1, 1, '#ffffff'); R(c, x, y - m, 1, m * 2 + 1, '#ffffff'); c.globalAlpha = 0.2; R(c, x - 1, y - 1, 3, 3, z.accent); }
  c.globalAlpha = 1;
  // ── arch: aurora ribbons, inverted waterfalls of light, floating crystals
  c = arch.getContext('2d');
  for (let k = 0; k < cfg.aurora; k++) {
    const base = rnd() * S, amp = 16 + rnd() * 26, ph = rnd() * 6.28, fq = 1 + ((rnd() * 2) | 0), th = 12 + rnd() * 16, col = k % 2 ? z.accent : z.rim;
    for (let x = 0; x < S; x += 2) {
      const y = base + amp * Math.sin(x / S * 6.2832 * fq + ph) + 7 * Math.sin(x / S * 6.2832 * (fq + 2) + ph * 2);
      for (const dy of [-S, 0, S]) { const g = c.createLinearGradient(0, y - th + dy, 0, y + th * 0.7 + dy); g.addColorStop(0, col + '00'); g.addColorStop(0.65, col + cfg.auroraA); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x, y - th + dy, 2, th * 1.7); }
    }
  }
  for (let i = 0; i < cfg.falls; i++) {
    const x = (rnd() * S) | 0, w = 2 + ((rnd() * 4) | 0), len = 150 + rnd() * 240, y0 = rnd() * S, col = i % 3 ? z.rim : '#ffffff';
    w9((dx, dy) => { if (dx !== 0 && x + dx > S + 8 || dx !== 0 && x + dx < -8) return; const g = c.createLinearGradient(0, y0 + dy, 0, y0 + len + dy); g.addColorStop(0, col + '00'); g.addColorStop(0.5, col + '30'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x + dx, y0 + dy, w, len); c.fillStyle = col + '55'; c.fillRect(x + dx, y0 + dy + len * 0.2, 1, len * 0.6); });
    for (let k = 0; k < 6; k++) { c.globalAlpha = 0.6; R(c, x + ((rnd() * w) | 0), (y0 + rnd() * len) % S, 1, 2, '#ffffff'); } c.globalAlpha = 1;
  }
  for (let i = 0; i < cfg.crystals; i++) {
    const cx = rnd() * S, cy = rnd() * S, s = 16 + rnd() * 38;
    poly(c, [[cx, cy - s * 1.35], [cx + s * 0.7, cy], [cx, cy + s * 1.35], [cx - s * 0.7, cy]], mix(z.void, z.rock, 0.55), z.rim, 0.5);
    poly(c, [[cx, cy - s * 1.35], [cx + s * 0.7, cy], [cx, cy]], z.rim, null, 0.14);
    poly(c, [[cx, cy - s * 1.35], [cx, cy + s * 1.35]], null, z.accent, 0.25);
    if (i % 2 === 0) ring(c, cx, cy, s * 1.9, 1, z.rim, 0.14, [1, 6]);
  }
  // ── mid: the nearest layer, kept dark and low-contrast so the platforms stay readable
  c = mid.getContext('2d');
  for (let i = 0; i < cfg.isles; i++) {
    const x = rnd() * S, y = rnd() * S, w = 46 + rnd() * 90, d = 22 + rnd() * 44, body = mix(z.void, z.rock, cfg.base), edge = mix(body, z.rim, 0.32);
    poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w * 0.22, y + d * 0.6], [x + 2, y + d], [x - w * 0.26, y + d * 0.55]], body, null, 0.9);
    wx((dx) => { R(c, x - w / 2 + dx, y, w, 1, edge); });
    poly(c, [[x - w * 0.2, y], [x - w * 0.05, y - d * 0.5], [x + w * 0.04, y]], mix(body, z.rimD, 0.25), null, 0.9);
    poly(c, [[x + w * 0.12, y], [x + w * 0.22, y - d * 0.32], [x + w * 0.3, y]], mix(body, z.rimD, 0.2), null, 0.9);
    glow(c, x + 2, y + d, 18, z.accent, '30');
    for (let k = 0; k < 3; k++) { c.globalAlpha = 0.5; wx((dx) => R(c, x + dx - 3 + k * 3, y + d + 3 + k * 3 + ((i * 5 + k) % 4), 1, 2, z.accent)); } c.globalAlpha = 1;
  }
  // ── fg: dark crystal pendants hanging from the top / spires from the bottom
  const pend = (cv, h0, top, n) => { const cc = cv.getContext('2d'); const col = mix(z.void, '#000000', cfg.fgDark); for (let i = 0; i < n; i++) { const x = rnd() * S, w = 8 + rnd() * 18, len = h0 * (0.35 + rnd() * 0.65); wx((dx) => { cc.fillStyle = col; cc.beginPath(); if (top) { cc.moveTo(x + dx - w / 2, 0); cc.lineTo(x + dx + w / 2, 0); cc.lineTo(x + dx + 1, len); } else { cc.moveTo(x + dx - w / 2, h0); cc.lineTo(x + dx + w / 2, h0); cc.lineTo(x + dx - 1, h0 - len); } cc.closePath(); cc.fill(); cc.globalAlpha = 0.5; cc.fillStyle = mix(col, z.rim, 0.3); cc.fillRect(x + dx - w / 2, top ? 0 : h0 - 1, w, 1); cc.globalAlpha = 1; cc.fillStyle = z.accent; cc.globalAlpha = 0.7; cc.fillRect(Math.round(x + dx), Math.round(top ? len - 1 : h0 - len), 1, 1); cc.globalAlpha = 1; }); } };
  pend(fg, 96, true, 9); pend(fgb, 80, false, 8);
}
BG_THEMES.X1 = (o) => sourceBG(o, { haze: 6, hazeA: '55', wash: 0, rings: 2, stars: 120, sparkles: 10, aurora: 2, auroraA: '24', falls: 5, crystals: 5, isles: 6, base: 0.3, fgDark: 0.6 });
BG_THEMES.X2 = (o) => sourceBG(o, { haze: 8, hazeA: '60', wash: 0.05, rings: 3, stars: 80, sparkles: 9, aurora: 3, auroraA: '2c', falls: 7, crystals: 7, isles: 7, base: 0.36, fgDark: 0.55 });
BG_THEMES.X3 = (o) => sourceBG(o, { haze: 10, hazeA: '80', wash: 0.12, rings: 3, stars: 50, sparkles: 14, aurora: 3, auroraA: '38', falls: 9, crystals: 6, isles: 6, base: 0.52, fgDark: 0.25 });

// ═════════════════════════════ STORY: the choice ═════════════════════════════
Object.assign(STORY_DATA.memories, {
  m13: { chapter: 5, title: 'Первый взгляд', scene: 'srcBirth', line: 'Тёплый шар открыл глаза — и мир впервые увидел себя.' },
  m14: { chapter: 5, title: 'Выбор Сердца', scene: 'srcSplit', line: 'Оно разделилось само — «чтобы никогда не остаться одним».' },
  m15: { chapter: 5, title: 'Обещание', scene: 'srcPromise', line: 'Огни возвращались один за другим. «Мы вернёмся».' },
});
Object.assign(COND, {
  srcTwoWorlds(s, w) { return !!w.ch.c8a; },
  srcSource(s, w) { const ex = w.exit; if (!ex) return false; const d = (c) => Math.hypot(w.cx(c) - (ex.x * TS + 8), w.cy(c) - (ex.y * TS + 8)); return d(w.sol) < 100 && d(w.umbra) < 100 && w.sol.ground && w.umbra.ground; },
});
const SRC_SOL = '#ffe9a0', SRC_UMB = '#c8b0ff';
Object.assign(STORY_DATA.chapters[4], {
  planned: false,
  relics: { r1: 'm13', r2: 'm14', r3: 'm15' },
  after: {
    m13: [{ a: 'emote', who: 'both', kind: 'look', dur: 1.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'wait', dur: 0.4 }, { a: 'sub', text: 'Оно смотрело — и мир стал.', dur: 3 }],
    m14: [{ a: 'emote', who: 'umbra', kind: 'worry', dur: 1.2 }, { a: 'wait', dur: 0.8 }, { a: 'hug', dur: 1.8 }, { a: 'sub', text: 'Нас никто не ломал. Мы сами выбрали быть двумя.', dur: 3.6 }],
    m15: [{ a: 'emote', who: 'both', kind: 'joy', dur: 1.4 }, { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.4 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.4 }, { a: 'sub', text: 'Мы вернулись. Как обещали.', dur: 3 }],
  },
  beats: [
    { id: 'intro5', on: { type: 'begin' }, steps: [
      { a: 'wait', dur: 0.9 }, { a: 'card', title: 'ГЛАВА V', sub: 'Источник', dur: 3.8 }, { a: 'wait', dur: 1.2 }, { a: 'sub', text: 'Здесь всё началось.', dur: 3 },
      { a: 'wait', dur: 2.8 }, { a: 'emote', who: 'both', kind: 'look', dur: 1.8 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.5 }, { a: 'wait', dur: 0.9 },
      { a: 'bubble', who: 'sol', icon: 'up', dur: 1.5 }, { a: 'sub', text: 'Свет — выше. Он зовёт нас домой.', dur: 3.2 }, { a: 'zoom', z: 1 } ] },
    { id: 'gravflip5', on: { type: 'gravflip' }, steps: [{ a: 'bubble', who: 'sol', icon: '!', dur: 1.2 }, { a: 'wait', dur: 0.5 }, { a: 'emote', who: 'both', kind: 'joy', dur: 1 }, { a: 'sub', text: 'Здесь свет падает вверх. Смотри — потолок стал полом!', dur: 3.6 }] },
    { id: 'sensor5', on: { type: 'sensor' }, steps: [{ a: 'emote', who: 'both', kind: 'joy', dur: 1 }, { a: 'bubble', who: 'umbra', icon: 'note', dur: 1.6 }, { a: 'sub', text: 'Нить звенит. Она — не цепь. Она — струна.', dur: 3.4 }] },
    { id: 'rescue5', on: { type: 'rescue' }, steps: [{ a: 'wait', dur: 0.5 }, { a: 'sub', text: 'Я не отпущу.', dur: 2.4 }] },
    { id: 'respawn5', on: { type: 'respawn' }, steps: [{ a: 'wait', dur: 0.4 }, { a: 'emote', who: 'both', kind: 'worry', dur: 1 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.4 }, { a: 'sub', text: 'Ещё раз. Мы так близко.', dur: 2.6 }] },
    { id: 'garden5', on: { zone: [4, 164, 10, 179] }, steps: [{ a: 'bubble', who: 'sol', icon: 'spark', dur: 1.4 }, { a: 'sub', text: 'Цветы помнят свет. Они растут там, где ты прошёл.', dur: 3.4 }] },
    { id: 'rest5', on: { type: 'checkpoint', id: 8 }, steps: [
      { a: 'wait', dur: 0.8 }, { a: 'lock', dur: 17 }, { a: 'zoom', z: 1.3 }, { a: 'boost', v: 0.7, dur: 8 }, { a: 'emote', who: 'both', kind: 'sit', dur: 9 },
      { a: 'sub', text: 'Звёзды совсем близко.', dur: 2.8 }, { a: 'wait', dur: 3.4 }, { a: 'bubble', who: 'umbra', icon: 'dots', dur: 1.8 }, { a: 'wait', dur: 1.6 },
      { a: 'sub', text: 'Я помню.', dur: 2.6, col: SRC_UMB }, { a: 'wait', dur: 3 },
      { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'wait', dur: 0.8 },
      { a: 'sub', text: 'Я тоже. Я не отпущу.', dur: 3, col: SRC_SOL }, { a: 'wait', dur: 3.3 },
      { a: 'hug', dur: 2.8 }, { a: 'sub', text: 'Нить светится. Идём выше.', dur: 3 }, { a: 'wait', dur: 1.8 }, { a: 'zoom', z: 1 }, { a: 'lock', dur: 0.1 } ] },
    { id: 'pairs5', on: { cond: 'srcTwoWorlds' }, steps: [{ a: 'emote', who: 'both', kind: 'joy', dur: 1.2 }, { a: 'sub', text: 'Два мира. Одна нить.', dur: 3 }] },
    { id: 'last5', on: { type: 'checkpoint', id: 15 }, steps: [{ a: 'bubble', who: 'sol', icon: 'up', dur: 1.4 }, { a: 'sub', text: 'Последний подъём. Слышишь его?', dur: 3 }] },
    { id: 'approach5', on: { cond: 'srcSource' }, steps: [
      { a: 'lock', dur: 11 }, { a: 'zoom', z: 1.25 }, { a: 'boost', v: 1.2, dur: 9 }, { a: 'emote', who: 'both', kind: 'look', dur: 3 },
      { a: 'sub', text: 'Сердце мира. Оно ждало нас.', dur: 3.4 }, { a: 'wait', dur: 3.8 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.6 },
      { a: 'sub', text: 'Оно бьётся — в такт нам.', dur: 3.2 }, { a: 'wait', dur: 2.6 }, { a: 'zoom', z: 1 } ] },
    { id: 'win5', on: { type: 'win' }, steps: [
      { a: 'zoom', z: 1.5 }, { a: 'boost', v: 1.5, dur: 7 }, { a: 'sub', text: 'Мы — две половины. Мы — одно «мы».', dur: 3.4 }, { a: 'wait', dur: 3.2 },
      { a: 'hug', dur: 2.2 }, { a: 'card', title: 'КОНЕЦ ПУТИ', sub: 'Выбор', dur: 3.6, tail: '…' } ] },
  ],
});
STORY_DATA.chapters[4].mechanic = 'Смена гравитации; нить звенит в кристаллах и становится частью головоломок';

// memory vignettes (192×108 canvas; the base scene already paints a night sky with stars)
MEMORY_SCENES.srcBirth = (c, t, h) => {
  const { P, circ, glow } = h;
  const k = clamp(t / 3.2, 0, 1), pulse = Math.sin(t * 2.2) * 1.1, r = 11 + k * 3 + pulse;
  glow(96, 52, 56 + k * 40, '#ffb347', 0.35 + 0.35 * k);
  circ(96, 52, r + 2, '#ff9a3a'); circ(96, 52, r, '#ffd27a'); circ(96, 52, r - 5, '#fff3c8');
  const open = clamp((t - 2) / 1.2, 0, 1);
  if (open < 0.1) { P(89, 52, 5, 1, '#8a4a20'); P(98, 52, 5, 1, '#8a4a20'); }
  else { const eh = Math.max(1, Math.round(open * 5)); P(89, 52 - (eh >> 1), 5, eh, '#ffffff'); P(98, 52 - (eh >> 1), 5, eh, '#ffffff'); if (eh > 2) { P(91, 52 - 1, 2, 3, '#3a2010'); P(100, 52 - 1, 2, 3, '#3a2010'); P(91, 52 - 1, 1, 1, '#ffffff'); P(100, 52 - 1, 1, 1, '#ffffff'); } }
  for (let i = 0; i < 14; i++) {
    const a = clamp((t - 3.6 - i * 0.38) / 0.9, 0, 1); if (a <= 0) continue;
    const ang = i * 2.4 + 0.5, rr = 34 + ((i * 17) % 40), x = 96 + Math.cos(ang) * rr * 1.45, y = 52 + Math.sin(ang) * rr * 0.62, w = 5 + (i % 4) * 3;
    c.globalAlpha = a; P(x - w / 2, y, w, 2, '#5a4a9a'); P(x - w / 2, y, w, 1, '#c8b8ff'); P(x - 1, y + 2, 2, 2, '#3a2a70'); P(x, y - 2, 1, 2, i % 2 ? '#8affc8' : '#ffd98a');
    c.globalAlpha = a * 0.4; for (let s = 0; s < 8; s++) P(96 + (x - 96) * (s / 8 + 0.06), 52 + (y - 52) * (s / 8 + 0.06), 1, 1, '#ffe9a0'); c.globalAlpha = 1;
  }
};
MEMORY_SCENES.srcSplit = (c, t, h) => {
  const { P, circ, glow, cre, ground } = h;
  const k = clamp((t - 2.6) / 3.4, 0, 1), sep = smooth(k) * 50;
  if (t > 7) ground();
  const gl = clamp((t - 7) / 1.5, 0, 1);
  if (k < 0.04) { const r = 12 + Math.sin(t * 5) * 1.4 * clamp(t / 2.6, 0, 1); glow(96, 46, 60 + Math.sin(t * 5) * 6, '#ffe9a0', 0.55); circ(96, 46, r + 2, '#ffb347'); circ(96, 46, r, '#ffe9a0'); circ(96, 46, r - 5, '#fffbe8'); }
  else {
    const xl = 96 - sep, xr = 96 + sep, yy = 46 + smooth(clamp((t - 5.6) / 1.6, 0, 1)) * 28 * (t > 5.6 ? 1 : 0);
    glow(xl, yy, 34, '#ffd98a', 0.65); glow(xr, yy, 34, '#8a6aff', 0.65);
    if (t < 7.2) { circ(xl, yy, 9, '#ffb347'); circ(xl, yy, 7, '#ffe9a0'); circ(xl - 1, yy - 1, 3, '#fffbe8'); circ(xr, yy, 9, '#5a34b8'); circ(xr, yy, 7, '#9a63ff'); circ(xr + 1, yy - 1, 3, '#d8c8ff'); }
    const a = clamp((t - 3.2) / 1.6, 0, 1); for (let i = 0; i <= 50; i++) { const s = i / 50, x = xl + (xr - xl) * s, y = yy + Math.sin(s * Math.PI) * (7 - gl * 3) + 1; c.globalAlpha = a * (0.4 + 0.6 * Math.sin(s * Math.PI)); P(x, y, 1, 1, i % 2 ? '#ffd98a' : '#c8b8ff'); c.globalAlpha = 1; }
    if (t > 7) { c.globalAlpha = gl; cre('sol', xl, 92, 1, -1); cre('umbra', xr, 92, -1, -1); c.globalAlpha = 1; }
  }
  for (let i = 0; i < 16; i++) P(96 + Math.sin(t * 0.8 + i * 1.7) * (18 + sep * 0.9), 46 + Math.cos(t * 0.6 + i) * 22, 1, 1, i % 2 ? '#ffe9a0' : '#b99cff');
};
MEMORY_SCENES.srcPromise = (c, t, h) => {
  const { P, circ, glow, cre } = h;
  const dawn = clamp(t / 12, 0, 1);
  glow(96, 80, 90 + dawn * 40, '#ffb36a', 0.15 + dawn * 0.45);
  for (let i = 0; i < 3; i++) { c.fillStyle = ['#241640', '#1a1030', '#0e0820'][i]; c.beginPath(); c.moveTo(0, 108); for (let x = 0; x <= 192; x += 8) c.lineTo(x, 62 + i * 10 + Math.sin(x * 0.07 + i * 2) * (7 + i)); c.lineTo(192, 108); c.fill(); }
  const lit = Math.floor(clamp((t - 1.2) * 3.4, 0, 46));
  for (let i = 0; i < 46; i++) { const x = 6 + (i * 41) % 182, y = 66 + (i * 19) % 22; if (i < lit) { P(x, y, 3, 3, '#ffd27a'); P(x - 1, y - 1, 5, 5, 'rgba(255,200,100,0.22)'); } else P(x, y, 3, 3, '#1a1030'); }
  P(0, 92, 192, 16, '#0a0614'); P(0, 92, 192, 1, '#3a2450');
  cre('sol', 82, 92, 1, 0.9); cre('umbra', 106, 92, 1, 0.9);
  for (let i = 0; i <= 22; i++) { const s = i / 22; P(84 + 22 * s, 83 + Math.sin(s * Math.PI) * 3, 1, 1, i % 2 ? '#ffd98a' : '#c8b8ff'); }
  glow(94, 80, 40, '#ffd98a', 0.18);
  for (let i = 0; i < 14; i++) P((i * 53 + t * 3) % 192, 8 + (i * 11) % 38, 1, 1, i % 3 ? '#fff4d0' : '#ffd98a');
};
