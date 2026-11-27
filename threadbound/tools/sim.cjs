const C = require('./load.cjs');
const { World, TS } = C;
function mkInp(o) { return Object.assign({ moveX: 0, moveY: 0, jumpPressed: false, jumpHeld: false, interactPressed: false, interactHeld: false, abilityPressed: false, swapPressed: false, followPressed: false }, o); }
function run(w, sec, fn) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { const inp = mkInp(fn ? fn(i / 60, w) || {} : {}); w.step(1 / 60, inp); } }
const fmt = (c) => `(${(c.x / TS).toFixed(1)},${(c.y / TS).toFixed(1)}) ${c.anim}${c.ground ? ' G' : ''}`;
module.exports = { C, World, TS, mkInp, run, fmt };
if (require.main === module) {
  // 1. walk right, hop bump, cross pit
  let w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0;
  let jumped = 0;
  run(w, 14, (t, w) => {
    const s = w.sol; const o = { moveX: 1 };
    const tx = s.x / TS;
    if ((tx > 14.3 && tx < 15.3 && s.ground) || (tx > 22.2 && tx < 23.2 && s.ground)) { o.jumpPressed = true; o.jumpHeld = true; }
    if (!s.ground) o.jumpHeld = true;
    return o;
  });
  console.log('1 walk: sol', fmt(w.sol), 'umbra', fmt(w.umbra), 'deaths', w.deaths);
  // 2. hoist: sol on ledge x=37 row 147; umbra below at x=33
  w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0;
  w.follow = false;
  w.sol.x = 36.5 * TS; w.sol.y = 147 * TS - 11; w.umbra.x = 33 * TS; w.umbra.y = 150 * TS - 11;
  run(w, 1, () => ({}));
  console.log('2a placed: sol', fmt(w.sol), 'umbra', fmt(w.umbra), 'L', w.L.toFixed(0));
  run(w, 6, () => ({ interactHeld: true }));
  console.log('2b after reel: sol', fmt(w.sol), 'umbra', fmt(w.umbra), 'L', w.L.toFixed(0));
  // 3. umbra can't jump 3 tiles
  w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0; w.follow = false;
  w.umbra.x = 33 * TS; w.umbra.y = 150 * TS - 11; w.sol.x = 30 * TS; w.sol.y = 150 * TS - 11; w.active = 1;
  run(w, 3, (t) => ({ moveX: 1, jumpPressed: (t * 60 | 0) % 40 === 5, jumpHeld: (t * 60 | 0) % 40 < 25 }));
  console.log('3 umbra 3-wall:', fmt(w.umbra), '(expect still below y~149)');
  // 4. sol hops 3 wall
  w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0; w.follow = false;
  w.sol.x = 33 * TS; w.sol.y = 150 * TS - 11; w.umbra.x = 31 * TS; w.umbra.y = 150 * TS - 11;
  run(w, 3, (t) => ({ moveX: 1, jumpPressed: (t * 60 | 0) % 40 === 5, jumpHeld: (t * 60 | 0) % 40 < 25 }));
  console.log('4 sol 3-wall:', fmt(w.sol));
  // 5. partner follow AI across level start
  w = new World(C.buildLevel1()); w.sol.asleep = w.umbra.asleep = 0;
  run(w, 20, (t, w) => { const s = w.sol; const o = { moveX: 1 }; const tx = s.x / TS; if (((tx > 14.3 && tx < 15.3) || (tx > 22.2 && tx < 23.2)) && s.ground) { o.jumpPressed = true; o.jumpHeld = true; } if (!s.ground) o.jumpHeld = true; if (tx > 31) o.moveX = 0; return o; });
  console.log('5 follow: sol', fmt(w.sol), 'umbra', fmt(w.umbra), 'deaths', w.deaths);
}
