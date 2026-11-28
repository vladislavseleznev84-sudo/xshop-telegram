// THREADBOUND — Chapter II: THE FOREST THAT REMEMBERS («Лес, который помнит»)
// Mechanics: spring mushrooms, bloom plants (perm ghosts), hoists, lantern door, plate + lift, shadow gate.
// Level: 64 x 172, ten chambers climbing from the cave mouth (row 164) to the gate of light (row 22).

function buildLevel2() {
  const W = 64, H = 172;
  const tiles = new Uint8Array(W * H).fill(T_ROCK);
  const ents = [];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = v; };
  const fill = (x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, v); };
  const air = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_AIR);
  const rock = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ROCK);
  const brick = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_BRICK);
  const plat = (x, y, w) => fill(x, y, x + w - 1, y, T_PLAT);
  const spikes = (x1, y, x2) => fill(x1, y, x2, y, T_SPIKE);
  const illu = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ILLU);
  const E = (o) => { ents.push(o); return o; };
  const bloom = (x, y, w) => E({ t: 'ghost', x, y, w, perm: true });
  const spring = (x, y, w, power) => E(power ? { t: 'spring', x, y, w: w || 2, power } : { t: 'spring', x, y, w: w || 2 });

  // ───────── C1 · TUNNEL MOUTH (floor row 164) ─────────
  air(2, 158, 16, 163);                         // the last tunnel of the cave
  air(17, 148, 61, 163);                        // the forest opens: glade volume
  rock(24, 163, 25, 163); rock(31, 162, 33, 163);   // root bumps: 1 and 2 tiles
  E({ t: 'sign', x: 9, y: 163, text: 'Тоннель кончился. Что-то светится впереди' });
  E({ t: 'shard', x: 24.5, y: 160.6, id: 's1' });
  E({ t: 'cp', x: 38, y: 163, id: 1 });
  E({ t: 'sign', x: 42, y: 163, text: 'Гриб-пружина. Прыгни на него — а ↑ в полёте подбросит выше' });
  // ───────── C2 · MUSHROOM GLADE: springs (shelves are living shelf-fungus, one-way) ─────────
  spring(45, 163, 2);                           // → shelf 1
  plat(47, 160, 13);
  spring(47, 159, 2);                           // → shelf 2
  plat(41, 156, 8);
  spring(41, 155, 2);                           // → shelf 3
  plat(34, 152, 9);
  rock(17, 152, 33, 155);                       // root balcony
  E({ t: 'shard', x: 57, y: 156.6, id: 's2' });
  E({ t: 'shard', x: 45.5, y: 151.4, id: 's3' });
  E({ t: 'cp', x: 28, y: 151, id: 2 });
  // ───────── C3 · FIRST BLOOMS: a ladder of sleeping flowers (2 tiles apart: both heroes manage) ─────────
  air(22, 141, 32, 151);
  bloom(22, 150, 3); bloom(24, 148, 3); bloom(22, 146, 3); bloom(24, 144, 3); bloom(22, 142, 3);
  E({ t: 'sign', x: 25, y: 151, text: 'Спящие цветы. ✦ Соль будит их — и они остаются навсегда' });
  E({ t: 'shard', x: 28.5, y: 143.4, id: 's4' });
  // secret r1: an illusion in the balcony wall (crack + a mural about hidden things)
  air(17, 149, 20, 151); illu(21, 149, 21, 151);
  E({ t: 'mural', x: 23, y: 151, text: 'Корни помнят то, что скрыто. Свет видит сквозь кору.' });
  E({ t: 'relic', x: 18, y: 151, id: 'r1', text: 'Первое, что я помню — тёплые руки и шум листьев. И кто-то второй рядом.' });
  // ───────── C4 · THE DARK HOLLOW: three lanterns, hoists, shadow gate ─────────
  air(6, 130, 53, 139);
  plat(22, 140, 11);                            // the flowers lead up through a "floor" of roots
  E({ t: 'cp', x: 36, y: 139, id: 3 });
  E({ t: 'lantern', x: 48, y: 139, ch: 'lamps4', id: 'a' });
  E({ t: 'lantern', x: 15, y: 139, ch: 'lamps4', id: 'b' });
  rock(6, 137, 12, 139);                        // step S: 3 up (Sol jumps, Umbra is hoisted)
  rock(6, 134, 9, 136);                         // step Q: 3 up again
  E({ t: 'lantern', x: 7, y: 133, ch: 'lamps4', id: 'c' });
  E({ t: 'sign', x: 28, y: 139, text: 'Темно. Огни сами не загорятся. ✦ — свет Соль' });
  E({ t: 'sign', x: 11, y: 136, text: 'Выше — по очереди. Соль наверху, держи нить — Умбра подтянется' });
  E({ t: 'shard', x: 40, y: 136, id: 's5' });
  E({ t: 'shard', x: 11, y: 132, id: 's6' });
  // secret r2: a shadow gate in the wall above step Q (only Umbra's shade slips through)
  air(2, 131, 5, 133); E({ t: 'gate', x: 5, y: 131, w: 1, h: 3 });
  E({ t: 'relic', x: 3, y: 133, id: 'r2', text: 'Когда погас свет, я спряталась в корнях. Корни не выдали.' });
  // exit: a bark door in the east wall opens when the three lanterns burn
  air(54, 136, 61, 139); air(55, 112, 61, 135);
  E({ t: 'gate', x: 54, y: 136, w: 1, h: 4, ch: 'lamps4' });   // veil of shadow roots: melts when the three lanterns burn
  E({ t: 'mural', x: 52, y: 139, text: 'Три огня — и корни-тени расступятся.' });
  // ───────── C5 · THE SHAFT OF PETALS: spring then blooms, then the thorn hall ─────────
  spring(56, 139, 2);
  plat(58, 136, 4);
  bloom(57, 134, 3); bloom(55, 132, 3); bloom(57, 130, 3); bloom(56, 128, 3); bloom(55, 126, 3);
  E({ t: 'shard', x: 59.5, y: 131.4, id: 's7' });
  // thorn hall (floor row 124): bridges of blooms over thorns, stepping up
  air(4, 116, 61, 123);
  air(14, 124, 43, 126); spikes(14, 126, 43);
  bloom(38, 124, 3); bloom(41, 124, 3);                            // bridge 1
  rock(33, 124, 37, 126);                       // island 1
  bloom(28, 122, 3); bloom(31, 122, 3);                            // bridge 2
  rock(23, 122, 27, 126);                       // island 2
  bloom(18, 120, 3); bloom(21, 120, 3);                            // bridge 3
  E({ t: 'cp', x: 48, y: 123, id: 4 });
  E({ t: 'sign', x: 45, y: 123, text: 'Шипы. Мосты из цветов растут от ✦ — выращивай по одному' });
  E({ t: 'shard', x: 30.5, y: 119.4, id: 's8' });
  // ───────── C6 · HOIST STAIRS (3-tile steps up to the west: Sol jumps, Umbra rides the thread) ─────────
  air(2, 100, 24, 119);
  rock(14, 120, 17, 126);                       // island 3 (end of the bridges), top 120
  rock(10, 117, 13, 123);                       // S1  top 117
  rock(6, 114, 9, 123);                         // S2  top 114
  rock(2, 111, 5, 123);                         // S3  top 111
  plat(6, 111, 20);                             // bough: leads east to the leaf lifts
  E({ t: 'sign', x: 16, y: 119, text: 'Ступени по три. Соль наверху + кнопка нити — Умбру подтянет' });
  E({ t: 'cp', x: 14, y: 110, id: 5 });
  E({ t: 'shard', x: 7.5, y: 112.6, id: 's9' });
  // ───────── C7 · LEAF LIFTS over the thorn bed ─────────
  air(25, 100, 61, 110); air(25, 111, 45, 111); spikes(27, 111, 45);
  // three leaf lifts share one 8-second beat (phases chosen so each hand-over has a ≥1.5 s window)
  E({ t: 'lift', x: 27, y: 110, w: 4, x2: 32, y2: 110, auto: true, oneway: true, speed: 32, pause: 1.5, phase: 0 });
  E({ t: 'lift', x: 37, y: 110, w: 4, x2: 37, y2: 106, auto: true, oneway: true, speed: 32, pause: 2, phase: 4.25 });
  E({ t: 'lift', x: 41, y: 106, w: 3, x2: 43, y2: 106, auto: true, oneway: true, speed: 16, pause: 2, phase: 0.25 });
  rock(46, 104, 61, 111);                       // landing, top 104
  E({ t: 'sign', x: 24, y: 110, text: 'Листья-лифты ходят сами. Шипы внизу — не торопись' });
  E({ t: 'shard', x: 35, y: 106.5, id: 's10' });
  E({ t: 'cp', x: 50, y: 103, id: 6 });
  // ───────── C8 · THE POLLEN SHAFT: spring, shelf, bloom ladder, spring through the roof ─────────
  air(40, 90, 61, 103);
  air(56, 88, 61, 89);                          // the hole into the archive hall
  spring(47, 103, 2);
  plat(51, 100, 5);
  bloom(53, 98, 3); bloom(55, 96, 3); bloom(57, 94, 3);
  bloom(56, 92, 3); spring(56, 91, 2);
  E({ t: 'shard', x: 49, y: 98.6, id: 's11' });
  // secret r3: spring + bloom in the corner (the flower must be woken first)
  spring(59, 103, 2);
  bloom(59, 100, 3);
  E({ t: 'relic', x: 60, y: 98.6, id: 'r3', text: 'Нить завязали двое одной ладонью. Тугая, но тёплая. Помню.' });
  E({ t: 'sign', x: 49, y: 103, text: 'Гриб подбросит на полку. Дальше — цветы, а на крыше ещё один гриб' });
  // ───────── C9 · THE ARCHIVE TREE (hall rows 62-87, floor 88) ─────────
  air(28, 62, 61, 87);
  rock(14, 56, 27, 87); air(19, 56, 22, 87);   // the great trunk with a hollow heart
  air(23, 84, 27, 87);                          // root passage from the hall into the trunk
  E({ t: 'cp', x: 46, y: 87, id: 7 });
  // lantern a: a ladder of blooms along the trunk wall
  [[33, 86], [31, 84], [33, 82], [31, 80], [33, 78], [31, 76], [33, 74]].forEach((p) => bloom(p[0], p[1], 3));
  plat(28, 72, 6);
  E({ t: 'lantern', x: 29, y: 71, ch: 'lamps9', id: 'a' });
  E({ t: 'shard', x: 36.5, y: 80.6, id: 's12' });
  // lantern b: a chain of springs
  spring(49, 87, 2); plat(52, 84, 4);
  spring(52, 83, 2); plat(48, 80, 5);
  spring(48, 79, 2); plat(52, 76, 4);
  E({ t: 'lantern', x: 54, y: 75, ch: 'lamps9', id: 'b' });
  // lantern c: a plate (Umbra stays) powers a lift (Sol rides) up to the ledge
  air(41, 88, 43, 89);
  E({ t: 'plate', x: 44, y: 87, ch: 'lc9' });
  E({ t: 'lift', x: 41, y: 88, w: 3, x2: 41, y2: 82, ch: 'lc9' });
  rock(44, 82, 48, 84);
  E({ t: 'lantern', x: 46, y: 81, ch: 'lamps9', id: 'c' });
  E({ t: 'shard', x: 45, y: 79.6, id: 's13' });
  E({ t: 'sign', x: 38, y: 87, text: 'Плита качает подъёмник, пока на ней стоят. Умбра — на плиту, Соль — наверх' });
  E({ t: 'mural', x: 30, y: 87, text: 'Здесь корни помнят каждого. Зажгите три огня — ствол откроется.' });
  // the trunk: a door of living bark, then a stair of springs inside
  E({ t: 'gate', x: 27, y: 84, w: 1, h: 4, ch: 'lamps9' });   // the trunk's shadow-root veil
  E({ t: 'cp', x: 25, y: 87, id: 8 });
  spring(19, 87, 2);
  [[21, 84], [19, 80], [21, 76], [19, 72], [21, 68], [19, 64], [21, 60]].forEach((p) => { plat(p[0], p[1], 2); spring(p[0], p[1] - 1, 2); });
  E({ t: 'mural', x: 20, y: 79, text: 'В корнях — лица. Они улыбаются тем, кто помнит.' });
  E({ t: 'mural', x: 22, y: 71, text: 'Две искры вошли в корни. Две искры вышли.' });
  E({ t: 'shard', x: 20.5, y: 66, id: 's14' });
  // ───────── C10 · THE CROWN: a lift of light up to the gate ─────────
  rock(14, 56, 49, 61); air(19, 56, 22, 61); plat(21, 60, 2);
  air(16, 44, 43, 55); air(38, 24, 43, 43);       // the crown hall, then a tube of light up to the gate
  air(40, 56, 43, 57);
  E({ t: 'cp', x: 27, y: 55, id: 9 });
  E({ t: 'lift', x: 40, y: 56, w: 4, x2: 40, y2: 23, ch: 'crown', speed: 56, pause: 3 });
  E({ t: 'lever', x: 38, y: 55, ch: 'crown', mode: 'latch' });
  E({ t: 'sign', x: 34, y: 55, text: 'Рычаг (кнопка нити рядом) запускает лист света. Встаньте на него вдвоём' });
  air(38, 14, 58, 22); air(38, 23, 43, 23); rock(44, 23, 58, 25);   // the gate hall; the lift station is its west end
  brick(37, 13, 59, 13); brick(37, 14, 37, 22); brick(59, 14, 59, 22);
  E({ t: 'cp', x: 46, y: 22, id: 10 });
  E({ t: 'exit', x: 52, y: 22 });

  const start = { sol: { x: 6 * TS, y: 163 * TS }, umbra: { x: 8.5 * TS, y: 163 * TS } };
  return { id: 2, W, H, tiles, ents, start, name: 'Лес, который помнит', biome: 'forest', zoneSet: 'forest', skin: 'forest', startRow: 164, exitRow: 22,
    links: [
      [32, 152, 28, 152, 'balcony'],
      [14, 140, 10, 137, 'hoist hollow S'], [10, 137, 8, 134, 'hoist hollow Q'],
      [15, 120, 11, 117, 'hoist C6 S1'], [11, 117, 7, 114, 'hoist C6 S2'], [7, 114, 3, 111, 'hoist C6 S3'],
      [25, 111, 47, 104, 'leaf lifts'],
      [37, 56, 46, 23, 'crown lift'],
    ],
    help: {
      0: 'Идите вправо. Вперёд, к свету — тоннель кончился.',
      1: 'Гриб-пружина подбрасывает. Прыгните на него и держите ↑ — выше.',
      2: 'Встаньте под спящими цветами и нажмите ✦ — они вырастут и останутся.',
      3: 'Три фонаря: один у выхода, один у пола, один на уступе. ✦ зажигает огонь рядом.',
      4: 'Мосты из цветов: встаньте у края, нажмите ✦ — по мосту можно идти.',
      5: 'Ступени по три: Соль наверху держит нить — Умбру подтянет.',
      6: 'Листья-лифты ходят сами. Ждите, пока лист подъедет, и шагайте.',
      7: 'В зале три фонаря: цветы слева, грибы справа, подъёмник в середине. Плита держит подъёмник — Умбра на плиту.',
      8: 'Внутри ствола — лестница из грибов. Прыгайте с одного на другой.',
      9: 'Встаньте на лист света вдвоём и дождитесь верха.',
      10: 'Вот и врата света.',
    } };
}
LEVELS[1] = buildLevel2;

