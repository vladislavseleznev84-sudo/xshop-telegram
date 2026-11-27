// usage: node tools/ascii.cjs <chapter> [fromRow] [toRow]
const C = require('./load.cjs');
const ch = +process.argv[2] || 1; const L = C.LEVELS[ch - 1]();
const rows = C.levelToAscii(L).split('\n'); const a = process.argv[3] | 0, b = process.argv[4] | 0 || rows.length;
console.log('chapter', ch, L.name, L.W + 'x' + L.H); console.log('    ' + '0123456789'.repeat(Math.ceil(L.W / 10)).slice(0, L.W));
const grid = rows.map((r) => r.slice(4).split(''));
const sym = { sign: 'S', mural: 'M', cp: 'C', shard: '*', relic: 'R', lever: 'L', plate: '_', lantern: 'o', exit: 'X', spring: 'P', sensor: 'N', saw: 'W' };
const put = (x, y, c) => { if (grid[y] && x >= 0 && x < L.W) grid[y][x] = c; };
for (const e of L.ents) {
  const x = Math.floor(e.x), y = Math.floor(e.y);
  if (sym[e.t]) { for (let i = 0; i < (e.w || 1); i++) for (let j = 0; j < (e.t === 'sensor' ? e.h || 1 : 1); j++) put(x + i, y + j, sym[e.t]); }
  else if (e.t === 'door') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) put(e.x + i, e.y + j, 'D');
  else if (e.t === 'gate') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) put(e.x + i, e.y + j, 'G');
  else if (e.t === 'ghost') for (let i = 0; i < e.w; i++) put(e.x + i, e.y, e.perm ? 'b' : 'g');
  else if (e.t === 'crumble') for (let i = 0; i < e.w; i++) put(e.x + i, e.y, 'c');
  else if (e.t === 'lift') for (let i = 0; i < e.w; i++) { put(e.x + i, e.y, 'T'); if (e.x2 !== undefined) put(e.x2 + i, e.y2, 't'); }
  else if (e.t === 'wind') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) if ((i + j) % 4 === 0 && grid[e.y + j] && grid[e.y + j][e.x + i] === '.') put(e.x + i, e.y + j, e.fx > 0 ? '>' : e.fx < 0 ? '<' : e.fy < 0 ? '^' : 'v');
  else if (e.t === 'grav') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) if ((i + j) % 5 === 0 && grid[e.y + j] && grid[e.y + j][e.x + i] === '.') put(e.x + i, e.y + j, e.dir === 1 ? 'u' : 'n');
  else if (e.t === 'press') for (let i = 0; i < e.w; i++) put(e.x + i, e.y, 'H');
}
for (let y = a; y < Math.min(b, grid.length); y++) console.log(String(y).padStart(3) + ' ' + grid[y].join(''));
console.log('legend: # rock  = plank  ^ spikes  B brick  i illusion  I ice  S sign  C checkpoint  * shard  R memory  L lever  _ plate  o lantern  D door  G gate  g ghost  b bloom  c crumble  T/t mover ends  P spring  N sensor  W saw  H press  > < wind  n/u gravity');
