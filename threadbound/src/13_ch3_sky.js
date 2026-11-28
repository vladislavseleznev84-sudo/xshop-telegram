// THREADBOUND — Chapter III · «Замёрзшее небо» (The Frozen Sky)
// Level + theme + story, all in this one file. LEVELS[2] = buildLevel3.
// Mechanics: ICE (slippery floors) → WIND (updrafts, headwind/tailwind gaps) → THIN ICE (crumble) + timed levers → everything together.
function buildLevel3() {
  const W = 64, H = 180;
  const tiles = new Uint8Array(W * H).fill(T_ROCK);
  const ents = [];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = v; };
  const fill = (x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, v); };
  const air = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_AIR);
  const rock = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ROCK);
  const brick = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_BRICK);
  const ice = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ICE);
  const illu = (x1, y1, x2, y2) => fill(x1, y1, x2, y2, T_ILLU);
  const plat = (x, y, w) => fill(x, y, x + w - 1, y, T_PLAT);
  const spikes = (x1, y, x2) => fill(x1, y, x2, y, T_SPIKE);
  const E = (o) => { ents.push(o); return o; };
  // zig-zag of one-way planks climbing from row yBottom up to yTop (2 rows apart) between two columns
  const zig = (xl, xr, yBottom, yTop, w) => { let i = 0; for (let y = yBottom; y >= yTop; y -= 2, i++) plat(i % 2 === 0 ? xl : xr, y, w || 3); };

  // ───────── C1 · FROZEN CAVE MOUTH (floor row 172): the first ice ─────────
  air(2, 163, 36, 171);
  ice(13, 172, 21, 173);
  air(22, 172, 23, 174); spikes(22, 174, 23);
  ice(24, 172, 34, 173);
  E({ t: 'sign', x: 8, y: 171, text: 'Лёд скользкий. Отпусти кнопку заранее — ты ещё проедешь' });
  E({ t: 'cp', x: 11, y: 171, id: 1 });
  E({ t: 'shard', x: 17, y: 169, id: 's1' });
  E({ t: 'shard', x: 22.5, y: 168.5, id: 's2' });
  E({ t: 'sign', x: 20, y: 171, text: 'Шипы за льдом. Разбегись и прыгай' });

  // ───────── C2 · THE ICE STAIRCASE (shaft x37-50, solid ice steps climbing to the chimney floor, row 159) ─────────
  air(37, 159, 50, 171);
  ice(38, 170, 39, 171); ice(40, 168, 41, 171); ice(42, 166, 43, 171); ice(44, 164, 46, 171); ice(47, 162, 50, 171);
  E({ t: 'shard', x: 41, y: 165.5, id: 's4' });
  E({ t: 'sign', x: 48, y: 161, text: 'Ступень в три плитки. Соль наверху — держи кнопку нити, и Умбру подтянет' });
  E({ t: 'mural', x: 36, y: 171, text: 'Лёд помнит тех, кто здесь шёл. Скользить — это тоже идти.' });

  // ───────── C3 · THE CHIMNEY (first wind: updrafts) ─────────
  air(50, 134, 61, 158);
  E({ t: 'cp', x: 53, y: 158, id: 2 });
  E({ t: 'sign', x: 55, y: 158, text: 'Тёплый поток поднимает вверх. Встань в него и держи вправо-влево' });
  E({ t: 'wind', x: 56, y: 147, w: 4, h: 12, fx: 0, fy: -1300 });
  rock(50, 147, 55, 148);                                       // ledge M
  E({ t: 'wind', x: 50, y: 135, w: 4, h: 12, fx: 0, fy: -1300 });
  E({ t: 'shard', x: 58, y: 152, id: 's5' });
  E({ t: 'shard', x: 52, y: 141, id: 's6' });
  // secret 1 · behind an illusion in the east wall of the chimney foot: a crack gives it away, Sol's light shows it
  air(62, 155, 63, 158); illu(62, 155, 62, 158);
  E({ t: 'relic', x: 63, y: 158, id: 'r1', text: 'Двое летели порознь. Между ними — тонкая нить.' });
  E({ t: 'mural', x: 59, y: 158, text: 'Свет Соль видит сквозь камень. Там, где трещина.' });
  // secret 3 · bonus draft above the first one, the niche in the east wall
  E({ t: 'wind', x: 58, y: 131, w: 2, h: 16, fx: 0, fy: -1300 });
  rock(60, 131, 61, 132); air(60, 128, 61, 130);
  E({ t: 'relic', x: 61, y: 130, id: 'r3', text: 'Выше облаков — тишина. Но кто-то слушает.' });

  // ───────── C4 · THE THERMALS (hall floor row 135, going west): 5-tile gaps that only the warm updrafts let you cross ─────────
  air(5, 125, 61, 134);
  air(19, 135, 43, 142); spikes(19, 142, 43);
  [34, 24].forEach((sx) => { rock(sx, 135, sx + 4, 136); rock(sx + 1, 137, sx + 3, 138); ice(sx, 135, sx + 4, 135); });   // ice floes: stones of the chasm
  [[39, 5], [29, 5], [19, 5]].forEach((g) => E({ t: 'wind', x: g[0], y: 126, w: g[1], h: 8.2, fx: 0, fy: -700 }));
  E({ t: 'cp', x: 46, y: 134, id: 3 });
  E({ t: 'sign', x: 44, y: 134, text: 'Над пропастью тёплый поток. Прыгни в него — он удержит тебя в воздухе' });
  [[41.5, 130], [21.5, 130]].forEach((p) => E({ t: 'shard', x: p[0], y: p[1], id: 'sx' }));
  // secret 2 · a shadow gate in the west wall: only Umbra's shade slips through
  air(2, 131, 4, 134); E({ t: 'gate', x: 4, y: 131, w: 1, h: 4 });
  E({ t: 'relic', x: 2, y: 134, id: 'r2', text: 'Тот, кто держал нить, не отпустил. Он стал тенью, чтобы не упасть.' });
  E({ t: 'mural', x: 7, y: 134, text: 'Тень идёт туда, куда свет не смеет.' });
  air(5, 117, 12, 124); zig(6, 10, 133, 119, 3);          // planks up to hall 5

  // ───────── C5 · THE ICE GAUNTLET (hall floor row 117, going east) ─────────
  air(5, 107, 58, 116);
  ice(18, 117, 26, 118);
  air(27, 117, 28, 119); spikes(27, 119, 28);
  ice(29, 117, 36, 118);
  air(37, 117, 38, 119); spikes(37, 119, 38);
  ice(44, 117, 52, 118);
  E({ t: 'cp', x: 14, y: 116, id: 4 });
  E({ t: 'sign', x: 16, y: 116, text: 'Лёд и шипы. Не разгоняйся без нужды — прыгай у самого края' });
  E({ t: 'cp', x: 41, y: 116, id: 5 });
  E({ t: 'shard', x: 27.5, y: 112.5, id: 's11' });
  E({ t: 'shard', x: 37.5, y: 112.5, id: 's12' });
  air(53, 101, 61, 116); zig(54, 58, 115, 103, 3);        // planks up to hall 6 (7 planks, left column first and last)

  // ───────── C6 · THE THIN-ICE LAKE (hall floor row 101, going west): crumbling stretches between solid ice islands; a timed lever opens the last door ─────────
  air(16, 91, 61, 100);
  air(18, 101, 43, 105); spikes(18, 105, 43);
  [[35, 39], [26, 30], [18, 21]].forEach((i) => { rock(i[0], 101, i[1], 105); ice(i[0], 101, i[1], 101); });   // islands
  [42, 40, 33, 31, 24, 22].forEach((x) => E({ t: 'crumble', x, y: 101, w: 2 }));                              // thin ice: three stretches of 4 tiles
  E({ t: 'cp', x: 47, y: 100, id: 6 });
  E({ t: 'sign', x: 45, y: 100, text: 'Тонкий лёд проваливается. Переходи по одному и возвращайся к нити: ⇄ — смена героя' });
  E({ t: 'shard', x: 37, y: 97, id: 's13' });
  E({ t: 'cp', x: 27, y: 100, id: 7 });
  E({ t: 'lever', x: 29, y: 100, ch: 'thaw', mode: 'timed', time: 14 });
  E({ t: 'sign', x: 26, y: 100, text: 'Рычаг откроет дверь ненадолго. Лёд позади уже вернулся — иди по одному, потом вместе' });
  air(5, 97, 15, 100); E({ t: 'door', x: 14, y: 97, w: 1, h: 4, ch: 'thaw' });
  air(5, 85, 12, 96); zig(10, 6, 99, 87, 3);              // planks up to hall 7 (7 planks, right column first and last)

  // ───────── C7 · THE STORM (hall floor row 85, going east): headwind pits, a shelter, a bluff ─────────
  air(5, 75, 61, 84);
  air(22, 85, 23, 87); spikes(22, 87, 23);
  air(28, 85, 31, 86);                                      // shelter pocket (2 deep, out of the wind)
  air(34, 85, 35, 87); spikes(34, 87, 35);
  rock(38, 82, 43, 84); ice(38, 82, 43, 82);                // bluff: 3-tile step for Umbra (hoist)
  air(46, 85, 47, 87); spikes(46, 87, 47);
  E({ t: 'wind', x: 14, y: 75, w: 22, h: 9.2, fx: -200, fy: 80 }); E({ t: 'wind', x: 44, y: 75, w: 8, h: 9.2, fx: -200, fy: 80 });   // not over the bluff: standing there stays calm
  E({ t: 'cp', x: 15, y: 84, id: 7 });
  E({ t: 'sign', x: 17, y: 84, text: 'Буря дует в лицо. Прыгай — ветер короче прыжок. Укрыться можно в яме' });
  E({ t: 'cp', x: 29, y: 86, id: 8 });
  E({ t: 'shard', x: 23, y: 80.5, id: 's14' });
  E({ t: 'sign', x: 36, y: 84, text: 'Выступ в три плитки: Соль наверху держит нить — Умбру подтянет' });
  air(53, 69, 61, 84); zig(54, 58, 83, 71, 3);            // planks up to hall 8

  // ───────── C8 · THE FROZEN RUINS (hall floor row 69, going west): Sol's light grows ice-blooms, Umbra's shade opens the gate ─────────
  air(16, 59, 61, 68);
  air(20, 69, 39, 73); spikes(20, 73, 39);
  [[36, 68], [32, 66], [28, 64], [24, 66], [20, 68]].forEach((b) => E({ t: 'ghost', x: b[0], y: b[1], w: 3, perm: true }));
  E({ t: 'mural', x: 44, y: 68, text: 'Свет Соль будит ледяные цветы. Они вырастут — и останутся.' });
  E({ t: 'cp', x: 42, y: 68, id: 9 });
  E({ t: 'shard', x: 28.5, y: 61, id: 's16' });
  air(5, 65, 15, 68); E({ t: 'gate', x: 15, y: 65, w: 1, h: 4, ch: 'rune8' });
  E({ t: 'lever', x: 13, y: 68, ch: 'rune8', mode: 'latch' });
  E({ t: 'sign', x: 17, y: 68, text: 'Врата теней. Умбра пройдёт сквозь них (✦) и потянет рычаг — откроет путь всем' });
  air(5, 53, 12, 64); zig(10, 6, 67, 55, 3);              // planks up to hall 9

  // ───────── C9 · THE SUMMIT RUN (hall floor row 53, going east): ice + headwind + thin ice + a timed door ─────────
  air(5, 43, 45, 52);
  ice(18, 53, 30, 54);
  air(31, 53, 32, 55); spikes(31, 55, 32);
  ice(33, 53, 38, 54);
  air(39, 53, 44, 57); spikes(39, 57, 44);
  [39, 41, 43].forEach((x) => E({ t: 'crumble', x, y: 53, w: 2 }));
  ice(45, 53, 52, 54);
  air(46, 49, 52, 52); rock(46, 43, 52, 48); E({ t: 'door', x: 48, y: 49, w: 1, h: 4, ch: 'sprint' });
  E({ t: 'wind', x: 20, y: 43, w: 24, h: 9.2, fx: -200, fy: 80 });
  E({ t: 'cp', x: 15, y: 52, id: 10 });
  E({ t: 'lever', x: 16, y: 52, ch: 'sprint', mode: 'timed', time: 14 });
  E({ t: 'sign', x: 14, y: 52, text: 'Дверь откроется ненадолго. Бегом: лёд, шипы, ветер и тонкий мост' });
  E({ t: 'cp', x: 50, y: 52, id: 11 });
  E({ t: 'shard', x: 31.5, y: 48, id: 's17' });
  air(53, 37, 61, 52); zig(54, 58, 51, 39, 3);            // planks up to the altar

  // ───────── C10 · THE ALTAR (hall floor row 37, going west) → tower → gate of light ─────────
  air(13, 27, 61, 36);
  brick(24, 35, 40, 36); brick(30, 33, 34, 34);             // dais and the altar stone
  brick(28, 17, 36, 26); ice(29, 18, 35, 25);               // the mirror of ice set high in the north wall (the shrine's window)
  E({ t: 'cp', x: 50, y: 36, id: 12 });
  E({ t: 'mural', x: 44, y: 36, text: 'Здесь Сердце было одним. Лёд всё помнит.' });
  E({ t: 'shard', x: 28, y: 32, id: 's18' });
  E({ t: 'mural', x: 18, y: 36, text: 'Свет — это память, которая решила светить.' });
  air(5, 14, 12, 36); zig(10, 6, 35, 17, 3);
  air(5, 10, 12, 13); brick(4, 9, 13, 9); brick(4, 10, 4, 13);
  E({ t: 'cp', x: 16, y: 36, id: 13 });
  E({ t: 'exit', x: 7, y: 15, ending: false });

  ents.filter((e) => e.t === 'shard').forEach((e, i) => { e.id = 's' + (i + 1); });
  ents.filter((e) => e.t === 'cp').forEach((e, i) => { e.id = i + 1; });                 // checkpoints are numbered in path order
  const start = { sol: { x: 6 * TS, y: 171 * TS }, umbra: { x: 8.5 * TS, y: 171 * TS } };
  return { id: 3, W, H, tiles, ents, start, name: 'Замёрзшее небо', biome: 'sky', zoneSet: 'sky', skin: 'sky', startRow: 172, exitRow: 14,
    links: [[49, 162, 52, 159, 'hoist C2 top'], [56, 159, 48, 135, 'updraft chimney'], [59, 159, 61, 131, 'bonus draft niche'],
      [44, 135, 37, 135, 'thermal gap 1'], [34, 135, 27, 135, 'thermal gap 2'], [24, 135, 17, 135, 'thermal gap 3'],
      [37, 85, 39, 82, 'hoist C7 bluff'], [19, 69, 12, 69, 'shadow gate lever C8 (Umbra opens it for Sol)']],
    help: { 0: 'Идите вверх по ледяным ступеням. Тормозите заранее: лёд скользкий.', 1: 'Ступень в три плитки: Соль наверху, кнопка нити — Умбру подтянет.', 2: 'Встаньте в тёплый поток справа и держите в сторону ступени.',
      3: 'Прыгайте в поток над пропастью: он удержит в воздухе. Переходите по одному (⇄).', 4: 'Лёд скользкий: отпускайте кнопку заранее, прыгайте у самого края.', 5: 'Следующие шипы за широким льдом. Не спешите.',
      6: 'Тонкий лёд проваливается. Переходите по одному, потом вместе: ⇄ меняет героя.', 7: 'Рычаг на острове откроет дверь ненадолго. Дальше — последний мост, потом бегом к двери.', 8: 'Буря: прыжки короче. Яма посередине — укрытие.', 9: 'Выступ в три плитки: Соль наверху держит нить.',
      10: 'Темно: Соль, ✦ пробуждает ледяные цветы. Умбра, ✦ — пройти врата теней.', 11: 'Рычаг, потом бегом: лёд, ветер, шипы — дверь закроется.', 12: 'Поднимайтесь к алтарю.', 13: 'Подойдите к алтарю вместе.', 14: 'Свет зовёт выше — на башню.' } };
}
LEVELS[2] = buildLevel3;

