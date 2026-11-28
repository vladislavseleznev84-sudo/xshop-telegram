// usage: node tools/tour_cps.cjs <chapter> [every=1]  → screenshots at every checkpoint (+ start, exit) as /tmp/cp_<chapter>_<id>.png
const C = require('./load.cjs'); const ch = +process.argv[2] || 1, every = +process.argv[3] || 1;
const lv = C.LEVELS[ch - 1](); const spots = [['s', lv.start.sol.x / 16, Math.round(lv.start.sol.y / 16) + 1]];
lv.ents.filter((e) => e.t === 'cp').forEach((c, i) => { if (i % every === 0) spots.push(['c' + c.id, c.x, c.y + 1]); }); spots.push(['x', lv.ents.find((e) => e.t === 'exit').x, lv.ents.find((e) => e.t === 'exit').y + 1]);
const { spawnSync } = require('child_process'); const r = spawnSync('node', [__dirname + '/tour.cjs', JSON.stringify(spots), String(ch)], { stdio: 'inherit', env: process.env });
console.log(spots.map((s) => s[0]).join(' '));
