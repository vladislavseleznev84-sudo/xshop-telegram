// THREADBOUND — Level 1: THE FORGOTTEN CAVE
// Tile ids: 0 air, 1 rock, 2 one-way plank, 3 spikes, 4 ancient masonry, 5 illusion (looks like rock, passable)
const T_AIR = 0, T_ROCK = 1, T_PLAT = 2, T_SPIKE = 3, T_BRICK = 4, T_ILLU = 5, T_ICE = 6;
// Level registry: LEVELS[n-1] = builder for chapter n (each in its own file)
const LEVELS = [];

function buildLevel1() {
  const W = 64, H = 160;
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

  // ───────── C1 · AWAKENING (floor row 150) ─────────
  air(2, 140, 34, 149);
  rock(16, 149, 17, 149);                  // little bump: first jump
  air(24, 150, 25, 152); spikes(24, 152, 25); // small pit with thorns
  E({ t: 'sign', x: 9, y: 149, text: 'Левый палец — идти. Правая большая кнопка ↑ — прыжок' });
  E({ t: 'sign', x: 14, y: 149, text: 'Держи ↑ дольше — прыжок выше' });
  E({ t: 'sign', x: 21, y: 149, text: 'Шипы. Прыгай с разбега' });
  E({ t: 'cp', x: 31, y: 149, id: 1 });
  E({ t: 'shard', x: 12, y: 147, id: 's1' });
  E({ t: 'shard', x: 24.5, y: 146, id: 's2' });
  // ───────── C2 · THE THREAD (floor row 147, 3 tiles above) ─────────
  air(35, 138, 48, 146);
  air(43, 147, 44, 149); spikes(43, 149, 44);
  E({ t: 'sign', x: 33, y: 149, text: 'Умбра прыгает ниже Соль. Запрыгни наверх и ДЕРЖИ кнопку нити — она подтянет Умбру' });
  E({ t: 'shard', x: 40, y: 144, id: 's3' });
  E({ t: 'cp', x: 47, y: 146, id: 2 });
  // ───────── C3 · STAIRS OF PLANKS (shaft x49-57) ─────────
  air(49, 118, 57, 146);
  for (let i = 0; i < 9; i++) plat(i % 2 === 0 ? 50 : 54, 145 - i * 2, 3);
  E({ t: 'shard', x: 55, y: 136, id: 's4' });
  // secret alcove in the east wall, hidden by an illusion
  air(58, 134, 61, 136); illu(58, 134, 58, 136);
  E({ t: 'relic', x: 60, y: 136, id: 'r1', text: 'Нить была тёплой. Раньше. Кто-то держал другой её конец.' });
  // ───────── C4 · PLATE & DOOR (floor row 127) ─────────
  air(28, 118, 57, 126);
  E({ t: 'sign', x: 47, y: 126, text: 'Плита открывает дверь, пока на ней стоят. Встань Умброй на плиту (⇄ — сменить героя), нажми ⚓ «ждать», вернись к Соль' });
  E({ t: 'plate', x: 44, y: 126, ch: 'door4' });
  E({ t: 'door', x: 40, y: 123, w: 2, h: 4, ch: 'door4' });
  E({ t: 'lever', x: 38, y: 126, ch: 'door4', mode: 'latch' });
  E({ t: 'cp', x: 51, y: 126, id: 3 });
  E({ t: 'shard', x: 46, y: 123, id: 's5' });
  E({ t: 'sign', x: 36, y: 126, text: 'Рычаг (кнопка нити рядом с ним) откроет дверь насовсем' });
  // west column: first step is 3 tiles (Umbra needs the thread), then a 2-tile staircase, last step 3 tiles again
  air(26, 113, 33, 117); air(26, 118, 33, 126);
  rock(34, 124, 36, 126); rock(32, 122, 33, 126); rock(30, 120, 31, 126); rock(28, 118, 29, 126); rock(26, 116, 27, 126);
  plat(26, 113, 8); // plank bridge: the hall floor continues across the shaft mouth
  // ───────── C6 · LANTERN HALL (floor row 113) ─────────
  air(12, 94, 40, 112);
  brick(12, 112, 14, 112);
  E({ t: 'mural', x: 17, y: 112, text: 'Три огня зажжены — и тьма отпустит дверь.' });
  E({ t: 'lantern', x: 36, y: 111, ch: 'lamps6', id: 'a' });
  E({ t: 'lantern', x: 16, y: 111, ch: 'lamps6', id: 'b' });
  [[30, 110], [25, 108], [21, 106], [18, 104]].forEach((p) => E({ t: 'ghost', x: p[0], y: p[1], w: 3 }));
  rock(12, 102, 17, 103);
  E({ t: 'lantern', x: 14, y: 101, ch: 'lamps6', id: 'c' });
  E({ t: 'shard', x: 22, y: 98, id: 's6' });
  E({ t: 'sign', x: 33, y: 112, text: 'Здесь темно. ✦ — импульс света Соль: зажигает фонари и проявляет скрытые ступени' });
  air(41, 109, 44, 112);
  E({ t: 'door', x: 41, y: 109, w: 1, h: 4, ch: 'lamps6' });
  E({ t: 'cp', x: 38, y: 112, id: 4 });
  air(5, 108, 11, 112); illu(11, 109, 11, 112);
  E({ t: 'relic', x: 7, y: 112, id: 'r2', text: 'Здесь горел свет. Здесь был дом. Потом свет ушёл вверх.' });
  E({ t: 'shard', x: 9, y: 110, id: 's7' });
  E({ t: 'mural', x: 13, y: 111, text: 'Свет видит сквозь камень.' });
  // ───────── C7 · SHADOW GATE & LIFT (shaft x45-60) ─────────
  air(45, 76, 60, 112);
  air(45, 113, 48, 114);
  E({ t: 'lift', x: 45, y: 113, w: 4, x2: 45, y2: 89, ch: 'lift7' });
  air(57, 109, 60, 112);
  E({ t: 'gate', x: 56, y: 109, w: 1, h: 4 });
  E({ t: 'lever', x: 58, y: 112, ch: 'lift7', mode: 'latch' });
  E({ t: 'sign', x: 52, y: 112, text: 'Смени героя на Умбру: её ✦ — тень, она проходит сквозь тёмные врата. Рычаг за ними запустит подъёмник' });
  E({ t: 'shard', x: 59, y: 110, id: 's8' });
  E({ t: 'cp', x: 53, y: 112, id: 5 });
  // ───────── C8 · CRUMBLING GAUNTLET (floor row 89) ─────────
  air(20, 76, 44, 88);
  air(26, 89, 38, 92); spikes(26, 92, 38);
  [26, 28, 30, 32, 34, 36].forEach((x) => E({ t: 'crumble', x, y: 89, w: 2 })); E({ t: 'crumble', x: 38, y: 89, w: 1 });
  E({ t: 'sign', x: 42, y: 88, text: 'Старые доски проваливаются. Беги и не останавливайся' });
  E({ t: 'cp', x: 24, y: 88, id: 6 });
  for (let i = 0; i < 6; i++) plat(i % 2 === 0 ? 21 : 26, 87 - i * 2, 3);
  E({ t: 'shard', x: 27, y: 80, id: 's9' });
  air(20, 75, 28, 76);
  // ───────── C9 · THE GATE OF LIGHT (hall x14-44, rows 48-74) ─────────
  air(14, 48, 44, 74);
  E({ t: 'mural', x: 32, y: 74, text: 'Нить связала их, когда погас Источник. Они — всё, что осталось от света.' });
  E({ t: 'cp', x: 33, y: 74, id: 7 });
  E({ t: 'lantern', x: 31, y: 73, ch: 'lamps9', id: 'a' });
  plat(35, 73, 2);                                     // helper step for Umbra
  rock(38, 72, 44, 74); rock(38, 67, 44, 68); air(39, 69, 43, 71);           // gated alcove
  E({ t: 'gate', x: 38, y: 69, w: 1, h: 3, ch: 'gate9' });
  E({ t: 'lever', x: 40, y: 71, ch: 'gate9', mode: 'latch' });
  E({ t: 'lantern', x: 43, y: 71, ch: 'lamps9', id: 'c' });
  E({ t: 'shard', x: 41, y: 69, id: 's10' });
  E({ t: 'sign', x: 36, y: 74, text: 'Умбра проходит врата, тянет рычаг внутри — тогда войдёт и Соль' });
  plat(27, 73, 3); plat(22, 71, 3); plat(17, 69, 3);   // stairs up
  rock(14, 67, 16, 68);                                // ledge with lantern b
  E({ t: 'lantern', x: 14, y: 66, ch: 'lamps9', id: 'b' });
  [[19, 65], [24, 63], [29, 61], [34, 59], [39, 57]].forEach((p) => plat(p[0], p[1], 3));
  rock(42, 55, 44, 56);
  E({ t: 'shard', x: 30, y: 59, id: 's13' });
  // tunnel and the sealed door of light
  air(42, 51, 56, 54);
  E({ t: 'door', x: 48, y: 51, w: 1, h: 4, ch: 'lamps9' });
  E({ t: 'cp', x: 46, y: 54, id: 8 });
  // ───────── C10 · LIGHT TUNNEL & EXIT ─────────
  air(52, 14, 60, 54);
  for (let i = 0; i < 20; i++) plat(i % 2 === 0 ? 53 : 57, 53 - i * 2, 3);
  air(52, 10, 60, 13);
  brick(51, 9, 61, 9); brick(51, 10, 51, 13); brick(61, 10, 61, 13);
  // secret 3: a shadow gate in the shaft wall — only Umbra's shade gets in
  air(61, 31, 62, 33); E({ t: 'gate', x: 61, y: 31, w: 1, h: 3 });
  E({ t: 'relic', x: 62, y: 33, id: 'r3', text: 'Выше. Свет зовёт выше. Вы вспомните, когда дойдёте.' });
  E({ t: 'shard', x: 54, y: 44, id: 's11' });
  E({ t: 'shard', x: 54, y: 22, id: 's12' });
  E({ t: 'cp', x: 58, y: 26, id: 9 });
  E({ t: 'exit', x: 56, y: 13 });

  const start = { sol: { x: 6 * TS, y: 149 * TS }, umbra: { x: 8.5 * TS, y: 149 * TS } };
  return { id: 1, W, H, tiles, ents, start, name: 'Забытая шахта', biome: 'cave', zoneSet: 'cave', startRow: 150, exitRow: 13,
    // things the reachability bot cannot simulate: [fromX, floorRow, toX, floorRow, why]
    // contextual hints (zone = tile rect of the ACTIVE hero; text/target/who may be functions of the world; text null = skip)
    hints: [
      { zone: [30, 144, 40, 150], who: 'sol', target: [37, 146], text: 'Умбра не допрыгнет до уступа. Запрыгни наверх Соль, встань у края и ДЕРЖИ кнопку нити (лупа): она подтянет Умбру.' },
      { zone: [41, 118, 57, 127], who: 'umbra', target: [44, 126], text: (w) => (w.ch.door4 ? null : 'Плита открывает дверь, пока на ней стоят. Встань Умброй на плиту (⇄ — смена героя), нажми ◉ «ждать», верни Соль и пройди в дверь.') },
      { zone: [28, 118, 40, 127], who: 'sol', target: (w) => (w.levers.find((l) => l.ch === 'door4').on ? [35, 123] : [38, 126]), text: (w) => (w.levers.find((l) => l.ch === 'door4').on ? 'Дальше ступени вверх. Высокие — Соль запрыгивает и держит нить, Умбра подтягивается.' : 'Рычаг у двери: встань рядом и нажми кнопку нити — дверь откроется насовсем.') },
      { zone: [12, 94, 40, 112], who: 'sol', text: (w) => (w.lanterns.filter((l) => l.ch === 'lamps6').every((l) => l.lit) ? 'Все огни горят: дверь справа открыта.' : 'Зажги три фонаря: Соль подходит и жмёт ✦. Верхний — по призрачным ступеням слева (✦ их проявляет).'),
        target: (w) => { const un = w.lanterns.filter((l) => l.ch === 'lamps6' && !l.lit); if (!un.length) return [41, 110]; const a = w.a, ax = w.cx(a) / TS, ay = w.cy(a) / TS; un.sort((p, q) => Math.hypot(p.x - ax, p.y - ay) - Math.hypot(q.x - ax, q.y - ay)); return [un[0].x, un[0].y]; } },
      { zone: [45, 76, 60, 112], who: (w) => (w.ch.lift7 ? null : 'umbra'), target: (w) => (w.ch.lift7 ? [46, 112] : (w.a.id === 'umbra' ? [58, 111] : [56, 110])), text: (w) => (w.lifts[0].py < 100 * 16 ? null : w.ch.lift7 ? 'Подъёмник пошёл: встаньте на него оба (яма слева на полу) и поднимитесь.' : 'Нажми ✦ у фиолетовых врат и сразу иди вправо. За вратами рычаг (кнопка нити). Соль оставь у врат.') },
      { zone: [14, 48, 44, 74], who: (w) => (w.lanterns.some((l) => l.ch === 'lamps9' && l.id === 'c' && !l.lit) && !w.ch.gate9 ? 'umbra' : 'sol'),
        text: (w) => { const un = w.lanterns.filter((l) => l.ch === 'lamps9' && !l.lit); if (!un.length) return 'Дверь света открыта: поднимайся по доскам к туннелю справа.'; if (un.some((l) => l.id === 'c') && !w.ch.gate9 && un.length === 1) return 'Умбра проходит врата (✦) и тянет рычаг внутри — тогда войдёт и Соль зажжёт последний фонарь.'; return 'Зажги три фонаря Солью (✦ рядом). Один — на уступе слева, один — за вратами справа.'; },
        target: (w) => { const un = w.lanterns.filter((l) => l.ch === 'lamps9' && !l.lit); if (!un.length) return [48, 52]; if (!w.ch.gate9 && un.some((l) => l.id === 'c') && un.length === 1) return [40, 70]; const a = w.a, ax = w.cx(a) / TS, ay = w.cy(a) / TS; const o = un.filter((l) => l.id !== 'c' || w.ch.gate9); o.sort((p, q) => Math.hypot(p.x - ax, p.y - ay) - Math.hypot(q.x - ax, q.y - ay)); return o.length ? [o[0].x, o[0].y] : [40, 70]; } },
    ],
    links: [[47, 113, 43, 89, 'lift'], [33, 150, 36, 147, 'hoist C2'], [37, 127, 35, 124, 'hoist C4 step 1'], [26, 116, 27, 113, 'hoist C4 last step']] };
}
LEVELS[0] = buildLevel1;

function levelToAscii(L) {
  const ch = ['.', '#', '=', '^', 'B', 'i', 'I'];
  const rows = [];
  for (let y = 0; y < L.H; y++) {
    let s = '';
    for (let x = 0; x < L.W; x++) s += ch[L.tiles[y * L.W + x]];
    rows.push(String(y).padStart(3) + ' ' + s);
  }
  return rows.join('\n');
}