// ═════════════════════════════ THEME: the frozen sky ═════════════════════════════
Object.assign(ZONES, {
  S1: { void: '#120c2c', dark: '#1b1642', rock: '#3a356c', rim: '#eadcff', rimD: '#7a68c0', accent: '#ff9ad0', amb: '#6c609e', haze: '#9a4aa8' },   // dusk-violet cliffs
  S2: { void: '#0a1832', dark: '#11264c', rock: '#2d4c86', rim: '#e8f8ff', rimD: '#6aa4e0', accent: '#8ff0ff', amb: '#6e88b8', haze: '#3f78c8' },   // icy blue-white
  S4: { void: '#0c1226', dark: '#141c38', rock: '#2a3a68', rim: '#d8e8ff', rimD: '#5a78b8', accent: '#b8d8ff', amb: '#566a98', haze: '#6a88c0' },   // storm
  S5: { void: '#0a1630', dark: '#0f2040', rock: '#28446e', rim: '#a8f0e8', rimD: '#4a8aa8', accent: '#7affd8', amb: '#4a6694', haze: '#2a8a9a' },   // frozen ruins (darker, teal)
  S3: { void: '#170f44', dark: '#1f1a5c', rock: '#473e90', rim: '#fff0fb', rimD: '#a490e8', accent: '#86ffd8', amb: '#8c84c8', haze: '#c060c8' },   // aurora summit
});
ZONE_SETS.sky = { keys: [[180, 'S1'], [134, 'S1'], [118, 'S2'], [94, 'S2'], [88, 'S4'], [74, 'S4'], [70, 'S5'], [58, 'S5'], [52, 'S3'], [0, 'S3']],
  style: { S1: 'sky', S2: 'sky', S3: 'sky', S4: 'sky', S5: 'sky' } };
