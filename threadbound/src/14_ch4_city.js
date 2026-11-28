// THREADBOUND — Chapter IV: «Город над облаками» (The City Above the Clouds)
// Mechanics: auto movers → saws & presses → synchronized plates → thread resonators → all combined in the Hall of the Split.
// Everything for chapter 4 lives in this file (level, theme, story). Global names are prefixed with c4 / ch4.

function buildLevel4() {
  const W = 64, H = 176;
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
  const zig = (xL, xR, w, yTop, yBot, startRight) => { // zig-zag plank stairs, 2 rows apart, going UP from yBot to yTop
    let i = 0; for (let y = yBot; y >= yTop; y -= 2, i++) plat(((i % 2 === 0) === !startRight) ? xL : xR, y, w);
  };

  // ═════════ C1 · THE BROKEN BRIDGE (floor 170) — first auto mover ═════════
  air(2, 160, 61, 169); brick(2, 170, 61, 170);
  air(14, 170, 15, 171); spikes(14, 172, 15);                     // a small gap: warm-up jump
  air(24, 170, 33, 173); spikes(24, 174, 33);                     // the chasm the bridge once crossed
  E({ t: 'sign', x: 9, y: 169, text: 'Город над облаками. Мост обрушился — но платформы ещё ходят сами' });
  E({ t: 'shard', x: 14.5, y: 166, id: 's1' });
  E({ t: 'cp', x: 19, y: 169, id: 1 });
  E({ t: 'sign', x: 22, y: 169, text: 'Дождись платформы, встаньте на неё оба — и не прыгайте раньше времени' });
  E({ t: 'lift', x: 24, y: 170, w: 4, x2: 30, y2: 170, auto: true, speed: 44, pause: 2.8 });   // MOVER 1 (horizontal)
  E({ t: 'shard', x: 28, y: 166, id: 's2' });
  E({ t: 'mural', x: 38, y: 169, text: 'Город над облаками жил светом Сердца мира. Он горел — пока не пришла Тишина.' });
  // ═════════ C2 · LIFT SHAFT (170 → 154) — vertical movers ═════════
  brick(48, 162, 57, 163);                                         // landing slab
  air(44, 150, 57, 161);
  brick(48, 154, 57, 155);                                         // upper landing (nook with a shard)
  rock(58, 150, 61, 158);
  E({ t: 'lift', x: 58, y: 170, w: 4, x2: 58, y2: 162, auto: true, oneway: true, speed: 40, pause: 2.8 });   // V1
  E({ t: 'lift', x: 44, y: 162, w: 4, x2: 44, y2: 154, auto: true, oneway: true, speed: 40, pause: 2.8 });   // V2
  E({ t: 'sign', x: 53, y: 169, text: 'Лифты ходят вверх и вниз. Заходи, когда платформа рядом' });
  E({ t: 'cp', x: 52, y: 161, id: 2 });
  E({ t: 'shard', x: 52, y: 152, id: 's3' });
  // ═════════ C3 · THE SAW GALLERY (floor 154) — first saws ═════════
  air(3, 134, 13, 153); air(4, 149, 57, 153);
  E({ t: 'cp', x: 41, y: 153, id: 3 });
  E({ t: 'sign', x: 39, y: 153, text: 'Лезвия ходят вверх и вниз. Дождись, пока оно поднимется, и пройди под ним' });
  E({ t: 'saw', x: 34, y: 153, x2: 34, y2: 151, speed: 16, phase: 0 });
  E({ t: 'saw', x: 27, y: 153, x2: 27, y2: 151, speed: 16, phase: 1 });
  E({ t: 'saw', x: 20, y: 153, x2: 20, y2: 151, speed: 20, phase: 0.5 });
  E({ t: 'shard', x: 30.5, y: 150, id: 's4' });
  E({ t: 'mural', x: 16, y: 153, text: 'Хранители построили город вокруг Сердца. Каждый механизм — его пульс.' });
  E({ t: 'lift', x: 4, y: 154, w: 4, x2: 10, y2: 139, auto: true, speed: 56, pause: 2.6 });                // MOVER (diagonal)
  // ═════════ C4 · THE PRESS HALL (floor 139) — presses ═════════
  air(14, 134, 57, 138); air(48, 119, 57, 138);
  E({ t: 'cp', x: 16, y: 138, id: 4 });
  E({ t: 'sign', x: 18, y: 138, text: 'Поршень сперва вздрагивает и краснеет — потом бьёт. Иди, когда он поднят' });
  E({ t: 'press', x: 22, y: 134, w: 3, h: 1, drop: 4, period: 4.4, phase: 0 });
  E({ t: 'press', x: 31, y: 134, w: 3, h: 1, drop: 4, period: 4.4, phase: 0.33 });
  E({ t: 'press', x: 40, y: 134, w: 3, h: 1, drop: 4, period: 4.4, phase: 0.66 });
  E({ t: 'shard', x: 32.5, y: 137, id: 's5' });
  zig(49, 53, 3, 125, 137, false);
  plat(53, 131, 5);                                                // reaches the secret alcove floor
  air(58, 128, 61, 130); illu(58, 128, 58, 130);                   // SECRET 1: illusion wall (crack + Sol's pulse)
  E({ t: 'relic', x: 60, y: 130, id: 'r1', text: 'Город пел. Каждый дом — одну ноту. Все вместе — одно сердце.' });
  // ═════════ C5 · THE TWIN KEYS (floor 124) — synchronized plates ═════════
  air(4, 119, 47, 123);
  E({ t: 'cp', x: 47, y: 123, id: 5 });
  E({ t: 'sign', x: 45, y: 123, text: 'Две плиты — одна дверь. Умбра ждёт на плите (◉), Соль встаёт на другую и идёт в проём' });
  E({ t: 'plate', x: 46, y: 123, ch: 'keys', all: true });
  E({ t: 'plate', x: 42, y: 123, ch: 'keys', all: true });
  E({ t: 'door', x: 41, y: 119, w: 1, h: 5, ch: 'keys' });
  E({ t: 'lever', x: 40, y: 123, ch: 'keys', mode: 'latch' });
  E({ t: 'sign', x: 38, y: 123, text: 'Рычаг откроет дверь насовсем — для обоих' });
  E({ t: 'mural', x: 28, y: 123, text: 'Они не бежали. Хранители стояли у Сердца до самого конца.' });
  E({ t: 'shard', x: 24, y: 121, id: 's6' });
  E({ t: 'lift', x: 5, y: 124, w: 4, x2: 5, y2: 109, auto: true, oneway: true, speed: 44, pause: 2.8 });    // elevator up
  // ═════════ C6 · THE FOUNDRY RUN (floor 109) — timed lever ═════════
  air(4, 104, 8, 123); air(9, 104, 57, 108);
  air(28, 109, 29, 110); spikes(28, 111, 29);
  rock(37, 107, 38, 108);
  E({ t: 'cp', x: 11, y: 108, id: 6 });
  E({ t: 'sign', x: 12, y: 108, text: 'Рычаг держит дверь открытой несколько секунд. Беги к ней — вдвоём' });
  E({ t: 'lever', x: 14, y: 108, ch: 'foundry', mode: 'timed', time: 11 });
  E({ t: 'door', x: 47, y: 104, w: 1, h: 5, ch: 'foundry' });
  plat(26, 106, 4);
  E({ t: 'shard', x: 28, y: 105, id: 's7' });
  E({ t: 'mural', x: 20, y: 108, text: 'Горн не гас тысячу лет. Теперь его огонь — память о тепле.' });
  air(49, 89, 57, 108);
  zig(50, 54, 3, 95, 107, false);
  // ═════════ C7 · THE RESONATOR SHAFT (floor 94) — thread sensor ═════════
  air(22, 89, 48, 93); air(14, 76, 21, 93); air(4, 89, 13, 93);
  E({ t: 'cp', x: 44, y: 93, id: 7 });
  E({ t: 'sign', x: 26, y: 93, text: 'Резонатор. Встаньте по РАЗНЫЕ стороны колонны — нить зазвучит, и платформа поднимется' });
  E({ t: 'sensor', x: 17, y: 77, w: 2, h: 17, ch: 'res1' });
  E({ t: 'sensor', x: 24, y: 74, w: 1, h: 5, ch: 'res1' });          // exit pylon: keeps the lift waiting until both have stepped off
  E({ t: 'lift', x: 14, y: 94, w: 8, x2: 14, y2: 79, ch: 'res1', speed: 40, pause: 4 });
  E({ t: 'gate', x: 12, y: 89, w: 1, h: 5 });                      // SECRET 2: shadow gate (Umbra's shade)
  E({ t: 'relic', x: 7, y: 93, id: 'r2', text: 'Хранители пели над Сердцем и плакали. Они знали, что делают.' });
  E({ t: 'shard', x: 40, y: 91, id: 's8' });
  // ═════════ C8 · THE GEAR GAUNTLET (floor 79) — mover + saws ═════════
  air(14, 74, 57, 78);
  air(30, 79, 45, 82); spikes(30, 83, 45);
  E({ t: 'cp', x: 27, y: 78, id: 8 });
  E({ t: 'lift', x: 30, y: 79, w: 4, x2: 42, y2: 79, auto: true, speed: 46, pause: 2.8 });
  E({ t: 'shard', x: 38, y: 75, id: 's9' });
  E({ t: 'cp', x: 47, y: 78, id: 9 });
  E({ t: 'saw', x: 50, y: 78, x2: 50, y2: 76, speed: 30, phase: 0 });
  E({ t: 'saw', x: 54, y: 78, x2: 54, y2: 76, speed: 30, phase: 1 });
  E({ t: 'shard', x: 52, y: 77, id: 's10' });
  E({ t: 'sign', x: 48, y: 78, text: 'Лезвия быстрее. Между ними есть тихое место — встань там и дождись' });
  E({ t: 'lift', x: 58, y: 79, w: 4, x2: 58, y2: 64, auto: true, oneway: true, speed: 46, pause: 2.8 });
  // ═════════ C9 · THE CISTERN OF LAMPS (floor 64) — dark hall, light & lanterns ═════════
  air(15, 49, 57, 63); air(9, 59, 14, 63); air(5, 41, 8, 63);
  E({ t: 'cp', x: 56, y: 63, id: 10 });
  E({ t: 'mural', x: 54, y: 63, text: 'Когда пришла Тишина, Хранители не стали ждать конца.' });
  E({ t: 'lantern', x: 50, y: 63, ch: 'lamps9', id: 'a' });
  E({ t: 'sign', x: 52, y: 63, text: 'Темно. ✦ — импульс света Соль: зажигает фонари и проявляет скрытые ступени' });
  E({ t: 'ghost', x: 46, y: 62, w: 3 }); E({ t: 'ghost', x: 42, y: 60, w: 3 }); E({ t: 'ghost', x: 38, y: 58, w: 3 });
  brick(30, 56, 36, 57);
  E({ t: 'lantern', x: 32, y: 55, ch: 'lamps9', id: 'b' });
  E({ t: 'mural', x: 34, y: 55, text: 'Они решили сами: Сердце должно быть разделено, чтобы его не отняли.' });
  E({ t: 'ghost', x: 26, y: 54, w: 3 }); E({ t: 'ghost', x: 22, y: 52, w: 3 });
  brick(15, 50, 20, 51);
  E({ t: 'lantern', x: 17, y: 49, ch: 'lamps9', id: 'c' });
  E({ t: 'shard', x: 33, y: 53, id: 's11' });
  E({ t: 'cp', x: 28, y: 63, id: 11 });
  E({ t: 'door', x: 14, y: 59, w: 1, h: 5, ch: 'lamps9' });
  E({ t: 'mural', x: 12, y: 63, text: 'Две половины. Свет — одной, память — другой. Нить — между. Найдите друг друга.' });
  E({ t: 'cp', x: 10, y: 63, id: 12 });
  E({ t: 'lift', x: 5, y: 64, w: 4, x2: 5, y2: 40, auto: true, oneway: true, speed: 54, pause: 2.8 });    // the great elevator
  // ═════════ C10 · THE HALL OF THE SPLIT (floor 40, dais 26) — everything together ═════════
  air(5, 12, 58, 39);
  brick(9, 40, 18, 40); brick(46, 40, 58, 40);
  air(19, 40, 45, 45); spikes(19, 46, 45);
  E({ t: 'cp', x: 12, y: 39, id: 13 });
  E({ t: 'lift', x: 15, y: 40, w: 4, x2: 15, y2: 27, auto: true, oneway: true, speed: 44, pause: 3.2 });     // left tower (SECRET 3)
  brick(11, 24, 14, 25);
  E({ t: 'relic', x: 12, y: 23, id: 'r3', text: 'Нить не рвалась. Её растянули — чтобы вы смогли дойти друг до друга.' });
  E({ t: 'sign', x: 15, y: 39, text: 'Резонаторы ведут через пропасть. Идите вдвоём, держа нить между ними' });
  E({ t: 'lift', x: 19, y: 40, w: 7, x2: 39, y2: 40, ch: 'res3', speed: 40, pause: 4 });                  // the thread bridge
  [22, 26, 30, 34, 38, 42, 48].forEach((x) => E({ t: 'sensor', x, y: 36, w: 1, h: 4, ch: 'res3' }));
  E({ t: 'shard', x: 32, y: 36, id: 's12' });
  E({ t: 'cp', x: 48, y: 39, id: 14 });
  E({ t: 'lift', x: 55, y: 40, w: 4, x2: 55, y2: 26, auto: true, oneway: true, speed: 44, pause: 2.8 });  // right tower up to the dais
  brick(29, 26, 54, 28);                                           // the dais
  brick(38, 20, 42, 20); brick(48, 20, 52, 20);                    // beams the pistons hang from
  E({ t: 'cp', x: 54, y: 25, id: 15 });
  E({ t: 'sign', x: 53, y: 25, text: 'Последний путь к Сердцу. Поршни и лезвие — те же правила' });
  E({ t: 'press', x: 49, y: 21, w: 3, h: 1, drop: 4, period: 4.4, phase: 0 });
  E({ t: 'saw', x: 45, y: 25, x2: 45, y2: 23, speed: 30, phase: 0 });
  E({ t: 'press', x: 39, y: 21, w: 3, h: 1, drop: 4, period: 4.4, phase: 0.5 });
  E({ t: 'shard', x: 47, y: 23, id: 's13' });
  brick(34, 25, 35, 25); brick(33, 23, 33, 25);                    // east step + pedestal (Umbra: floor→step→pedestal)
  brick(29, 25, 30, 25); brick(31, 23, 31, 25);                    // west step + pedestal
  E({ t: 'plate', x: 31, y: 22, ch: 'heart', all: true });         // a hand on each half of the Heart
  E({ t: 'plate', x: 33, y: 22, ch: 'heart', all: true });
  E({ t: 'exit', x: 32, y: 21 });

  // lift rest positions are recesses (1 tile deep) so heroes stand ON the platform, not on the floor tile beside it
  [[58, 170, 61], [4, 154, 7], [5, 124, 8], [14, 94, 21], [58, 79, 61], [5, 64, 8], [15, 40, 18], [55, 40, 58]].forEach(([x1, y, x2]) => air(x1, y, x2, y));
  brick(24, 171, 27, 171); brick(30, 80, 33, 80); brick(19, 41, 25, 41);   // 1-tile pockets under the movers' resting spots (the follower AI treats them as ground and steps aboard)
  air(58, 59, 61, 78);                                              // C8 exit lift shaft up to the cistern floor level

  const start = { sol: { x: 6 * TS, y: 169 * TS }, umbra: { x: 8.5 * TS, y: 169 * TS } };
  return { id: 4, W, H, tiles, ents, start, name: 'Город над облаками', biome: 'city', zoneSet: 'city', skin: 'city', startRow: 170, exitRow: 21,
    links: [
      [23, 170, 34, 170, 'mover C1'], [56, 170, 57, 162, 'lift V1'], [49, 162, 43, 154, 'lift V2'], [43, 154, 48, 154, 'V2 to nook'],
      [8, 154, 14, 139, 'diagonal lift'], [9, 124, 9, 109, 'elevator C5'], [22, 94, 22, 79, 'resonator lift'],
      [29, 79, 46, 79, 'mover C8'], [57, 79, 57, 64, 'lift C8'], [9, 64, 9, 40, 'great elevator'],
      [18, 40, 46, 40, 'thread bridge'], [54, 40, 54, 26, 'right tower'],
    ],
    help: {
      0: 'Подожди платформу над пропастью и встаньте на неё оба. Ходить по ней не нужно — она сама довезёт.',
      1: 'Лифты ходят вверх и вниз. Встань на платформу и просто жди.',
      2: 'Лифты ходят вверх и вниз. Заходи, когда платформа рядом.',
      3: 'Лезвие поднимается и опускается. Жди, пока оно уйдёт вверх, и быстро проходи — потом жди следующее.',
      4: 'Поршень краснеет перед ударом. Проходи сразу после того, как он поднялся.',
      5: 'Умбра встаёт на одну плиту и ждёт (◉). Соль — на вторую, и дальше в открытую дверь к рычагу.',
      6: 'Рычаг открывает дверь на 11 секунд. Беги вместе с напарником; не успели — дёрни рычаг ещё раз.',
      7: 'Умбра слева от колонны, Соль справа (или наоборот) — нить между ними должна проходить сквозь резонатор.',
      8: 'Платформа везёт через пропасть. Не прыгай — просто жди.',
      9: 'Проходи под лезвиями по одному и жди в тихом месте между ними.',
      10: 'Темно. Импульс света (✦) зажигает три фонаря и проявляет ступени.',
      11: 'Ступени исчезают через несколько секунд после импульса — повтори ✦ рядом с ними.',
      12: 'Дверь открыта. Лифт ждёт вас.',
      13: 'Зал Раскола. Через пропасть ведут резонаторы — идите вдвоём по платформе.',
      14: 'Правая башня поднимет вас к Сердцу.',
      15: 'Дойдите до двух пьедесталов: Соль на один, Умбра на другой.',
    },
  };
}
LEVELS[3] = buildLevel4;

