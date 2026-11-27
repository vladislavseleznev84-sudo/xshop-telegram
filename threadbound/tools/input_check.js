import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; const __dirname = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(__dirname, '../src/07_input.js'), 'utf8');
const rec = (n) => { const h = {}; return { h, addEventListener(t, f) { h[t] = f; }, getBoundingClientRect() { return { left: 0, top: 0, width: 844, height: 390 }; } }; };
const win = rec('w'), doc = rec('d'), el = rec('e');
const store = {};
const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const T = new Function('window', 'document', 'localStorage', code + '\nreturn TBInput;')(win, doc, ls);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
// live touch list emulation: e.touches = fingers still on screen after the event (like Safari)
const live = new Map();
const ev = (type, list) => {
  let pd = 0;
  for (const t of list) { if (type === 'touchstart' || type === 'touchmove') live.set(t.identifier, t); else live.delete(t.identifier); }
  if (type === 'touchcancel') live.clear();
  el.h[type]({ changedTouches: list, touches: [...live.values()], preventDefault() { pd++; } });
  return pd;
};
const t = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });
const allUp = () => { ev('touchcancel', [...live.values()]); T.endFrame(); };

T.init(el); T.resize(844, 390, 3);
ok(T.touchMode === false, 'touchMode initially false');
ok(ev('touchstart', [t(1, 120, 300)]) === 1, 'preventDefault called');
ok(T.touchMode && T.anyTapPressed, 'touchMode + anyTap');
ev('touchmove', [t(1, 220, 300)]);
ok(T.moveX > 0.5, 'moveX>0.5 got ' + T.moveX);
ev('touchstart', [t(2, T.bx[0], T.by[0])]);
ok(T.jumpHeld && T.jumpPressed, 'jump held+pressed');
ev('touchstart', [t(3, T.bx[1], T.by[1])]);
ok(T.interactHeld && T.interactPressed && T.jumpHeld && T.moveX > 0.5, 'simultaneous interact + jump + stick');
ok(T.activeTouches === 3, 'activeTouches 3');
T.endFrame();
ok(!T.jumpPressed && !T.interactPressed && !T.anyTapPressed && T.jumpHeld, 'endFrame clears pressed, keeps held');
ev('touchend', [t(2, T.bx[0], T.by[0])]);
ok(!T.jumpHeld && T.interactHeld, 'jump released');
ev('touchend', [t(1, 220, 300)]); ev('touchend', [t(3, 0, 0)]);
ok(T.moveX === 0 && !T.interactHeld && T.activeTouches === 0, 'all released');
T.endFrame();

// edge flag survives a frame with zero simulation steps (120 Hz) but is not seen twice
ev('touchstart', [t(4, T.bx[0], T.by[0])]); T.endFrame(); // frame 1: game did not read it
ok(T.jumpPressed, 'unread press survives endFrame'); T.endFrame();
ok(!T.jumpPressed, 'read press cleared after next endFrame');
ev('touchend', [t(4, T.bx[0], T.by[0])]); T.endFrame();

// joystick feel
const R = T.br[5];
ev('touchstart', [t(10, 150, 280)]);
ev('touchmove', [t(10, 150 + Math.cos(Math.PI / 6) * R, 280 - Math.sin(Math.PI / 6) * R)]);
ok(T.moveX > 0.95, 'full push right at 30deg moveX=' + T.moveX.toFixed(3));
ev('touchmove', [t(10, 150 + R * 0.3, 280)]);
ok(T.moveX > 0 && T.moveX < 0.5, 'small tilt moveX=' + T.moveX.toFixed(3));
ev('touchmove', [t(10, 150 + R * 0.1, 280 + R * 0.05)]);
ok(T.moveX === 0 && T.moveY === 0, 'dead zone');
ev('touchmove', [t(10, 150 + R * 0.65, 280)]);
ok(T.moveX === 1, 'over 60% is full speed');
ev('touchmove', [t(10, 150 + R * 3, 280)]);
const st = T._stick, kd = Math.hypot(st.kx - st.ox, st.ky - st.oy);
ok(kd <= R + 0.01 && T.moveX === 1, 'knob clamped to ring ' + kd.toFixed(1));
ev('touchend', [t(10, 0, 0)]);
ev('touchstart', [t(11, 150, T.H * 0.1)]);
ok(!T._stick.on && T.moveX === 0, 'no stick in top 20% (HUD)');
ev('touchend', [t(11, 0, 0)]); T.endFrame();