// ───────────────────────── THEME: dusk forest ─────────────────────────
Object.assign(ZONES, {
  // F1 — root-dark bottom: indigo bark, pink glow-veins, lavender rim light
  F1: { void: '#0d0824', dark: '#1a1136', rock: '#3a2c66', rim: '#b9a2ff', rimD: '#5e4aa4', accent: '#ff7fd6', amb: '#4d4684', haze: '#5a2a8a' },
  // F2 — lit grove: warmer violet, pink + cyan glow
  F2: { void: '#170f36', dark: '#261a4c', rock: '#4e3c86', rim: '#f0c4ff', rimD: '#8462c8', accent: '#7ee6ff', amb: '#7a6cb0', haze: '#9a4ab0' },
  // F3 — bright canopy: pastel lilac, golden light
  F3: { void: '#2a1c5a', dark: '#38276c', rock: '#6c55ac', rim: '#ffd9f2', rimD: '#a67edc', accent: '#fff0a8', amb: '#a898d4', haze: '#d878bc' },
});
ZONE_SETS.forest = { keys: [[172, 'F1'], [122, 'F1'], [106, 'F2'], [74, 'F2'], [52, 'F3'], [0, 'F3']], style: { F1: 'forest', F2: 'forest', F3: 'forest' } };
SKINS.forest = {
  plank: ['#2c1346', '#ffd0f4', '#d070c0', '#7a3a86', '#4a2460'],          // living shelf-fungus
  door: ['#1a0e2a', '#4e3252', '#8a6a84', '#2a1a30'],                      // bark
  lift: ['#0e2a30', '#a4f4d8', '#3eac92', '#1c5e5c'],                      // leaf
  glyph: '#ff8ad8',
};
TILE_TEX.forest = (col, X, Y, depth, e, top, z, nv, t) => {
  if (t === T_BRICK) return;
  let r = col[0], g = col[1], b = col[2];
  if (e >= 3.5) {                                  // deep: vertical bark fibres + pink veins
    const f = (X + ((Y >> 5) * 7)) % 9;
    if (f === 0) { r *= 0.9; g *= 0.88; b *= 0.93; } else if (f === 4) { r *= 1.04; g *= 1.02; b *= 1.05; }
  } else if (top && e < 2.5) {                      // moss on every upward face: luminous teal-green
    const k = e < 1 ? 0.62 : 0.4;
    r = r * (1 - k) + 130 * k; g = g * (1 - k) + 236 * k; b = b * (1 - k) + 190 * k;
  }
  return [r, g, b];
};
PROP_STYLES.forest = (h, tx, ty, t, r) => {
  const ctx = h.ctx, R = h.R, mix = h.mix, zc = h.zc, T = h.T;
  if (t !== T_ROCK) return;
  const x0 = tx * 16, y0 = ty * 16;
  // floors
  if (T(tx, ty - 1) === T_AIR && h.free(tx, ty - 1) && T(tx - 1, ty - 1) !== T_SPIKE && T(tx + 1, ty - 1) !== T_SPIKE) {
    if (r < 0.1) {                                 // glow-mushroom cluster
      const n = 2 + ((tx + ty) % 2);
      for (let k = 0; k < n; k++) {
        const sx = x0 + 3 + k * 5 + ((tx * 3 + k) % 3), hh = 4 + ((k * 5 + tx) % 5), cap = k % 2 ? zc.accent : mix(zc.accent, '#ff9ae0', 0.7);
        R(ctx, sx + 1, y0 - hh, 1, hh, '#bfa8e8'); R(ctx, sx - 1, y0 - hh - 2, 5, 2, cap); R(ctx, sx, y0 - hh - 3, 3, 1, mix(cap, '#ffffff', 0.5)); R(ctx, sx, y0 - hh - 2, 1, 1, '#ffffff');
      }
      if (r < 0.03) h.lv.decor.push({ x: x0 + 8, y: y0 - 5, col: zc.accent, glow: 1 });
    } else if (r < 0.34) {                         // grass tufts
      for (let k = 0; k < 4; k++) { const gx = x0 + 2 + k * 3 + ((tx + k) % 2), gh = 3 + ((k * 7 + tx * 3) % 4); R(ctx, gx, y0 - gh, 1, gh, k % 2 ? '#8ad6c0' : '#b8a4f0'); R(ctx, gx, y0 - gh - 1, 1, 1, '#e8fff4'); }
    } else if (r < 0.4) {                          // tiny flower
      const fx = x0 + 4 + ((tx * 5) % 8); R(ctx, fx, y0 - 5, 1, 5, '#7ad0b0'); R(ctx, fx - 1, y0 - 7, 3, 2, r < 0.37 ? '#ffd0f0' : '#fff0a0'); R(ctx, fx, y0 - 6, 1, 1, '#ffffff');
    }
  }
  // ceilings: hanging vines with pollen lights
  if (T(tx, ty + 1) === T_AIR && h.free(tx, ty + 1) && r > 0.55 && r < 0.72) {
    const len = 8 + ((tx * 7 + ty) % 5) * 5, vx = x0 + 4 + ((tx * 3) % 9);
    for (let k = 0; k < len; k++) R(ctx, vx + ((k >> 3) % 2), y0 + 16 + k, 1, 1, k % 5 === 4 ? '#b8f0d8' : '#4a8a8a');
    R(ctx, vx - 1, y0 + 16 + len, 3, 2, '#ff9ae0'); R(ctx, vx, y0 + 16 + len, 1, 1, '#ffffff');
    if (r < 0.58) h.lv.decor.push({ x: vx, y: y0 + 16 + len, col: '#ff9ae0', glow: 1 });
  }
};
BG_THEMES.F1 = (o) => forestBG(o, { trunks: 6, base: 0.22, glowN: 7, leaf: 0, root: 1 });
BG_THEMES.F2 = (o) => forestBG(o, { trunks: 6, base: 0.3, glowN: 12, leaf: 1, root: 1 });
BG_THEMES.F3 = (o) => forestBG(o, { trunks: 5, base: 0.4, glowN: 14, leaf: 2, root: 0 });
function forestBG(o, cfg) {
  const { far, arch, mid, fg, fgb, z, S, rnd, R, mix } = o;
  const each = (fn) => { for (const dx of [-S, 0, S]) fn(dx); };
  const each2 = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  const glow = (c, x, y, r, col, a) => each2((dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); });
  const blob = (c, x, y, rx, ry, col) => each2((dx, dy) => { for (let yy = -ry; yy <= ry; yy++) { const w = Math.floor(rx * Math.sqrt(1 - (yy * yy) / (ry * ry + 0.01))); R(c, x + dx - w, y + dy + yy, 2 * w + 1, 1, col); } });
  const trunk = (c, cx, w, base, hi, lo, ridge, ph) => each((dx) => {
    const x0 = Math.round(cx - w / 2) + dx;
    R(c, x0, 0, w, S, base); R(c, x0, 0, Math.max(2, (w * 0.12) | 0), S, hi); R(c, x0 + w - Math.max(3, (w * 0.2) | 0), 0, Math.max(3, (w * 0.2) | 0), S, lo);
    for (let k = 1; k < w / 6; k++) { const rx = x0 + k * 6 + (ph % 3); for (let y = 0; y < S; y += 2) R(c, rx + Math.round(Math.sin(y * 6.2832 / S * 3 + k + ph) * 1.6), y, 1, 2, ridge); }
    for (let n = 0; n < 4; n++) { const ky = ((ph * 97 + n * 131) % S), kx = x0 + 4 + ((n * 17 + ph) % Math.max(4, w - 10)); blob(c, kx - dx, ky, 3, 4, lo); }
  });
  const bkA = mix(z.void, z.rock, cfg.base), bkH = mix(bkA, z.rim, 0.22), bkL = mix(bkA, z.void, 0.5), bkR = mix(bkA, z.void, 0.25);
  // ── far: haze + very distant trunks + glow motes
  let c = far.getContext('2d');
  for (let i = 0; i < 7; i++) glow(c, rnd() * S, rnd() * S, 70 + rnd() * 100, z.haze, '66');
  for (let i = 0; i < cfg.trunks; i++) { const w = 38 + (rnd() * 40 | 0); trunk(c, (i * (S / cfg.trunks) + rnd() * 30) | 0, w, mix(z.void, z.rock, cfg.base * 0.7), mix(z.void, z.rim, 0.14), mix(z.void, '#000000', 0.2), mix(z.void, z.rock, cfg.base * 0.45), i); }
  for (let i = 0; i < cfg.glowN; i++) { const x = rnd() * S, y = rnd() * S; glow(c, x, y, 16 + rnd() * 22, i % 3 ? z.accent : '#ff9ae0', '55'); each2((dx, dy) => R(c, x + dx, y + dy, 2, 2, mix(z.accent, '#ffffff', 0.6))); }
  // ── arch: mid-far giant trunks with root flares + branches
  c = arch.getContext('2d');
  for (let i = 0; i < 4; i++) {
    const cx = (i * 128 + 20 + rnd() * 70) | 0, w = 54 + (rnd() * 40 | 0);
    trunk(c, cx, w, mix(bkA, z.void, 0.15), mix(bkA, z.rim, 0.3), bkL, bkR, i + 3);
    const by = 40 + ((i * 151) % 420), side = i % 2 ? 1 : -1;                       // a branch curving off the trunk
    each2((dx, dy) => { for (let k = 0; k < 70; k++) { const bx = cx + side * (w / 2 + k * 1.3) + dx, byy = by - Math.sin(k / 70 * 1.4) * 34 + dy; R(c, bx, byy, 2, Math.max(2, 7 - (k / 12 | 0)), bkA); R(c, bx, byy, 2, 1, bkH); } });
    for (let k = 0; k < 3; k++) glow(c, cx + side * (30 + k * 26), by - 18 - k * 8, 18, z.accent, '44');
  }
  for (let i = 0; i < 8; i++) { const x = rnd() * S, y = rnd() * S; each2((dx, dy) => { R(c, x + dx, y + dy, 2, 2, mix(bkA, z.accent, 0.5)); }); }
  // ── mid: slim dark trunks + hanging vines (low contrast: platforms must stay readable)
  c = mid.getContext('2d');
  for (let i = 0; i < 5; i++) { const w = 14 + (rnd() * 14 | 0); trunk(c, (i * 100 + rnd() * 60) | 0, w, mix(z.dark, z.void, 0.35), mix(z.dark, z.rock, 0.5), mix(z.void, '#000000', 0.3), mix(z.dark, z.void, 0.6), i + 7); }
  for (let i = 0; i < 9; i++) { const x = (rnd() * S) | 0, y0 = (rnd() * S) | 0, len = 30 + (rnd() * 60 | 0); each2((dx, dy) => { for (let k = 0; k < len; k++) R(c, x + dx + Math.round(Math.sin(k * 0.18 + i) * 2), y0 + dy + k, 1, 1, mix(z.dark, z.accent, k % 9 === 0 ? 0.3 : 0.08)); }); glow(c, x, y0 + len, 9, z.accent, '55'); }
  if (cfg.leaf) for (let i = 0; i < 14; i++) blob(c, rnd() * S, rnd() * S, 8 + (rnd() * 12 | 0), 3 + (rnd() * 3 | 0), mix(z.dark, z.haze, cfg.leaf === 2 ? 0.34 : 0.2));
  // ── fg: canopy silhouettes + hanging vines (dark, from the top of the screen)
  c = fg.getContext('2d'); const sil = mix(z.void, '#000000', 0.55), silL = mix(sil, z.rimD, 0.4);
  for (let i = 0; i < 12; i++) { const x = rnd() * S, r = 14 + (rnd() * 26 | 0); each((dx) => { for (let yy = 0; yy < r * 0.6; yy++) { const w = Math.floor(r * Math.sqrt(1 - Math.pow(1 - yy / (r * 0.6), 2))); R(c, x + dx - w, yy, w * 2, 1, yy > r * 0.6 - 2 ? silL : sil); } }); }
  for (let i = 0; i < 10; i++) { const x = (rnd() * S) | 0, len = 20 + (rnd() * 52 | 0); each((dx) => { for (let k = 0; k < len; k++) R(c, x + dx + Math.round(Math.sin(k * 0.2 + i) * 1.5), k, 1, 1, sil); R(c, x + dx - 1, len, 3, 2, '#ff9ae0'); }); }
  // ── fgb: root silhouettes + tiny mushrooms at the bottom
  c = fgb.getContext('2d');
  for (let i = 0; i < 9; i++) { const x = rnd() * S, wd = 20 + (rnd() * 40 | 0), hh = 12 + (rnd() * 30 | 0); each((dx) => { for (let yy = 0; yy < hh; yy++) { const w = Math.round(wd / 2 * (1 - yy / hh) + 1); R(c, x + dx - w, 80 - yy, w * 2, 1, yy === hh - 1 ? silL : sil); } }); }
  for (let i = 0; i < 6; i++) { const x = rnd() * S; each((dx) => { R(c, x + dx, 70, 1, 10, sil); R(c, x + dx - 3, 68, 7, 3, mix(sil, z.accent, 0.4)); }); }
}