// ═════════════════════════════════════════════ THEME ═════════════════════════════════════════════
// K1: the city's edge at dusk (navy, turquoise, sunset gold) · K2: brass workshops (warm gold, brass) · K3: the great halls (violet + gold)
Object.assign(ZONES, {
  K1: { void: '#080b22', dark: '#101640', rock: '#2a3874', rim: '#8aeaf4', rimD: '#4468b0', accent: '#ffc65a', amb: '#5a6aa6', haze: '#c8627e' },
  K2: { void: '#150d0a', dark: '#22160e', rock: '#5c4020', rim: '#ffd884', rimD: '#aa7632', accent: '#5ff2e2', amb: '#7c5e3e', haze: '#c88a3a' },
  K3: { void: '#110a2c', dark: '#1a1244', rock: '#3e3680', rim: '#ffe8a8', rimD: '#8f70c0', accent: '#b8a0ff', amb: '#6e5ea0', haze: '#9a68d0' },
});
ZONE_SETS.city = { keys: [[176, 'K1'], [142, 'K1'], [120, 'K2'], [84, 'K2'], [66, 'K3'], [0, 'K3']], style: { K1: 'city', K2: 'city', K3: 'city' } };
SKINS.city = {
  plank: ['#1a1208', '#ffe9a8', '#c8963a', '#7a5420', '#4a3414'],      // gilded boards
  door: ['#0c0a18', '#2a2c5c', '#5058a0', '#14163a'],                  // blue stone slab with turquoise runes
  lift: ['#0c0a14', '#ffe9a8', '#b8862e', '#5e3e16'],                  // brass platforms
  glyph: '#5ff2e2',
};
// carved ashlar blocks with seams, brass plates and tiny turquoise glyphs deep inside the stone
TILE_TEX.city = (col, X, Y, depth, e, top, z, nv, t) => {
  if (t === T_BRICK || t === T_ICE) return;
  let r = col[0], g = col[1], b = col[2];
  if (e >= 2.2) {
    const row = Y >> 3, off = (row & 1) ? 8 : 0, bx = (X + off) & 15, by = Y & 7;
    if (by === 0 || bx === 0) { const k = e >= 3.5 ? 0.76 : 0.88; r *= k; g *= k; b *= k; }
    else if (by === 1 && e >= 3.5) { r *= 1.07; g *= 1.07; b *= 1.08; }
    if (e >= 4) {
      const cell = hash2((X + off) >> 4, row, 41);
      if (cell < 0.07) { // brass plate
        const pl = (bx >= 2 && bx <= 13 && by >= 1 && by <= 6);
        if (pl) { const k = 0.3; r = r * (1 - k) + z.rimD[0] * k; g = g * (1 - k) + z.rimD[1] * k; b = b * (1 - k) + z.rimD[2] * k; }
        if ((bx === 3 || bx === 12) && (by === 2 || by === 5)) { r = Math.min(255, r + 45); g = Math.min(255, g + 40); b = Math.min(255, b + 20); }
      } else if (cell > 0.955 && bx >= 5 && bx <= 10 && by >= 2 && by <= 5 && ((bx + by) & 1)) { // glyph
        const k = 0.45; r = r * (1 - k) + z.accent[0] * k; g = g * (1 - k) + z.accent[1] * k; b = b * (1 - k) + z.accent[2] * k;
      }
    }
  }
  return [r, g, b];
};
(function () {
  const c4Disc = (c, cx, cy, rad, col) => { c.fillStyle = col; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  // the dormant Heart machine, drawn once into the tile layer behind the Hall (only over open air)
  function c4DrawHeart(h) {
    const ctx = h.ctx, cx = 520, cy = 392, rad = 150;
    const open = (x, y) => h.open((x >> 4), (y >> 4));
    const gold = [[0x4a, 0x30, 0x14], [0x8a, 0x5e, 0x24], [0xd8, 0xa0, 0x44], [0xff, 0xdc, 0x88]];
    const ind = [[0x14, 0x14, 0x44], [0x2a, 0x2a, 0x78], [0x52, 0x4a, 0xb8], [0x9a, 0x8a, 0xff]];
    const px = (x, y, col) => { if (open(x, y)) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); } };
    for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > rad || Math.abs(dx) < 3) continue;
      const left = dx < 0, pal = left ? gold : ind; const nx = dx / rad, ny = dy / rad;
      let lit = 0.5 - nx * 0.28 - ny * 0.34 + (rad - d) / rad * 0.25;       // light from the upper left
      if (!left) lit -= 0.12;
      const ring = Math.floor(d / 13) % 2, mer = Math.abs(Math.sin(Math.atan2(dy, dx) * 7));
      if (d > rad - 3) lit = 1.1; else if (ring === 0 && (Math.floor(d) % 13) < 1) lit -= 0.28; else if (mer < 0.05 && d > 28) lit -= 0.22;
      const k = Math.max(0, Math.min(3, Math.floor(lit * 3.4))); let c = pal[k];
      if (d < 14) c = left ? [0xff, 0xe8, 0xa0] : [0xb8, 0xa8, 0xff];       // dormant core glow
      px(x, y, `rgb(${c[0]},${c[1]},${c[2]})`);
    }
    // conduits (turquoise) winding down both halves to the floor, a dim seam of light between them
    for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
      const a0 = (-0.5 + i * 0.28) * sd; let x = cx + sd * (6 + i * 3), y = cy - rad + 18 + i * 8;
      for (let k = 0; k < 120; k++) { x += sd * Math.sin(a0 + k * 0.05) * 1.1; y += 1.4; if (Math.hypot(x - cx, y - cy) > rad - 6) break; px(Math.round(x), Math.round(y), k % 9 === 0 ? '#c8fff8' : '#2a8c92'); }
    }
    for (let y = cy - rad + 4; y < cy + rad - 4; y++) { const w = Math.sqrt(Math.max(0, rad * rad - (y - cy) ** 2)); if (y % 2) px(cx, y, '#8a7a58'); }
    // the big armature ring behind the sphere
    for (let a = 0; a < 6.283; a += 0.004) { const rr = rad + 22; const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr * 0.98); px(x, y, '#5a4a3a'); px(x, y - 1, '#a89870'); if ((a * 60 | 0) % 7 === 0) { px(x, y + 1, '#2a1c14'); px(x + 1, y, '#7a6a4a'); } }
    h.lv.decor.push({ x: cx - 70, y: cy, col: '#ffcf6a', glow: 1 }, { x: cx + 70, y: cy, col: '#7a6aff', glow: 1 }, { x: cx, y: cy - 24, col: '#e8d8ff', glow: 1 });
  }
  PROP_STYLES.city = (h, tx, ty, t, r) => {
    const ctx = h.ctx, R = h.R, mix = h.mix, zc = h.zc, T = h.T, lv = h.lv;
    const st = lv._c4 || (lv._c4 = { lamp: -99, heart: false });
    if (tx === 32 && ty === 28 && !st.heart) { st.heart = true; c4DrawHeart(h); }
    const sol = t === T_ROCK || t === T_BRICK;
    const x0 = tx * 16, y0 = ty * 16, zk = zoneKeyAt(ty);
    const accent = zc.accent, rim = zc.rim;
    const banner = zk === 'K1' ? ['#0e2a52', '#4aa8d8'] : zk === 'K2' ? ['#6a1a24', '#ffcf66'] : ['#2a1a6a', '#d8b8ff'];
    // ── floors: broken columns, braziers, urns, rubble
    if (sol && T(tx, ty - 1) === T_AIR && h.free(tx, ty - 1) && T(tx - 1, ty - 1) !== T_SPIKE && T(tx + 1, ty - 1) !== T_SPIKE) {
      if (r < 0.026) { // fluted column fragment
        const hh = 12 + Math.floor(r * 640) % 20, cxp = x0 + 4 + (tx * 3) % 5;
        R(ctx, cxp - 1, y0 - 3, 9, 3, mix(zc.rock, '#000000', 0.35)); R(ctx, cxp - 1, y0 - 3, 9, 1, mix(zc.rimD, rim, 0.3));
        for (let k = 0; k < hh; k++) { R(ctx, cxp, y0 - 3 - k, 7, 1, mix(zc.rock, '#000000', 0.3 + 0.1 * ((k >> 2) & 1))); R(ctx, cxp, y0 - 3 - k, 1, 1, mix(zc.rimD, rim, 0.4)); R(ctx, cxp + 2, y0 - 3 - k, 1, 1, mix(zc.rock, rim, 0.18)); R(ctx, cxp + 6, y0 - 3 - k, 1, 1, mix(zc.dark, '#000000', 0.3)); }
        R(ctx, cxp, y0 - 3 - hh, 3, 1, mix(zc.rimD, rim, 0.5)); R(ctx, cxp + 4, y0 - 3 - hh + 1, 3, 1, mix(zc.rimD, rim, 0.3));
      } else if (r < 0.04 && ty - st.lamp > 6 && zk !== 'K1') { // standing brazier
        R(ctx, x0 + 6, y0 - 9, 4, 9, '#20140c'); R(ctx, x0 + 7, y0 - 9, 1, 9, '#a07a3a'); R(ctx, x0 + 4, y0 - 12, 8, 3, '#2a1a0e'); R(ctx, x0 + 5, y0 - 12, 6, 1, '#d8a84a'); R(ctx, x0 + 5, y0 - 4, 6, 1, '#6a4a22');
        lv.decor.push({ x: x0 + 8, y: y0 - 14, col: zk === 'K2' ? '#ffb85a' : '#ffd58a', torch: 1 }); st.lamp = ty;
      } else if (r < 0.058) { // urn
        const cxp = x0 + 5 + (tx % 4); R(ctx, cxp, y0 - 8, 6, 8, mix(zc.dark, '#000', 0.2)); R(ctx, cxp + 1, y0 - 7, 4, 6, mix(zc.rock, zc.rimD, 0.4)); R(ctx, cxp + 1, y0 - 7, 1, 6, mix(zc.rimD, rim, 0.4)); R(ctx, cxp + 1, y0 - 10, 4, 2, mix(zc.rock, zc.rimD, 0.5)); R(ctx, cxp + 2, y0 - 5, 2, 1, accent);
      } else if (r < 0.1) { // rubble
        for (let k = 0; k < 5; k++) { const rx = x0 + 2 + k * 3 + ((k * 5) % 3), rw = 2 + (k % 3), rh = 1 + (k % 2); R(ctx, rx, y0 - rh, rw, rh, mix(zc.rock, '#000', 0.2)); R(ctx, rx, y0 - rh, rw, 1, zc.rimD); }
      }
    }
    // ── ceilings: banners, hanging lamps, brass pipes
    if (sol && T(tx, ty + 1) === T_AIR && ty + 1 < 174 && h.free(tx, ty + 1)) {
      const cy = y0 + 16;
      if (r < 0.03) { // hanging banner with gold trim and a swallow-tail
        const bw = 8, len = 16 + Math.floor(r * 700) % 16, bx = x0 + 4 + (tx % 3);
        R(ctx, bx - 1, cy, bw + 2, 2, '#2a1a0e'); R(ctx, bx - 1, cy, bw + 2, 1, '#d8a84a');
        for (let k = 0; k < len; k++) { const sw = k > len - 4 ? Math.max(0, (k - (len - 4))) : 0; R(ctx, bx, cy + 2 + k, bw, 1, k % 6 === 5 ? mix(banner[0], '#000', 0.3) : banner[0]); R(ctx, bx, cy + 2 + k, 1, 1, banner[1]); R(ctx, bx + bw - 1, cy + 2 + k, 1, 1, mix(banner[0], '#000', 0.4)); if (sw && sw < 4) { R(ctx, bx + 3, cy + 2 + k, 2, 1, '#000a'); } }
        R(ctx, bx + 2, cy + 2 + (len >> 1) - 2, 4, 4, banner[1]); R(ctx, bx + 3, cy + 2 + (len >> 1) - 1, 2, 2, mix(banner[0], '#000', 0.5)); R(ctx, bx, cy + 2 + len, bw, 1, banner[1]);
      } else if (r < 0.05 && zk !== 'K1') { // hanging lamp
        const len = 6 + (tx * 3) % 6, lx = x0 + 8; for (let k = 0; k < len; k++) R(ctx, lx, cy + k, 1, 1, k % 2 ? '#8a7a5a' : '#4a3a2a');
        R(ctx, lx - 3, cy + len, 7, 2, '#2a1a0e'); R(ctx, lx - 2, cy + len + 2, 5, 4, mix('#3a2410', '#ffcf7a', 0.5)); R(ctx, lx - 1, cy + len + 3, 3, 2, '#fff0c0'); R(ctx, lx - 3, cy + len + 6, 7, 1, '#2a1a0e');
        lv.decor.push({ x: lx, y: cy + len + 4, col: zk === 'K2' ? '#ffc060' : '#e8d0ff', glow: 1 });
      } else if (r < 0.1 && T(tx - 1, ty + 1) === T_ROCK) { // brass pipe run along the ceiling
        R(ctx, x0, cy, 16, 4, '#1a1008'); R(ctx, x0, cy, 16, 1, '#e0b060'); R(ctx, x0, cy + 1, 16, 2, '#9a6a2a'); R(ctx, x0, cy + 3, 16, 1, '#4a2c12');
        if (tx % 4 === 0) { R(ctx, x0 + 6, cy - 1, 4, 6, '#2a1a0e'); R(ctx, x0 + 7, cy, 2, 4, accent); if (r < 0.06) lv.decor.push({ x: x0 + 8, y: cy + 5, col: accent, glow: 1 }); }
      }
    }
    // ── walls: glowing conduits and great cogs set in the stone
    if (t === T_ROCK && (T(tx + 1, ty) === T_AIR || T(tx - 1, ty) === T_AIR) && T(tx, ty - 1) === T_ROCK && T(tx, ty + 1) === T_ROCK && h.free(tx, ty)) {
      const side = T(tx + 1, ty) === T_AIR ? 1 : -1; const ex = side > 0 ? x0 + 13 : x0 + 1;
      if (r < 0.03) { for (let k = 0; k < 16; k++) { R(ctx, ex, y0 + k, 2, 1, k % 8 === 3 ? '#d8fffa' : mix('#12343a', accent, 0.5 + 0.2 * ((k >> 1) & 1))); } R(ctx, ex - side, y0, 1, 16, '#0a1014'); if (r < 0.012) lv.decor.push({ x: ex + side * 3, y: y0 + 8, col: accent, glow: 1 }); }
      else if (r > 0.97 && zk === 'K2') { const gx = x0 + 8, gy = y0 + 8; for (let a = 0; a < 6.283; a += 0.12) { const rr = 9; px2(ctx, gx + Math.cos(a) * rr, gy + Math.sin(a) * rr, '#a47a34'); px2(ctx, gx + Math.cos(a) * (rr - 1), gy + Math.sin(a) * (rr - 1), '#2a1a0c'); } for (let k = 0; k < 8; k++) { const a = k * 0.785; px2(ctx, gx + Math.cos(a) * 11, gy + Math.sin(a) * 11, '#c89a44'); px2(ctx, gx + Math.cos(a) * 5, gy + Math.sin(a) * 5, '#6a4a22'); } R(ctx, gx - 1, gy - 1, 3, 3, '#e0b060'); }
    }
  };
  function px2(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }

  // ───────── parallax backgrounds ─────────
  const gear = (c, cx, cy, rad, teeth, col, hi, hole) => {
    c4Disc(c, cx, cy, Math.round(rad * 0.82), col);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.283; const tx = cx + Math.cos(a) * rad * 0.92, ty = cy + Math.sin(a) * rad * 0.92; c.fillStyle = col; c.fillRect(Math.round(tx - 3), Math.round(ty - 3), 6, 6); }
    c.fillStyle = hi; for (let a = 0; a < 6.283; a += 0.05) c.fillRect(Math.round(cx + Math.cos(a) * rad * 0.8 - 0.5), Math.round(cy + Math.sin(a) * rad * 0.8 - 0.5), 1, 1);
    c.globalCompositeOperation = 'destination-out'; c4Disc(c, cx, cy, Math.round(rad * 0.28), '#000'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c4Disc(c, cx + Math.cos(a) * rad * 0.52, cy + Math.sin(a) * rad * 0.52, Math.round(rad * 0.14), '#000'); } c.globalCompositeOperation = 'source-over';
    c.fillStyle = hi; c.fillRect(Math.round(cx - 2), Math.round(cy - rad * 0.28), 4, 1);
  };
  function c4Bg(o, kind) {
    const { far, arch, mid, fg, fgb, z, S, rnd, R, mix } = o;
    const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
    // far: periodic sky gradient, glow, clouds, floating islands with little towers
    let c = far.getContext('2d');
    const top = mix(z.void, z.dark, 0.35), bot = kind === 'dusk' ? mix(z.dark, z.haze, 0.42) : kind === 'works' ? mix(z.dark, z.haze, 0.3) : mix(z.dark, z.haze, 0.34);
    for (let y = 0; y < S; y += 2) { const k = 0.5 - 0.5 * Math.cos(y / S * 6.283); R(c, 0, y, S, 2, mix(top, bot, k)); }
    for (let i = 0; i < 7; i++) { const x = rnd() * S, y = rnd() * S, r = 70 + rnd() * 110; wrap((dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, z.haze + (kind === 'dusk' ? '88' : '55')); g.addColorStop(1, z.haze + '00'); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
    if (kind === 'dusk') for (let i = 0; i < 6; i++) { const x = rnd() * S, y = rnd() * S, wd = 90 + rnd() * 140; wrap((dx, dy) => { c.globalAlpha = 0.2; for (let k = 0; k < 6; k++) { const ww = wd * (0.5 + 0.5 * Math.sin(k / 5 * 3.14)); R(c, x + dx - ww / 2, y + dy + k * 3, ww, 3, mix(z.haze, '#ffd0a0', 0.4)); } c.globalAlpha = 1; }); }
    const col = mix(z.void, z.rock, kind === 'hall' ? 0.5 : 0.4), lit = mix(col, z.rim, 0.35);
    const nIs = kind === 'hall' ? 4 : 7;
    for (let i = 0; i < nIs; i++) {
      const x = rnd() * S, y = rnd() * S, w = 44 + rnd() * 70, h = 20 + rnd() * 26;
      wrap((dx, dy) => {
        for (let k = 0; k < h; k++) { const ww = Math.max(2, Math.round(w * (1 - k / h) * (1 - k / h * 0.4))); R(c, x + dx - ww / 2, y + dy + k, ww, 1, mix(col, z.void, k / h * 0.6)); }
        R(c, x + dx - w / 2, y + dy - 2, w, 3, lit);
        let tx = x + dx - w / 2 + 4; while (tx < x + dx + w / 2 - 8) { const tw = 6 + Math.abs((tx * 7) | 0) % 7, th = 14 + Math.abs((tx * 13) | 0) % 40; R(c, tx, y + dy - 2 - th, tw, th, col); R(c, tx, y + dy - 2 - th, 1, th, lit); if (th > 26) { for (let k = 0; k < 4; k++) R(c, tx + (k & 1) * 3 + 1, y + dy - 6 - k * 6 + (Math.abs(tx | 0) % 3), 1, 2, z.accent); R(c, tx + (tw >> 1), y + dy - 2 - th - 4, 1, 4, lit); } tx += tw + 3 + Math.abs((tx * 3) | 0) % 6; }
      });
    }
    // arch: aqueduct arcades, columns and chains (between far and mid)
    c = arch.getContext('2d'); const acol = mix(z.void, z.rock, 0.55), alit = mix(acol, z.rim, 0.34);
    for (let j = 0; j < (kind === 'hall' ? 2 : 3); j++) {
      const by = (60 + j * 170 + rnd() * 40) | 0, rr = kind === 'hall' ? 34 : 24, n = Math.ceil(S / (rr * 2 + 8)) + 1, x0 = rnd() * 60;
      for (let i = 0; i < n; i++) { const cx = x0 + i * (rr * 2 + 8);
        wrap((dx, dy) => { if (dy) return; for (let a = 0; a <= 180; a += 2) { const rad = a * Math.PI / 180; for (let k = 0; k < 6; k++) R(c, cx + dx - Math.cos(rad) * (rr - k), by - Math.sin(rad) * (rr - k), 2, 2, k === 0 ? alit : acol); }
          R(c, cx + dx - rr - 6, by, 6, 90, acol); R(c, cx + dx - rr - 6, by, 1, 90, alit); R(c, cx + dx - rr - 8, by - 3, 10, 3, alit); R(c, cx + dx - rr - 8, by + 87, 10, 3, acol); });
      }
      wrap((dx, dy) => { if (dy) return; R(c, dx, by - rr - 8, S, 6, acol); R(c, dx, by - rr - 8, S, 1, alit); });
    }
    for (let i = 0; i < 14; i++) { const x = rnd() * S, y = rnd() * S; R(c, x, y, 2 + (rnd() * 4 | 0), 1, alit); }
    for (let i = 0; i < 12; i++) { const x = rnd() * S, y = rnd() * S; R(c, x, y, 2, 2, z.accent); R(c, x - 1, y - 1, 4, 4, mix(acol, z.accent, 0.2)); }
    // mid: huge dim cogs, pipes and conduits (kept dark and low-contrast so platforms read)
    c = mid.getContext('2d'); const mcol = mix(z.dark, z.rock, kind === 'works' ? 0.5 : 0.4), mhi = mix(mcol, z.rim, 0.18);
    const nG = kind === 'works' ? 6 : 4;
    for (let i = 0; i < nG; i++) { const x = rnd() * S, y = rnd() * S, rad = 34 + rnd() * 52; wrap((dx, dy) => gear(c, x + dx, y + dy, rad, 12 + (rad / 6 | 0), mcol, mhi)); }
    for (let i = 0; i < 5; i++) { const x = Math.round(rnd() * S / 8) * 8, wd = 6; wrap((dx, dy) => { if (dy) return; R(c, x + dx, 0, wd, S, mcol); R(c, x + dx, 0, 1, S, mhi); R(c, x + dx + wd - 1, 0, 1, S, mix(mcol, z.dark, 0.5)); for (let k = 0; k < S; k += 64 + ((x * 3 + k) % 24)) R(c, x + dx - 1, k, wd + 2, 3, mhi); }); }
    for (let i = 0; i < 3; i++) { const y = Math.round(rnd() * S / 8) * 8, x = rnd() * S, len = 90 + rnd() * 140; wrap((dx, dy) => { R(c, x + dx, y + dy, len, 4, mcol); R(c, x + dx, y + dy, len, 1, mhi); R(c, x + dx + len * 0.5, y + dy - 1, 3, 6, z.accent); }); }
    for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S; R(c, x, y, 1, 1, z.accent); }
    // fg: dark hanging banners, chains and finials from the top of the screen
    c = fg.getContext('2d'); const fcol = '#05030a';
    for (let i = 0; i < 9; i++) { const x = rnd() * S, len = 24 + rnd() * 60, w = 10 + rnd() * 12; wrap((dx, dy) => { if (dy) return; for (let k = 0; k < len; k++) { const sw = k > len - 8 ? Math.round((k - (len - 8)) / 8 * w * 0.5) : 0; R(c, x + dx - w / 2 + sw, k, w - sw * 2, 1, fcol); } R(c, x + dx - 1, 0, 2, len + 14, fcol); }); }
    for (let x = 0; x < S; x += 4) { const hh = 2 + Math.round(hash2(x, 3, 9) * 5); R(c, x, 0, 4, hh, fcol); }
    c = fgb.getContext('2d');
    for (let i = 0; i < 7; i++) { const x = rnd() * S, h = 12 + rnd() * 30, w = 10 + rnd() * 16; wrap((dx, dy) => { if (dy) return; R(c, x + dx - w / 2, 80 - h, w, h, fcol); R(c, x + dx - w / 2 - 2, 80 - h, w + 4, 3, fcol); }); }
    for (let x = 0; x < S; x += 3) { const hh = 3 + Math.round(hash2(x, 7, 9) * 7); R(c, x, 80 - hh, 3, hh, fcol); }
  }
  BG_THEMES.K1 = (o) => c4Bg(o, 'dusk');
  BG_THEMES.K2 = (o) => c4Bg(o, 'works');
  BG_THEMES.K3 = (o) => c4Bg(o, 'hall');
})();