// empty right-side space is not jump
ev('touchstart', [t(12, T.W * 0.6, T.H * 0.45)]);
ok(!T.jumpHeld && !T.jumpPressed && !T._stick.on, 'empty right space does nothing');
ev('touchend', [t(12, 0, 0)]); T.endFrame();

// slide from jump onto interact
ev('touchstart', [t(20, T.bx[0], T.by[0])]); T.endFrame(); T.endFrame();
ev('touchmove', [t(20, T.bx[1], T.by[1])]);
ok(!T.interactHeld && !T.interactPressed && T.jumpHeld, 'slide jump->interact does not press interact');
ev('touchend', [t(20, T.bx[1], T.by[1])]);
ok(!T.jumpHeld && !T.interactHeld, 'slide release clears jump');
T.endFrame();

// touchcancel releases everything
ev('touchstart', [t(30, 150, 300), t(31, T.bx[0], T.by[0]), t(32, T.bx[2], T.by[2])]);
ev('touchmove', [t(30, 220, 300)]);
ok(T.moveX > 0 && T.jumpHeld && T.abilityHeld, 'three held');
ev('touchcancel', [t(31, T.bx[0], T.by[0])]);
ok(T.moveX === 0 && !T.jumpHeld && !T.abilityHeld && T.activeTouches === 0 && !T._stick.on, 'touchcancel releases all');
T.endFrame();

// missed touchend + iOS reusing identifier
ev('touchstart', [t(40, T.bx[0], T.by[0])]); live.delete(40); // touchend lost
ev('touchstart', [t(41, 150, 300)]);
ok(!T.jumpHeld, 'stale binding dropped via e.touches');
ev('touchend', [t(41, 0, 0)]);
ev('touchstart', [t(42, T.bx[0], T.by[0])]); ev('touchstart', [t(42, 150, 300)]); // reused id
ok(!T.jumpHeld && T._stick.on && T.activeTouches === 1, 'reused identifier rebinds');
allUp();

// pause needs a deliberate tap (fires on release inside)
ev('touchstart', [t(50, T.pauseX, T.pauseY)]);
ok(!T.pausePressed, 'pause not on touch down');
ev('touchmove', [t(50, T.pauseX - 120, T.pauseY + 80)]); ev('touchend', [t(50, T.pauseX - 120, T.pauseY + 80)]);
ok(!T.pausePressed, 'pause cancelled by sliding away');
ev('touchstart', [t(51, T.pauseX, T.pauseY)]); ev('touchend', [t(51, T.pauseX, T.pauseY)]);
ok(T.pausePressed, 'pause tap'); T.endFrame();

// keyboard
win.h.keydown({ code: 'KeyD', preventDefault() {} });
ok(T.moveX === 1, 'key D'); win.h.keyup({ code: 'KeyD', preventDefault() {} });
let kpd = 0;
win.h.keydown({ code: 'Space', preventDefault() { kpd++; } });
ok(T.jumpPressed && T.jumpHeld && kpd === 1, 'space jump + preventDefault'); T.endFrame();
win.h.keydown({ code: 'Space', repeat: true, preventDefault() {} });
ok(!T.jumpPressed, 'repeat no edge');
let apd = 0; win.h.keydown({ code: 'ArrowDown', preventDefault() { apd++; } }); win.h.keyup({ code: 'ArrowDown', preventDefault() {} });
ok(apd === 1, 'arrow preventDefault');
let cpd = 0; win.h.keydown({ code: 'KeyR', metaKey: true, preventDefault() { cpd++; } });
ok(cpd === 0 && !T.swapPressed, 'Cmd+R left to the browser');
win.h.keydown({ code: 'KeyA', preventDefault() {} });
win.h.blur(); ok(!T.jumpHeld && T.moveX === 0, 'blur resets');
win.h.keydown({ code: 'KeyA', preventDefault() {} }); doc.hidden = true; doc.h.visibilitychange(); doc.hidden = false;
ok(T.moveX === 0, 'visibilitychange resets'); T.endFrame();

