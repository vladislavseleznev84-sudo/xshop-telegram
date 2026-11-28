// usage: node tools/reach_all.cjs <chapter> <sol|umbra> [fromRow] [toRow]
// Bot: which standing places can this hero reach ALONE (rope ignored, doors open, ghost/bloom platforms solid, gates passable for umbra).
// Level may define lv.links = [[fromX,fromRow,toX,toRow,'why'], ...] (tile coords of the floor tile row the hero stands on) for things the bot cannot simulate (lifts, movers, hoists).
const { analyse, dump } = require('./reach.cjs'); const { C, TS } = require('./sim.cjs');
const ch = +process.argv[2] || 1, id = process.argv[3] || 'sol', a = +process.argv[4] || 0, b = +process.argv[5] || 400;
const lvl = C.LEVELS[ch - 1](); const links = lvl.links || [];
const opts = { chapter: ch, gatesOpen: id === 'umbra' || process.argv.includes('gates'), shade: false };
let starts = [], res = analyse(id, Object.assign({ starts }, opts));
const has = (res, tx, ty) => { for (const n of res.nodes.values()) if (Math.abs(n.x - tx * TS) < 14 && Math.abs(n.y + 11 - ty * TS) < 7) return true; return false; };
const used = new Set();
for (let round = 0; round < 12; round++) { let added = false;
  for (const [x1, y1, x2, y2, why] of links) { const k = [x1, y1, x2, y2].join(','); if (used.has(k)) continue; if (has(res, x1, y1) || has(res, x1 + 1, y1) || has(res, x1 - 1, y1)) { used.add(k); starts.push([x2, y2]); added = true; } }
  if (!added) break; res = analyse(id, Object.assign({ starts }, opts)); }
const ex = res.w.exit; let ok = false; if (ex) for (const n of res.nodes.values()) if (Math.abs(n.x - ex.x * TS) < 48 && Math.abs(n.y + 11 - (ex.y + 1) * TS) < 28) ok = true;
const unusedLinks = links.filter((l) => !used.has(l.slice(0, 4).join(','))).map((l) => l.join(','));
console.log(`chapter ${ch} ${id}: nodes=${res.nodes.size} reaches exit: ${ok}${links.length ? ` | links used ${used.size}/${links.length}` : ''}${unusedLinks.length ? ' | UNREACHED link sources: ' + unusedLinks.join(' ; ') : ''}`);
if (a || b < 400) dump(res, id, a, b);
process.exitCode = 0;
