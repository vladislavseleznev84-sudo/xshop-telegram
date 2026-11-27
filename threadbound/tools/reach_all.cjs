const { analyse, dump } = require('./reach.cjs'); const { TS } = require('./sim.cjs');
const id = process.argv[2] || 'sol'; const a = +process.argv[3] || 0, b = +process.argv[4] || 160;
// stage 1 from start, stage 2 adds lift top (C8 floor) + gates open for umbra
const opts = { gatesOpen: id === 'umbra' };
let res = analyse(id, opts);
const has = (res, tx, ty) => { for (const n of res.nodes.values()) if (Math.abs(n.x - tx * TS) < 12 && Math.abs(n.y + 11 - ty * TS) < 6) return true; return false; };
const liftBottom = has(res, 47, 113); console.log(id, 'lift bottom reached:', liftBottom, 'nodes', res.nodes.size);
res = analyse(id, Object.assign({ starts: liftBottom ? [[43, 89]] : [] }, opts));
const ex = res.w.exit; let ok = false; for (const n of res.nodes.values()) if (Math.abs(n.x - ex.x * TS) < 40 && Math.abs(n.y + 11 - (ex.y + 1) * TS) < 20) ok = true; console.log(id, 'reaches exit:', ok, 'nodes', res.nodes.size);
dump(res, id, a, b);