// mouse ignored right after touches
T._lastTouch = Date.now();
el.h.mousedown({ clientX: T.bx[0], clientY: T.by[0], button: 0, preventDefault() {} });
ok(!T.jumpHeld, 'emulated mouse ignored after touch');

// draw: no shadowBlur, survives all modes
let blur = 0;
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { if (k === 'shadowBlur' && v > 0) blur++; o[k] = v; return true; } });
let threw = false;
try {
  T.draw(ctx, { w: 844, h: 390 });
  ev('touchstart', [t(60, T.bx[0], T.by[0]), t(61, 150, 300)]); ev('touchmove', [t(61, 200, 300)]);
  T.draw(ctx, { w: 844, h: 390 }); allUp();
  T.editMode = true; T.draw(ctx, { w: 844, h: 390 }); T.editMode = false;
} catch (e) { threw = e; }
ok(!threw, 'draw ok ' + (threw && threw.stack));
ok(blur === 0, 'no shadowBlur in draw');

// layouts: no overlaps, inside margins, stick zone clear of buttons
const circ = () => [0, 1, 2, 3, 4].map((i) => [T.bx[i], T.by[i], T.br[i]]);
const sizes = [[667, 375], [844, 390], [932, 430]];
for (const lh of [false, true]) for (const sc of [0.6, 1, 1.6]) for (const [w, h] of sizes) {
  T.settings.leftHanded = lh; T.settings.scale = sc; T.resize(w, h, 3);
  const c = circ(), tag = `${w}x${h} s${sc}${lh ? ' LH' : ''}`;
  let ov = 0, out = 0, zone = 0, pz = 0;
  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) if (Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1]) < c[i][2] + c[j][2] + 4) ov++;
    const [x, y, r] = c[i];
    if (x - r < 28 - 1e-6 || x + r > w - 28 + 1e-6 || y - r < 0.12 * h - 1e-6 || y + r > h - 0.12 * h + 1e-6) out++;
    const hr = T._slop(i);
    if (lh ? x + hr > T._zoneX : x - hr < T._zoneX) zone++;
    if (Math.hypot(x - T.pauseX, y - T.pauseY) < r + T.pauseR + 4) pz++;
  }
  const sx = T.bx[5], sr = T.br[5];
  const stickSide = lh ? sx > w / 2 : sx < w / 2;
  ok(!ov && !out && !zone && !pz && stickSide, `layout ${tag}: overlap=${ov} outside=${out} zone=${zone} pause=${pz}`);
}
// portrait-ish sizes don't crash / produce NaN
for (const [w, h] of [[390, 844], [320, 480], [1, 1], [0, 0]]) {
  T.settings.leftHanded = false; T.settings.scale = 1.6; T.resize(w, h, 2);
  let bad = false; try { T.draw(ctx, { w, h }); } catch (e) { bad = true; }
  ok(!bad && T.bx.concat(T.by, T.br).every(Number.isFinite), `portrait ${w}x${h} finite`);
}
T.settings.scale = 1; T.resize(844, 390, 3);

// leftHanded: jump left half, stick right; touch on right side drives stick
T.settings.leftHanded = true; T.draw(ctx, {});
ok(T.bx[0] < 422 && T.bx[5] > 422, 'leftHanded mirrors (jump left half, stick right)');
ev('touchstart', [t(70, 700, 300)]); ev('touchmove', [t(70, 640, 300)]);
ok(T.moveX < -0.9, 'LH stick on right side works ' + T.moveX);
ev('touchstart', [t(71, T.bx[0], T.by[0])]);
ok(T.jumpHeld, 'LH jump'); allUp();
// LH edit drag mirrors offsets (stored in right-handed frame)
T.editMode = true; T.endFrame();
let lx = T.bx[0], ly = T.by[0];
ev('touchstart', [t(72, lx, ly)]); ev('touchmove', [t(72, lx + 50, ly - 30)]); ev('touchend', [t(72, lx + 50, ly - 30)]);
ok(T.settings.offsets.jump[0] === -50 && T.settings.offsets.jump[1] === -30 && Math.abs(T.bx[0] - (lx + 50)) < 1, 'LH edit drag ' + T.settings.offsets.jump);
T.settings.leftHanded = false; T._layout();
ok(T.bx[0] < T._dx[0], 'offset mirrored back for right-handed (moved toward centre)');
T.settings.offsets.jump[0] = 0; T.settings.offsets.jump[1] = 0; T.relayout(); T.editMode = false; T.endFrame();

