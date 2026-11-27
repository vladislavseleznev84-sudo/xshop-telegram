const C = require('./load.cjs');
const L = C.buildLevel1();
const rows = C.levelToAscii(L).split('\n');
const [a, b] = [process.argv[2] | 0, process.argv[3] | 0 || rows.length];
console.log('    ' + '0123456789'.repeat(7).slice(0, L.W));
// overlay entities
const grid = rows.map((r) => r.slice(4).split(''));
const sym = { sign: 'S', mural: 'M', cp: 'C', shard: '*', relic: 'R', lever: 'L', plate: '_', lantern: 'o', exit: 'X' };
for (const e of L.ents) {
  if (sym[e.t]) { const x = Math.floor(e.x), y = Math.floor(e.y); grid[y][x] = sym[e.t]; }
  else if (e.t === 'door') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) grid[e.y + j][e.x + i] = 'D';
  else if (e.t === 'gate') for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) grid[e.y + j][e.x + i] = 'G';
  else if (e.t === 'ghost') for (let i = 0; i < e.w; i++) grid[e.y][e.x + i] = 'g';
  else if (e.t === 'crumble') for (let i = 0; i < e.w; i++) grid[e.y][e.x + i] = 'c';
  else if (e.t === 'lift') for (let i = 0; i < e.w; i++) grid[e.y][e.x + i] = 'T';
}
for (let y = a; y < Math.min(b, grid.length); y++) console.log(String(y).padStart(3) + ' ' + grid[y].join(''));