// ═════════════════════════════════════════════ STORY ═════════════════════════════════════════════
Object.assign(STORY_DATA.memories, {
  m10: { chapter: 4, title: 'Город огней', scene: 'city_gold', line: 'Когда-то город был так светел, что облака под ним светились изнутри.' },
  m11: { chapter: 4, title: 'Хранители', scene: 'city_keepers', line: 'Они стояли вокруг Сердца и знали, что будет. Никто не отступил.' },
  m12: { chapter: 4, title: 'Раскол', scene: 'city_split', line: 'Сердце раскололось надвое — и нить протянулась между половинами.' },
});
MEMORY_SCENES.city_gold = (c, t, h) => {
  const g = c.createLinearGradient(0, 0, 0, 108); g.addColorStop(0, '#1a1450'); g.addColorStop(0.55, '#7a3a78'); g.addColorStop(1, '#f2a85a'); c.fillStyle = g; c.fillRect(0, 0, 192, 108);
  h.glow(96, 52, 70, '#ffe0a0', 0.55);
  for (let i = 0; i < 26; i++) h.P((i * 47) % 192, (i * 23) % 40, 1, 1, i % 3 ? '#8a7ac0' : '#fff'); // early stars
  const tw = [[10, 46, 14], [30, 38, 12], [48, 52, 16], [70, 34, 10], [86, 44, 14], [112, 36, 12], [130, 50, 16], [152, 40, 12], [172, 48, 14]];
  tw.forEach(([x, y, w], i) => { h.P(x, y + 10, w, 60, '#2a1840'); h.P(x, y + 10, 1, 60, '#6a4a78'); h.P(x + (w >> 1) - 1, y + 4, 2, 6, '#2a1840'); h.P(x + (w >> 1) - 2, y + 8, 4, 2, '#2a1840'); for (let k = 0; k < 9; k++) for (let q = 0; q < (w >> 2); q++) if (Math.sin(t * 1.3 + i * 3 + k * 1.7 + q) > -0.55) h.P(x + 2 + q * 4, y + 14 + k * 6, 2, 2, '#ffd68a'); });
  for (let i = 0; i < tw.length - 1; i++) { const ax = tw[i][0] + tw[i][2], bx = tw[i + 1][0], y0 = 64 + (i % 3) * 3; for (let x = ax; x < bx; x++) { const s = (x - ax) / (bx - ax); h.P(x, y0 + Math.round(Math.sin(s * 3.14) * 3), 1, 1, '#ffcf7a'); } }
  for (let i = 0; i < 16; i++) { const x = (i * 29 + t * (5 + (i % 4) * 2)) % 192, y = 82 + (i % 4) * 3; h.P(x, y, 1, 2, '#1a0c20'); h.P(x, y - 1, 1, 1, '#ffe9a0'); }
  for (let i = 0; i < 7; i++) { const x = ((i * 53 + t * 3) % 230) - 20, y = 90 + (i % 3) * 5; c.globalAlpha = 0.6; h.P(x, y, 44, 5, '#f2b0a0'); h.P(x + 6, y - 2, 30, 3, '#ffd0b0'); c.globalAlpha = 1; }
  h.P(0, 100, 192, 8, '#e89a68');
};
MEMORY_SCENES.city_keepers = (c, t, h) => {
  const g = c.createLinearGradient(0, 0, 0, 108); g.addColorStop(0, '#07041a'); g.addColorStop(1, '#241046'); c.fillStyle = g; c.fillRect(0, 0, 192, 108);
  h.P(0, 92, 192, 16, '#120a28'); h.P(0, 92, 192, 1, '#5a4a88');
  const pulse = 0.8 + Math.sin(t * 2) * 0.2; h.glow(96, 56, 56 * pulse, '#ffd890', 0.7); h.glow(96, 56, 30, '#fff4d0', 0.8);
  h.circ(96, 56, 13, '#f4c460'); h.circ(96, 56, 10, '#fff0b8'); h.circ(96, 56, 5, '#ffffff');
  const cr = Math.min(1, t / 4); for (let k = 0; k < 26 * cr; k++) h.P(96 + Math.round(Math.sin(k * 1.3) * 2), 44 + k, 1, 1, '#2a1030'); // a hairline crack of light
  h.glow(96, 56, 12 + 8 * cr, '#ffffff', 0.4 * cr);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 3.14 + 0.2, x = Math.round(96 - Math.cos(a) * 78), by = 92 - Math.round(Math.sin(a) * 10), hh = 34; // hooded keepers on an arc
    h.P(x - 3, by - hh + 4, 7, hh - 4, '#0c0620'); h.P(x - 4, by - 6, 9, 6, '#0c0620'); h.P(x - 2, by - hh, 5, 5, '#0c0620'); h.P(x - 1, by - hh + 2, 3, 1, '#ffb860'); h.P(x - 3, by - hh + 4, 1, hh - 6, '#3a2860'); h.P(x + 3, by - 20, 1, 12, '#ffcf80'); }
  for (let i = 0; i < 30; i++) h.P((i * 41 + t * 6) % 192, 88 - ((i * 13 + t * 12) % 70), 1, 1, i % 2 ? '#ffe0a0' : '#c8a8ff');
};
MEMORY_SCENES.city_split = (c, t, h) => {
  const k = Math.min(1, Math.max(0, (t - 1) / 6)), e = k * k * (3 - 2 * k);
  const g = c.createLinearGradient(0, 0, 0, 108); g.addColorStop(0, '#08051c'); g.addColorStop(1, '#1c0e34'); c.fillStyle = g; c.fillRect(0, 0, 192, 108);
  const lit = 1 - k;
  for (let i = 0; i < 22; i++) { const x = 6 + i * 8.5, th = 20 + ((i * 37) % 28); h.P(x, 100 - th, 6, th, '#120a24'); for (let q = 0; q < 4; q++) { const on = ((i * 7 + q * 3) % 10) / 10 < lit; if (on) h.P(x + 1, 102 - th + q * 7, 2, 2, '#ffd68a'); } }
  h.P(0, 100, 192, 8, '#0a0618');
  const lx = 96 - e * 52, rx = 96 + e * 52, cy = 46;
  h.glow(lx, cy, 40, '#ffcf6a', 0.55); h.glow(rx, cy, 40, '#6a5aff', 0.55);
  for (let y = -16; y <= 16; y++) { const w = Math.floor(Math.sqrt(256 - y * y)); h.P(lx - w, cy + y, w, 1, y < -6 ? '#fff0b0' : '#f2b64a'); h.P(rx, cy + y, w, 1, y < -6 ? '#b8a8ff' : '#4a42b8'); }
  h.P(lx - 1, cy - 14, 1, 28, '#fff8d8'); h.P(rx, cy - 14, 1, 28, '#d8d0ff');
  const steps = 60; for (let i = 0; i <= steps; i++) { const s = i / steps; const x = lerp(lx + 6, rx - 6, s), y = cy + Math.sin(s * 3.14) * (3 + e * 6) * 1 + Math.sin(s * 22 - t * 6) * 0.8; const a = Math.min(1, (t - 2) / 2); if (a > 0) { c.globalAlpha = a; h.P(x, y, 2, 1, s < 0.5 ? '#ffd98a' : '#b39aff'); c.globalAlpha = 1; } }
  for (let i = 0; i < 24; i++) h.P(96 + Math.sin(i * 2 + t) * (e * 60 + 8), 20 + ((i * 17 + t * 14) % 60), 1, 1, i % 2 ? '#ffe9a0' : '#b9a0ff');
};
Object.assign(COND, {
  c4Keys(s, w) { const p = w.plates.filter((q) => q.ch === 'keys'); return p.length > 1 && p.every((q) => q.pressed); },
  c4Sensor(s, w) { return w.sensors.some((q) => q.on && q.ch === 'res1'); },
  c4Bridge(s, w) { return w.sensors.some((q) => q.on && q.ch === 'res3'); },
});
Object.assign(STORY_DATA.chapters[3], {
  planned: false,
  relics: { r1: 'm10', r2: 'm11', r3: 'm12' },
  after: {
    m10: [{ a: 'emote', who: 'both', kind: 'look', dur: 1.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'sub', text: 'Он был живым. Давно.', dur: 2.8 }],
    m11: [{ a: 'emote', who: 'umbra', kind: 'worry', dur: 1.6 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.4 }, { a: 'wait', dur: 0.6 }, { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'sub', text: 'Они знали, что делают.', dur: 2.8 }],
    m12: [{ a: 'emote', who: 'both', kind: 'hug', dur: 2 }, { a: 'sub', text: 'Нас не потеряли. Нас спрятали друг в друге.', dur: 3.4 }],
  },
  beats: [
    { id: 'intro4', on: { type: 'begin' }, steps: [
      { a: 'wait', dur: 0.9 }, { a: 'card', title: 'ГЛАВА IV', sub: 'Город над облаками', dur: 3.8 }, { a: 'sub', text: 'Над облаками — город. Он давно не горит.', dur: 3.2 },
      { a: 'wait', dur: 2.6 }, { a: 'bubble', who: 'sol', icon: '!', dur: 1.4 }, { a: 'wait', dur: 0.8 }, { a: 'bubble', who: 'umbra', icon: '?', dur: 1.4 }, { a: 'emote', who: 'umbra', kind: 'look', dur: 1.6 },
      { a: 'wait', dur: 1.2 }, { a: 'sub', text: 'Здесь что-то началось. Или закончилось.', dur: 3 }, { a: 'zoom', z: 1 } ] },
    { id: 'mover4', on: { zone: [18, 160, 23, 169] }, steps: [{ a: 'bubble', who: 'sol', icon: '!', dur: 1.2 }, { a: 'wait', dur: 0.4 }, { a: 'sub', text: 'Город не спит. Его платформы всё ещё ходят.', dur: 3.2 }] },
    { id: 'saw4', on: { zone: [36, 149, 42, 153] }, steps: [{ a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.5 }, { a: 'wait', dur: 0.6 }, { a: 'sub', text: 'Лезвия помнят ритм. Слушай его.', dur: 3 }] },
    { id: 'press4', on: { zone: [14, 134, 20, 138] }, steps: [{ a: 'bubble', who: 'sol', icon: '?', dur: 1.2 }, { a: 'sub', text: 'Поршни не злы. Они просто никогда не останавливались.', dur: 3.4 }] },
    { id: 'sync4', on: { cond: 'c4Keys' }, steps: [{ a: 'emote', who: 'both', kind: 'joy', dur: 0.9 }, { a: 'bubble', who: 'sol', icon: 'spark', dur: 1.4 }, { a: 'sub', text: 'Две плиты. Две ладони. Один замок.', dur: 3 }] },
    { id: 'door4', on: { type: 'lever', ch: 'keys' }, steps: [{ a: 'sub', text: 'Один держит. Другой идёт вперёд. Потом — наоборот.', dur: 3.2 }] },
    { id: 'foundry4', on: { type: 'lever', ch: 'foundry' }, steps: [{ a: 'bubble', who: 'sol', icon: '!', dur: 1 }] },
    { id: 'sensor4', on: { cond: 'c4Sensor' }, steps: [{ a: 'emote', who: 'both', kind: 'joy', dur: 1 }, { a: 'sub', text: 'Нить поёт, когда проходит сквозь резонатор.', dur: 3.2 }] },
    { id: 'lamps4', on: { cond: 'lamps9' }, steps: [{ a: 'boost', v: 1, dur: 3.4 }, { a: 'emote', who: 'both', kind: 'joy', dur: 1.2 }, { a: 'sub', text: 'Фонари вспомнили друг друга. Дверь открыта.', dur: 3 }] },
    { id: 'bridge4', on: { cond: 'c4Bridge' }, steps: [{ a: 'bubble', who: 'umbra', icon: 'note', dur: 1.8 }, { a: 'sub', text: 'Нить звенит. Мост слышит её.', dur: 3 }] },
    { id: 'death4', on: { type: 'respawn' }, steps: [{ a: 'wait', dur: 0.4 }, { a: 'emote', who: 'both', kind: 'worry', dur: 1 }, { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.4 }, { a: 'sub', text: 'Город терпелив. Попробуем снова.', dur: 2.6 }] },
    { id: 'hall4', on: { zone: [5, 30, 20, 39] }, steps: [
      { a: 'lock', dur: 7 }, { a: 'boost', v: 0.9, dur: 5 }, { a: 'emote', who: 'both', kind: 'look', dur: 3 }, { a: 'sub', text: 'Зал Раскола.', dur: 2.6 }, { a: 'wait', dur: 2 },
      { a: 'emote', who: 'umbra', kind: 'worry', dur: 2.2 }, { a: 'bubble', who: 'umbra', icon: 'sweat', dur: 1.6 }, { a: 'sub', text: 'Умбра боится того, что они здесь узнают.', dur: 3.2 }, { a: 'wait', dur: 1.8 },
      { a: 'bubble', who: 'sol', icon: 'heart', dur: 1.6 }, { a: 'hug', dur: 1.8 }, { a: 'sub', text: 'Мы узнаем это вместе.', dur: 3 } ] },
    { id: 'revelation4', on: { zone: [33, 21, 35, 25] }, steps: [
      { a: 'lock', dur: 9.5 }, { a: 'zoom', z: 1.3 }, { a: 'boost', v: 1.7, dur: 7 }, { a: 'emote', who: 'both', kind: 'look', dur: 3 },
      { a: 'sub', text: 'Две половины одного Сердца.', dur: 3 }, { a: 'wait', dur: 2.6 },
      { a: 'sub', text: 'Хранители раскололи его сами — чтобы Тишина не забрала целое.', dur: 3.8 }, { a: 'wait', dur: 3.2 },
      { a: 'bubble', who: 'sol', icon: '!', dur: 1.6 }, { a: 'sub', text: 'Нас разделили. Сами.', dur: 3.4 }, { a: 'wait', dur: 2.6 },
      { a: 'bubble', who: 'umbra', icon: 'heart', dur: 1.6 }, { a: 'sub', text: 'Положите ладони на две половины.', dur: 3 }, { a: 'zoom', z: 1 } ] },
    { id: 'win4', on: { type: 'win' }, steps: [
      { a: 'sub', text: 'Нас не сломали. Нас спасли — друг от друга и друг для друга.', dur: 4.2 }, { a: 'hug', dur: 2.6 },
      { a: 'card', title: 'КОНЕЦ ГЛАВЫ IV · ДАЛЕЕ', sub: 'Источник', dur: 4.2, tail: 'Глава V' } ] },
  ],
});