SKINS.sky = { plank: ['#14243e', '#f0faff', '#8aa4cc', '#3e5688', '#2c4068'], door: ['#0c1630', '#2a4a86', '#8ac4f0', '#14284e'], lift: ['#14243e', '#f0faff', '#6a88b8', '#34507e'], glyph: '#ff8aa8' };

function skyBg(o, kind) {
  const { far, arch, mid, fg, fgb, z, S, rnd, R, mix } = o; const TAU = Math.PI * 2;
  const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  let c = far.getContext('2d');
  for (let i = 0; i < 8; i++) { const x = rnd() * S, y = rnd() * S, r = 70 + rnd() * 120; wrap((dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, z.haze + (kind === 'storm' ? '3a' : '55')); g.addColorStop(1, z.haze + '00'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
  const stars = kind === 'storm' ? 14 : kind === 'ruins' ? 30 : 70;
  for (let i = 0; i < stars; i++) { const x = (rnd() * S) | 0, y = (rnd() * S) | 0; R(c, x, y, 1, 1, rnd() < 0.3 ? '#ffffff' : mix(z.rim, z.haze, 0.5)); if (rnd() < 0.08) { R(c, x - 1, y, 3, 1, mix(z.rim, z.void, 0.4)); R(c, x, y - 1, 1, 3, mix(z.rim, z.void, 0.4)); } }
  if (kind === 'aurora' || kind === 'dusk') {                         // aurora curtains (strong at the summit, faint in the dusk)
    const bands = kind === 'aurora' ? 3 : 1;
    for (let b = 0; b < bands; b++) { const k1 = 1 + b, ph = rnd() * TAU, base = 90 + b * 110 + rnd() * 40, amp = 26 + rnd() * 20, col = [z.accent, '#ff9ae0', '#9ab8ff'][b % 3];
      for (let x = 0; x < S; x += 2) { const y0 = base + Math.sin(x / S * TAU * k1 + ph) * amp + Math.sin(x / S * TAU * (k1 + 2) + ph * 2) * 8, len = 90 + Math.sin(x / S * TAU * (k1 + 1) + ph) * 30;
        for (let q = 0; q < 12; q++) { c.globalAlpha = (kind === 'aurora' ? 0.2 : 0.09) * (1 - q / 12) * (0.6 + 0.4 * Math.sin(x * 0.13 + b)); R(c, x, y0 + q * (len / 12), 2, len / 12 + 1, col); } } }
    c.globalAlpha = 1; }
  const ridge = (ctx, base, amp, k, col, cap, seed) => { const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
    for (let x = 0; x < S; x++) { const a = x / S * TAU; const y = Math.round(base - Math.abs(Math.sin(a * k + ph[0])) * amp - Math.sin(a * (k * 2 + 1) + ph[1]) * amp * 0.25 - Math.sin(a * (k * 3 + 2) + ph[2]) * amp * 0.1);
      R(ctx, x, y, 1, S - y, col); const h = 3 + Math.round(amp * 0.07 * (1 + Math.sin(a * 7 + seed))); R(ctx, x, y, 1, h, cap); R(ctx, x, y + h, 1, 1, mix(cap, col, 0.5)); } };
  ridge(c, 430, 150, 3, mix(z.void, z.haze, 0.28), mix(z.haze, z.rim, 0.5), 1);
  ridge(c, 500, 110, 4, mix(z.void, z.rock, 0.5), mix(z.rock, z.rim, 0.6), 4);
  // arch layer: frozen ruins, crystal spires, broken colonnades (silhouettes with one bright edge)
  c = arch.getContext('2d'); const acol = mix(z.void, z.rock, kind === 'ruins' ? 0.7 : 0.5), alit = mix(acol, z.rim, 0.4);
  for (let i = 0; i < 5; i++) {
    const cx = (i * 104 + rnd() * 50) | 0, h = 80 + (rnd() * 150 | 0), w = 12 + (rnd() * 14 | 0), by = 100 + (rnd() * 360 | 0);
    wrap((dx, dy) => { if (dy) return; for (let k = 0; k < h; k++) { const ww = kind === 'ruins' ? w : Math.max(2, Math.round(w * (1 - k / h * 0.9))); R(c, cx + dx - (ww >> 1), by - k, ww, 1, acol); R(c, cx + dx - (ww >> 1), by - k, 1, 1, alit); } if (kind === 'ruins') { R(c, cx + dx - (w >> 1) - 3, by - h - 3, w + 6, 4, acol); R(c, cx + dx - (w >> 1) - 3, by - h - 3, w + 6, 1, alit); } });
    if (kind === 'ruins' && i % 2 === 0) { const r = 32 + (rnd() * 16 | 0); for (let a = 0; a <= 180; a += 3) { const rad = a * Math.PI / 180; wrap((dx, dy) => { if (dy) return; R(c, cx + r + dx - Math.cos(rad) * r, by - h - 3 - Math.sin(rad) * r * 0.8, 3, 3, a % 9 === 0 ? alit : acol); }); } }
  }
  for (let i = 0; i < 14; i++) { const x = rnd() * S, y = rnd() * S, sz = 2 + (rnd() * 3 | 0); wrap((dx, dy) => { R(c, x + dx, y + dy, sz, sz, z.accent); R(c, x + dx - 1, y + dy - 1, sz + 2, sz + 2, mix(acol, z.accent, 0.22)); }); }
  // mid: low-contrast jagged ice, drifting snow dots
  c = mid.getContext('2d'); const mcol = mix(z.dark, z.void, 0.35), mlit = mix(mcol, z.rimD, 0.35);
  for (let i = 0; i < 9; i++) { const x = rnd() * S, h = 50 + rnd() * 120, w = 8 + rnd() * 16, y0 = rnd() < 0.5 ? 0 : S, dir = y0 === 0 ? 1 : -1;
    wrap((dx, dy) => { if (dy) return; for (let k = 0; k < h; k++) { const ww = Math.max(1, Math.round(w * (1 - k / h))); R(c, x + dx - ww / 2, y0 + dir * k - (dir < 0 ? 1 : 0), ww, 1, mcol); R(c, x + dx - ww / 2, y0 + dir * k - (dir < 0 ? 1 : 0), 1, 1, mlit); } }); }
  const flakes = kind === 'storm' ? 150 : 70;
  for (let i = 0; i < flakes; i++) { const x = rnd() * S, y = rnd() * S; c.globalAlpha = 0.25 + rnd() * 0.3; if (kind === 'storm') R(c, x, y, 3 + (rnd() * 4 | 0), 1, '#e8f4ff'); else R(c, x, y, 1, 1, '#f4faff'); } c.globalAlpha = 1;
  // foreground: icicles from the top, snow drifts at the bottom
  c = fg.getContext('2d'); const fcol = kind === 'aurora' ? '#0a0626' : '#060b1c';
  for (let i = 0; i < 16; i++) { const x = rnd() * S, len = 16 + rnd() * 60, w = 6 + rnd() * 12; for (let k = 0; k < len; k++) { const ww = Math.max(1, Math.round(w * (1 - k / len))); for (const dx of [-S, 0, S]) R(c, x + dx - ww / 2, k, ww, 1, fcol); } }
  for (let x = 0; x < S; x += 4) R(c, x, 0, 4, 2 + Math.round(o.hash2(x, 1, 9) * 5), fcol);
  c = fgb.getContext('2d');
  for (let i = 0; i < 8; i++) { const x = rnd() * S, h = 10 + rnd() * 22, w = 60 + rnd() * 90; for (let k = 0; k < h; k++) { const ww = Math.round(w * Math.sqrt(1 - ((h - k) / h) ** 2)); for (const dx of [-S, 0, S]) R(c, x + dx - ww / 2, 80 - h + k, ww, 1, fcol); } }
}
BG_THEMES.S1 = (o) => skyBg(o, 'dusk'); BG_THEMES.S2 = (o) => skyBg(o, 'ice'); BG_THEMES.S4 = (o) => skyBg(o, 'storm'); BG_THEMES.S5 = (o) => skyBg(o, 'ruins'); BG_THEMES.S3 = (o) => skyBg(o, 'aurora');

// frost on the rock: bright rims get a snow crust, deep rock gets faint cold strata
TILE_TEX.sky = (col, X, Y, depth, e, top, z, nv, t) => {
  if (e < 3.5) { const k = (3.5 - e) / 3.5 * (top ? 0.5 : 0.2); col = mix2(col, [236, 246, 255], k); if (hash2(X, Y, 91) < 0.018) col = [255, 255, 255]; return col; }
  if (depth > 5 && (((Y >> 2) + (X >> 5)) % 7 === 0)) return mix2(col, z.rimD, 0.1);
};
PROP_STYLES.sky = (h, tx, ty, t, r) => {
  const { ctx, R, mix, T, free, zc, lv } = h; const solid = t === T_ROCK || t === T_ICE || t === T_BRICK;
  if (!solid) return;
  const fx = tx * TS, fy = ty * TS;
  if (T(tx, ty - 1) === T_AIR && free(tx, ty - 1) && T(tx - 1, ty - 1) !== T_SPIKE && T(tx + 1, ty - 1) !== T_SPIKE && t !== T_BRICK) {
    if (t === T_ROCK && r < 0.5) { // snow drift on the floor (never taller than 3 px, so edges stay readable)
      const mw = 6 + ((r * 28) | 0) % 8, mx = fx + 1 + ((r * 97) | 0) % (14 - mw + 1); const sh = mix('#c4d4f4', zc.rimD, 0.3);
      for (let k = 0; k < 3; k++) R(ctx, mx + k * 2, fy - 1 - k, mw - k * 4 > 1 ? mw - k * 4 : 2, 1, k === 2 ? '#ffffff' : '#e4eeff'); R(ctx, mx, fy - 1, mw, 1, sh); R(ctx, mx + 1, fy - 1, mw - 2, 1, '#dfeaff');
    }
    if (r > 0.9 && r < 0.935 && t === T_ROCK) { // ice crystals: little glowing shards
      const n = 2 + ((r * 100) | 0) % 2;
      for (let k = 0; k < n; k++) { const bx = fx + 4 + k * 4, ht = 5 + ((k * 3 + tx) % 5); for (let q = 0; q < ht; q++) { const w = q > ht - 3 ? 1 : 2; R(ctx, bx, fy - 1 - q, w, 1, q === ht - 1 ? '#ffffff' : mix(zc.accent, '#ffffff', q / ht * 0.7)); } R(ctx, bx, fy - 1, 1, ht - 1, mix(zc.accent, '#000000', 0.2)); }
      lv.decor.push({ x: fx + 8, y: fy - 6, col: zc.accent, glow: 1 });
    }
    if (r > 0.6 && r < 0.64 && ty < 72 && ty > 56 && t === T_ROCK) { // broken frozen column stub (ruins)
      const hh = 7 + ((r * 1000) | 0) % 8, bx = fx + 4; R(ctx, bx, fy - hh, 8, hh, '#0c1a36'); R(ctx, bx + 1, fy - hh, 6, hh, mix(zc.rock, zc.rim, 0.15)); R(ctx, bx + 1, fy - hh, 6, 1, zc.rim); R(ctx, bx + 5, fy - hh + 2, 1, hh - 2, mix(zc.rock, '#000000', 0.3)); R(ctx, bx + 2, fy - hh - 1, 2, 1, zc.rimD);
    }
  }
  if (T(tx, ty + 1) === T_AIR && free(tx, ty + 1) && ty + 1 < 178 && t !== T_BRICK && r > 0.55 && r < 0.66) { // long hanging icicle
    const ln = 9 + ((r * 1000) | 0) % 12, x0 = fx + 4 + ((r * 77) | 0) % 8;
    for (let k = 0; k < ln; k++) { const w = Math.max(1, 3 - ((k * 3 / ln) | 0)); R(ctx, x0, fy + TS + k, w, 1, k > ln - 3 ? '#ffffff' : mix('#dff4ff', zc.rimD, k / ln * 0.7)); }
  }
};

// ═════════════════════════════ STORY: the truth ═════════════════════════════
Object.assign(STORY_DATA.memories, {
  m7: { chapter: 3, title: 'Раскол', scene: 'skySplit', line: 'Сердце раскололось надвое. Но между половинками осталась тонкая нить.' },
  m8: { chapter: 3, title: 'Хранитель', scene: 'skyKeeper', line: 'Кто-то высокий и добрый завязал нить — пока мир гас.' },
  m9: { chapter: 3, title: 'Два голоса', scene: 'skyVoices', line: '«Если мы разделимся, мир будет жить». — «Тогда мы найдём друг друга».' },
});
Object.assign(STORY_DATA.chapters[2], {
  relics: { r1: 'm7', r2: 'm8', r3: 'm9' },
  after: {
    m7: [{ a: 'emote', who: 'both', kind: 'look', dur: 1.6 }, { a: 'bubble', who: 'sol', icon: '?', dur: 1.4 }, { a: 'wait', dur: 0.5 }, { a: 'bubble', who: 'umbra', icon: 'dots', dur: 1.6 }, { a: 'sub', text: 'Две половины. И нить между ними.', dur: 3 }],
    m8: [{ a: 'emote', who: 'umbra', kind: 'worry', dur: 1.4 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.2 }, { a: 'wait', dur: 0.8 }, { a: 'emote', who: 'umbra', kind: 'look', dur: 1.6 }, { a: 'sub', text: 'Кто-то завязал её для нас.', dur: 3 }],
    m9: [{ a: 'hug', dur: 1.8 }, { a: 'sub', text: 'Мы сами так решили?', dur: 3 }],
  },
  beats: [
    { id: 'intro3', on: { type: 'begin' }, steps: [
      { a: 'wait', dur: 0.9 }, { a: 'card', title: 'ГЛАВА III', sub: 'Замёрзшее небо', dur: 3.6 }, { a: 'sub', text: 'Лес остался внизу. Здесь — лёд и небо.', dur: 3.2 },
      { a: 'wait', dur: 2.6 }, { a: 'emote', who: 'umbra', kind: 'worry', dur: 1.6 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.4 }, { a: 'wait', dur: 1 },
      { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.4 }, { a: 'sub', text: 'Свет там, на вершине. Идём.', dur: 3 } ] },
    { id: 'ice3', on: { zone: [14, 166, 21, 171] }, steps: [{ a: 'bubble', who: 'sol', icon: '!', dur: 1.2 }, { a: 'wait', dur: 0.4 }, { a: 'emote', who: 'umbra', kind: 'worry', dur: 1.2 }, { a: 'sub', text: 'Лёд не держит шаг. Зато нить держит нас.', dur: 3.2 }] },
    { id: 'wind3', on: { zone: [56, 150, 59, 158] }, steps: [{ a: 'bubble', who: 'sol', icon: 'up', dur: 1.4 }, { a: 'emote', who: 'both', kind: 'joy', dur: 1 }, { a: 'sub', text: 'Ветер идёт вверх. Небо само нас поднимает.', dur: 3.4 }] },
    { id: 'tail3', on: { zone: [39, 126, 43, 134] }, steps: [{ a: 'bubble', who: 'umbra', icon: '!', dur: 1.2 }, { a: 'sub', text: 'Тёплый поток держит. Прыгай — он донесёт.', dur: 3 }] },
    { id: 'respawn3', on: { type: 'respawn' }, steps: [{ a: 'wait', dur: 0.4 }, { a: 'emote', who: 'both', kind: 'worry', dur: 1 }, { a: 'sub', text: 'Лёд не злится. Он просто скользит.', dur: 2.8 }] },
    { id: 'thaw3', on: { type: 'lever', ch: 'thaw' }, steps: [{ a: 'bubble', who: 'sol', icon: '!', dur: 1 }, { a: 'sub', text: 'Скорее — пока дверь не замёрзла!', dur: 2.6 }] },
    { id: 'huddle3', on: { zone: [28, 85, 31, 86] }, steps: [
      { a: 'wait', dur: 0.6 }, { a: 'lock', dur: 11 }, { a: 'zoom', z: 1.25 }, { a: 'emote', who: 'both', kind: 'sit', dur: 7.5 },
      { a: 'sub', text: 'Холодно. Иди ближе.', dur: 2.6 }, { a: 'wait', dur: 2.8 }, { a: 'boost', v: 0.7, dur: 5 }, { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.8 },
      { a: 'sub', text: 'Свет Соль греет. Умбра перестаёт дрожать.', dur: 3.4 }, { a: 'wait', dur: 3.6 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.8 },
      { a: 'sub', text: 'Метель стихает. Они молчат — и им не страшно.', dur: 3.6 }, { a: 'wait', dur: 1.6 }, { a: 'zoom', z: 1 } ] },
    { id: 'rune3', on: { type: 'lever', ch: 'rune8' }, steps: [{ a: 'sub', text: 'Тень открыла путь для света.', dur: 2.8 }] },
    { id: 'altar3', on: { zone: [26, 30, 38, 35] }, steps: [
      { a: 'wait', dur: 0.5 }, { a: 'lock', dur: 19 }, { a: 'zoom', z: 1.3 }, { a: 'boost', v: 1.3, dur: 9 }, { a: 'emote', who: 'both', kind: 'look', dur: 2.6 },
      { a: 'sub', text: 'Лёд помнит. Смотри.', dur: 2.6 }, { a: 'wait', dur: 3.2 },
      { a: 'sub', text: 'Сердце мира было одним.', dur: 3 }, { a: 'wait', dur: 3.4 },
      { a: 'sub', text: 'Соль взяла свет. Умбра — память и тьму.', dur: 3.6 }, { a: 'wait', dur: 3.8 },
      { a: 'emote', who: 'umbra', kind: 'worry', dur: 2 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.6 }, { a: 'wait', dur: 1.8 },
      { a: 'sub', text: 'Я не тьма? Я — то, что помнит?', dur: 3.2 }, { a: 'wait', dur: 3.4 },
      { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.8 }, { a: 'emote', who: 'umbra', kind: 'look', dur: 2 },
      { a: 'sub', text: 'Нас разделили, чтобы спасти. Мы — одно.', dur: 3.6 }, { a: 'wait', dur: 1.8 }, { a: 'hug', dur: 2.8 }, { a: 'wait', dur: 1.2 }, { a: 'zoom', z: 1 }, { a: 'lock', dur: 0.1 } ] },
    { id: 'win3', on: { type: 'win' }, steps: [
      { a: 'sub', text: 'Мы были одним. Мы будем вместе.', dur: 4 }, { a: 'hug', dur: 2.6 }, { a: 'card', title: 'КОНЕЦ ГЛАВЫ III · ДАЛЕЕ', sub: 'Город над облаками', dur: 4.2, tail: 'Глава IV' } ] },
  ],
});

// memory vignettes (192×108 canvas; the base scene already paints a night sky with stars)
MEMORY_SCENES.skySplit = (c, t, h) => {
  const { P, circ, glow } = h;
  for (let i = 0; i < 3; i++) { c.fillStyle = ['#161032', '#1c1640', '#0e0a24'][i]; c.beginPath(); c.moveTo(0, 108); for (let x = 0; x <= 192; x += 6) c.lineTo(x, 84 + i * 6 - Math.abs(Math.sin(x * 0.045 + i * 2)) * (22 - i * 4)); c.lineTo(192, 108); c.fill(); }
  const k = clamp((t - 2) / 5, 0, 1), sep = smooth(k) * 62, cy = 40 - Math.sin(k * Math.PI) * 10, xl = 96 - sep, xr = 96 + sep;
  glow(96, 40, 70 + sep, '#ffd98a', 0.45 * (1 - k) + 0.1); glow(xl, cy, 36, '#ffd98a', 0.7); glow(xr, cy, 36, '#8a6aff', 0.7);
  if (k < 0.02) { const r = 12 + Math.sin(t * 3) * 1; circ(96, 40, r + 2, '#ffb347'); circ(96, 40, r, '#ffe9a0'); circ(96, 40, r - 5, '#fffbe8'); }
  else { circ(xl, cy, 9, '#ffb347'); circ(xl, cy, 7, '#ffe9a0'); circ(xl - 1, cy - 1, 3, '#fffbe8'); circ(xr, cy, 9, '#5a34b8'); circ(xr, cy, 7, '#9a63ff'); circ(xr + 1, cy - 1, 3, '#d8c8ff');
    const a = clamp((t - 2.5) / 2, 0, 1); for (let i = 0; i <= 48; i++) { const s = i / 48, x = xl + (xr - xl) * s, y = cy + Math.sin(s * Math.PI) * (6 + (1 - k) * 4) + 1; c.globalAlpha = a * (0.45 + 0.55 * Math.sin(s * Math.PI)); P(x, y, 1, 1, i % 2 ? '#ffd98a' : '#c8b8ff'); c.globalAlpha = 1; } }
  for (let i = 0; i < 16; i++) { const px = 96 + Math.sin(t * 0.8 + i * 1.7) * (20 + sep * 0.8), py = 40 + Math.cos(t * 0.6 + i) * 18; P(px, py, 1, 1, i % 2 ? '#ffe9a0' : '#b99cff'); }
};
MEMORY_SCENES.skyKeeper = (c, t, h) => {
  const { P, circ, glow, cre, ground } = h; ground();
  const dim = clamp(t / 7, 0, 1); c.globalAlpha = dim * 0.55; P(0, 0, 192, 92, '#05010a'); c.globalAlpha = 1;
  const kx = 96, tie = 0.5 + 0.5 * Math.sin(t * 2.2);
  for (let y = 36; y < 92; y++) { const w = 7 + Math.round((y - 36) * 0.18); P(kx - (w >> 1), y, w, 1, y % 9 === 0 ? '#2a1c4c' : '#0d0820'); P(kx - (w >> 1), y, 1, 1, '#4a3a7a'); }
  circ(kx, 31, 6, '#0d0820'); circ(kx, 31, 4, '#18102e'); P(kx - 2, 30, 1, 1, '#ffd98a'); P(kx + 1, 30, 1, 1, '#ffd98a');
  P(kx - 12, 56, 12, 2, '#0d0820'); P(kx, 56, 12, 2, '#0d0820');   // arms
  glow(kx - 12, 56, 22, '#ffd98a', 0.45 + 0.25 * tie); glow(kx + 12, 56, 22, '#b9a0ff', 0.45 + 0.25 * tie);
  const th = (x0, y0, x1, y1, col) => { for (let i = 0; i <= 40; i++) { const s = i / 40; P(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s + Math.sin(s * Math.PI) * 9, 1, 1, col); } };
  th(kx - 12, 57, 26, 86, '#ffd98a'); th(kx + 12, 57, 166, 86, '#c8b8ff');
  cre('sol', 26, 92, 1, -1); cre('umbra', 166, 92, -1, -1);
  for (let i = 0; i < 14; i++) P(kx + Math.sin(t * 0.7 + i * 2) * 36, 20 + ((t * 8 + i * 13) % 60), 1, 1, '#e8f0ff');
};
MEMORY_SCENES.skyVoices = (c, t, h) => {
  const { P, circ, glow, ground } = h; ground();
  P(0, 92, 192, 2, '#2a3a6a'); for (let i = 0; i < 30; i++) P((i * 47) % 192, 92 + (i * 13) % 3, 2, 1, '#6a88c8');
  const a = t % 6 < 3, p = (t % 3) / 3, xl = 56, xr = 136, y = 54 + Math.sin(t * 1.6) * 2;
  glow(xl, y, 46, '#ffd98a', a ? 0.75 : 0.35); glow(xr, y, 46, '#8a6aff', a ? 0.35 : 0.75);
  circ(xl, y, 10, '#ffb347'); circ(xl, y, 8, '#ffe9a0'); circ(xr, y, 10, '#5a34b8'); circ(xr, y, 8, '#9a63ff');
  const sx = a ? xl : xr, col = a ? '#ffe9a0' : '#b99cff'; for (let r = 0; r < 3; r++) { const rr = 12 + (p * 30 + r * 10) % 30; c.globalAlpha = clamp(1 - rr / 42, 0, 1) * 0.7; for (let i = 0; i < 36; i++) { const an = i / 36 * 6.283; P(sx + Math.cos(an) * rr, y + Math.sin(an) * rr, 1, 1, col); } c.globalAlpha = 1; }
  for (let i = 0; i <= 60; i++) { const s = i / 60; P(xl + 12 + (xr - xl - 24) * s, y + Math.sin(s * Math.PI) * 6, 1, 1, i % 2 ? '#ffd98a' : '#c8b8ff'); }
};