// edit mode
T.editMode = true; T.endFrame();
const jx = T.bx[0], jy = T.by[0];
ev('touchstart', [t(5, jx, jy)]);
ok(T.anyTapPressed && T.pointer.down && T.pointer.x === jx, 'edit: pointer + anyTap on down');
ev('touchmove', [t(5, jx - 60, jy - 40)]); ev('touchend', [t(5, jx - 60, jy - 40)]);
const o = T.settings.offsets.jump;
ok(o[0] === -60 && o[1] === -40, 'edit offsets ' + o);
ok(!T.jumpHeld, 'edit not game input');
ok(store.threadbound_controls_v1 && JSON.parse(store.threadbound_controls_v1).offsets.jump[0] === -60, 'persisted');
ev('touchstart', [t(6, T.bx[1], T.by[1])]); ev('touchmove', [t(6, -500, 2000)]); ev('touchend', [t(6, -500, 2000)]);
ok(T.bx[1] - T.br[1] >= 0 && T.by[1] + T.br[1] <= T.H && T.bx[1] - T.br[1] >= 27, 'edit drag clamped to screen');
// a button dragged under the Done/Reset bar must not be grabbed there
const s0 = JSON.stringify(T.settings.offsets);
T.settings.offsets.swap[0] = Math.round(T.W / 2 - T._dx[3]); T.settings.offsets.swap[1] = Math.round(57 - T._dy[3]); T._layout();
const s1 = JSON.stringify(T.settings.offsets);
ev('touchstart', [t(7, T.W / 2 - 80, 57)]); ev('touchmove', [t(7, T.W / 2 + 100, 250)]);
ok(JSON.stringify(T.settings.offsets) === s1 && T.anyTapPressed && T.pointer.x === T.W / 2 + 100, 'edit drag ignored in Done/Reset area');
ev('touchend', [t(7, 0, 0)]);
ev('touchstart', [t(8, T.W / 2, 57)]); ev('touchmove', [t(8, T.W / 2 + 100, 250)]); ev('touchend', [t(8, 0, 0)]);
ok(JSON.stringify(T.settings.offsets) === s1, 'edit drag ignored on button under Done bar');
void s0;
T.editMode = false; T.endFrame();
T.reset(); ok(T.settings.offsets.jump[0] === 0 && T.bx[0] === jx && T.settings.scale === 1, 'reset');
// scale change takes effect immediately on draw
const r0 = T.br[0]; T.settings.scale = 1.4; T.draw(ctx, {}); ok(T.br[0] > r0, 'scale picked up by draw');
T.settings.scale = 1; T.relayout(); ok(T.br[0] === r0, 'relayout()');
// localStorage throwing must not break
const T2 = new Function('window', 'document', 'localStorage', code + '\nreturn TBInput;')(rec(), rec(), { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } });
let lsBad = false; try { T2.init(rec()); T2.save(); T2.reset(); } catch (e) { lsBad = true; }
ok(!lsBad, 'localStorage errors swallowed');

// ui mode
let tapped = 0, rel = 0, drg = 0;
T.uiMode = true; T.hitUI.length = 0; T.hitUI.push({ x: 100, y: 100, w: 50, h: 50, onTap() { tapped++; } });
T.onDrag = () => drg++; T.onRelease = () => rel++;
ev('touchstart', [t(7, 120, 120)]); ok(T.pointer.down && !tapped, 'ui down');
ev('touchend', [t(7, 120, 120)]); ok(tapped === 1 && rel === 1 && drg >= 1 && !T.pointer.down, 'ui tap');
ev('touchstart', [t(8, 300, 300)]); ev('touchend', [t(8, 300, 300)]); ok(tapped === 1, 'miss no tap');
ev('touchstart', [t(9, 120, 120)]); ev('touchcancel', [t(9, 120, 120)]); ok(tapped === 1 && rel === 3, 'ui cancel: release, no tap');
T.draw(ctx, {}); T.uiMode = false;
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