// ───────────────────────── STORY: first memories ─────────────────────────
Object.assign(COND, {
  f2Bloom(s, w) { return w.ghosts.some((g) => g.perm && (g.grow || 0) > 0.6); },
  f2Lamp1(s, w) { const L = w.lanterns.filter((l) => l.ch === 'lamps4'); return L.some((l) => l.lit) && !L.every((l) => l.lit); },
  f2Lamps4(s, w) { const L = w.lanterns.filter((l) => l.ch === 'lamps4'); return L.length > 0 && L.every((l) => l.lit); },
  f2Lamps9(s, w) { const L = w.lanterns.filter((l) => l.ch === 'lamps9'); return L.length > 0 && L.every((l) => l.lit); },
  f2Ride(s, w) { const l = w.lifts[w.lifts.length - 1]; return !!l && l.ch === 'crown' && l._mv && l.py < l.oy - 40 && w.sol.gref === l && w.umbra.gref === l; },
});
Object.assign(STORY_DATA.memories, {
  m4: { chapter: 2, title: 'Сердце и деревья', scene: 'heartTrees', line: 'Когда-то деревья росли к тёплому шару посреди мира.' },
  m5: { chapter: 2, title: 'Тишина в лесу', scene: 'silenceForest', line: 'Огни леса гасли один за другим. Две искры спрятались в корнях.' },
  m6: { chapter: 2, title: 'Две искры', scene: 'twoSparks', line: 'Две искры. Одна нить.' },
});
Object.assign(STORY_DATA.chapters[1], {
  planned: false,
  relics: { r1: 'm4', r2: 'm5', r3: 'm6' },
  after: {
    m4: [{ a: 'emote', who: 'both', kind: 'look', dur: 1.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'sub', text: 'Деревья тянулись к теплу. Как мы.', dur: 3.2 }],
    m5: [{ a: 'emote', who: 'umbra', kind: 'worry', dur: 1.6 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.4 }, { a: 'wait', dur: 0.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'sub', text: 'Корни не выдали. Они помнят.', dur: 3 }],
    m6: [{ a: 'hug', dur: 1.8 }, { a: 'sub', text: 'Две искры. Это ведь мы?', dur: 3 }],
  },
  beats: [
    { id: 'intro2', on: { type: 'begin' }, steps: [
      { a: 'wait', dur: 0.9 }, { a: 'card', title: 'ГЛАВА II', sub: 'Лес, который помнит', dur: 3.6 }, { a: 'sub', text: 'Пахнет мокрой корой. И чем-то живым.', dur: 3 },
      { a: 'wait', dur: 1.8 }, { a: 'bubble', who: 'sol', icon: '?', dur: 1.4 }, { a: 'wait', dur: 0.9 }, { a: 'bubble', who: 'umbra', icon: 'dots', dur: 1.4 }, { a: 'sub', text: 'Тоннель кончается. Впереди — свет.', dur: 3 } ] },
    { id: 'f2_wonder', on: { zone: [18, 148, 24, 163] }, steps: [
      { a: 'lock', dur: 3.4 }, { a: 'zoom', z: 1.18 }, { a: 'boost', v: 1.2, dur: 4 }, { a: 'emote', who: 'both', kind: 'look', dur: 2.4 },
      { a: 'bubble', who: 'sol', icon: '!', dur: 1.6 }, { a: 'wait', dur: 1.2 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.6 },
      { a: 'sub', text: 'Лес. Живой. И он светится для нас.', dur: 3.6 }, { a: 'wait', dur: 2 }, { a: 'zoom', z: 1 } ] },
    { id: 'f2_spring', on: { type: 'spring' }, steps: [
      { a: 'emote', who: 'both', kind: 'joy', dur: 1.2 }, { a: 'bubble', who: 'sol', icon: 'note', dur: 1.4 }, { a: 'bubble', who: 'umbra', icon: 'spark', dur: 1.4 },
      { a: 'sub', text: 'Лес подбрасывает нас, как смеётся.', dur: 3 } ] },
    { id: 'f2_bloom', on: { cond: 'f2Bloom' }, steps: [
      { a: 'emote', who: 'sol', kind: 'joy', dur: 1.2 }, { a: 'bubble', who: 'umbra', icon: '!', dur: 1.3 }, { a: 'sub', text: 'Цветы просыпаются от света — и остаются.', dur: 3.2 } ] },
    { id: 'f2_hollow', on: { zone: [8, 130, 40, 139] }, steps: [
      { a: 'emote', who: 'umbra', kind: 'worry', dur: 2.4 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.6 }, { a: 'wait', dur: 1 },
      { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.5 }, { a: 'sub', text: 'Тут темно. Даже Умбре не по себе.', dur: 3.2 } ] },
    { id: 'f2_lamp1', on: { cond: 'f2Lamp1' }, steps: [
      { a: 'emote', who: 'umbra', kind: 'look', dur: 1.2 }, { a: 'sub', text: 'Первый огонёк. Темнота отступает.', dur: 2.8 } ] },
    { id: 'f2_lamps4', on: { cond: 'f2Lamps4' }, steps: [
      { a: 'boost', v: 1, dur: 3.2 }, { a: 'emote', who: 'both', kind: 'joy', dur: 1.2 }, { a: 'wait', dur: 0.8 }, { a: 'hug', dur: 1.6 },
      { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.5 }, { a: 'sub', text: 'Свет Соль рядом — и страх тает.', dur: 3.2 } ] },
    { id: 'f2_haul', on: { cond: 'haulDone' }, steps: [
      { a: 'emote', who: 'umbra', kind: 'joy', dur: 0.8 }, { a: 'bubble', who: 'sol', icon: 'up', dur: 1.4 }, { a: 'sub', text: 'Вместе — выше.', dur: 2.4 } ] },
    { id: 'f2_death', on: { type: 'respawn' }, steps: [
      { a: 'wait', dur: 0.4 }, { a: 'emote', who: 'both', kind: 'worry', dur: 1 }, { a: 'sub', text: 'Лес терпелив. Ещё раз.', dur: 2.6 } ] },
    { id: 'f2_lamps9', on: { cond: 'f2Lamps9' }, steps: [
      { a: 'lock', dur: 4 }, { a: 'zoom', z: 1.25 }, { a: 'boost', v: 1.5, dur: 5 }, { a: 'emote', who: 'both', kind: 'look', dur: 2.4 },
      { a: 'sub', text: 'Ствол раскрылся. Корни светятся изнутри.', dur: 3.2 }, { a: 'wait', dur: 2.6 }, { a: 'sub', text: 'Дерево-архив. Оно помнит всех.', dur: 3 }, { a: 'zoom', z: 1 } ] },
    { id: 'f2_archive', on: { zone: [19, 62, 22, 86] }, steps: [
      { a: 'emote', who: 'both', kind: 'look', dur: 2.2 }, { a: 'bubble', who: 'sol', icon: '!', dur: 1.4 }, { a: 'wait', dur: 1 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.5 },
      { a: 'sub', text: 'В корнях — картинки. Это наши первые дни.', dur: 3.6 } ] },
    { id: 'f2_ride', on: { cond: 'f2Ride' }, steps: [
      { a: 'emote', who: 'both', kind: 'sit', dur: 3.6 }, { a: 'bubble', who: 'umbra', icon: 'note', dur: 2 }, { a: 'sub', text: 'Лист света несёт нас к вершине.', dur: 3.4 } ] },
    { id: 'win2', on: { type: 'win' }, steps: [
      { a: 'sub', text: 'Лес запомнил нас. Теперь — выше.', dur: 3.6 }, { a: 'hug', dur: 2.6 },
      { a: 'card', title: 'КОНЕЦ ГЛАВЫ II · ДАЛЕЕ', sub: 'Замёрзшее небо', dur: 4.2, tail: 'Глава III' } ] },
  ],
});
MEMORY_SCENES.heartTrees = (c, t, h) => {
  h.ground(); const k = Math.min(1, t / 5), r = 11 + Math.sin(t * 2) * 1;
  h.glow(96, 46, 62, '#ffb347', 0.8); h.circ(96, 46, r + 2, '#ffb347'); h.circ(96, 46, r, '#ffe9a0'); h.circ(96, 46, r - 5, '#fffbe8');
  [[14, 0.6], [34, 0.9], [58, 1.1], [134, 1.1], [158, 0.9], [178, 0.6]].forEach(([x0, sc], i) => {
    const hgt = Math.round((26 + 24 * sc) * k), lean = (96 - x0) * 0.22 * k; const col = i % 2 ? '#2a1a4a' : '#221440';
    for (let y = 0; y < hgt; y++) h.P(x0 + lean * (y / Math.max(1, hgt)), 92 - y, 4 + Math.round(sc * 2), 1, col);
    const tx = x0 + lean, ty = 92 - hgt; h.circ(tx, ty, 8 + Math.round(sc * 4), '#4a3a8a'); h.circ(tx - 2, ty - 2, 5 + Math.round(sc * 3), i % 2 ? '#c070c0' : '#7a68c8');
    h.glow(tx, ty, 18, '#ffb8e0', 0.18 * k);
  });
  for (let i = 0; i < 14; i++) h.P(96 + Math.sin(t * 0.8 + i * 2) * (24 + i * 3), 46 - ((t * 9 + i * 7) % 44), 1, 1, '#ffe9a0');
  h.cre('umbra', 62, 92, 1, 0.9); h.cre('sol', 130, 92, -1, 0.9);
};
MEMORY_SCENES.silenceForest = (c, t, h) => {
  h.ground(); const lit = Math.max(0, 30 - Math.floor(t * 3.2));
  for (let i = 0; i < 7; i++) { const x = 12 + i * 28, hh = 52 + (i * 13) % 20; h.P(x, 92 - hh, 5, hh, '#17102a'); h.circ(x + 2, 92 - hh, 13, '#1c1434'); }
  for (let i = 0; i < 30; i++) { const x = 8 + (i * 41) % 176, y = 22 + (i * 23) % 56; if (i < lit) { h.P(x, y, 2, 2, i % 3 ? '#ffd8f0' : '#a8e8ff'); h.glow(x, y, 7, '#ffb8e8', 0.25); } else h.P(x, y, 2, 2, '#241a3a'); }
  const hide = Math.min(1, Math.max(0, (t - 3) / 5)); const sy = 88 - hide * 2;
  h.glow(86, sy, 14, '#ffe9a0', 0.6 * (1 - hide * 0.4)); h.circ(86, sy, 2, '#fff2c0'); h.glow(104, sy, 14, '#7a58ff', 0.6 * (1 - hide * 0.4)); h.circ(104, sy, 2, '#b8a0ff');
  for (let i = 0; i < 9; i++) { const rx = 62 + i * 8, rl = 6 + ((i * 7) % 9) * hide; h.P(rx, 93 - rl, 4, rl + 1, '#0a0614'); }
  h.P(0, 92, 192, 16, '#0a0614');
};
MEMORY_SCENES.twoSparks = (c, t, h) => {
  const k = Math.min(1, t / 6); const ax = 62 + k * 16, bx = 130 - k * 16, ay = 58 + Math.sin(t * 1.6) * 3, by = 50 + Math.cos(t * 1.5) * 3;
  h.glow(ax, ay, 26, '#ffe9a0', 0.7); h.circ(ax, ay, 4, '#fff2c0'); h.glow(bx, by, 26, '#7a58ff', 0.7); h.circ(bx, by, 4, '#b8a0ff');
  for (let i = 0; i <= 40; i++) { const s = i / 40, a = Math.min(1, Math.max(0, t / 2.5 - s)); h.P(ax + (bx - ax) * s, ay + (by - ay) * s + Math.sin(s * 3.14) * 9 * (1 - k * 0.6), 2, 2, `rgba(${(255 - 90 * s) | 0},${(214 - 70 * s) | 0},255,${a})`); }
  if (t > 4) h.glow((ax + bx) / 2, (ay + by) / 2 + 4, 14, '#fff2c0', Math.min(0.8, (t - 4) * 0.4));
  h.P(176, 0, 3, 34 + Math.min(20, t * 6), `rgba(255,255,255,${0.1 + 0.05 * Math.sin(t * 3)})`);   // an unseen hand
  for (let i = 0; i < 22; i++) h.P((i * 47 + t * 3) % 192, 6 + (i * 29) % 90, 1, 1, i % 4 ? '#3a2a6a' : '#6a5aa0');
};
