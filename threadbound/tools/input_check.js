import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; const __dirname = path.dirname(fileURLToPath(import.meta.url));
const code = fs.readFileSync(path.join(__dirname, '../src/07_input.js'), 'utf8');
const rec = (n) => { const h = {}; return { h, addEventListener(t, f) { h[t] = f; }, getBoundingClientRect() { return { left: 0, top: 0, width: 844, height: 390 }; } }; };
const win = rec('w'), doc = rec('d'), el = rec('e');
const store = {};
const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const T = new Function('window', 'document', 'localStorage', code + '\nreturn TBInput;')(win, doc, ls);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const ev = (type, list) => { let pd = 0; el.h[type]({ changedTouches: list, touches: list, preventDefault() { pd++; } }); return pd; };
const t = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });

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
ev('touchend', [t(1, 220, 300)]); ev('touchcancel', [t(3, 0, 0)]);
ok(T.moveX === 0 && !T.interactHeld && T.activeTouches === 0, 'all released');

win.h.keydown({ code: 'KeyD', preventDefault() {} });
ok(T.moveX === 1, 'key D'); win.h.keyup({ code: 'KeyD', preventDefault() {} });
win.h.keydown({ code: 'Space', preventDefault() {} });
ok(T.jumpPressed && T.jumpHeld, 'space jump'); T.endFrame();
win.h.keydown({ code: 'Space', repeat: true, preventDefault() {} });
ok(!T.jumpPressed, 'repeat no edge');
win.h.blur(); ok(!T.jumpHeld, 'blur resets');

// draw
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
let threw = false; try { T.draw(ctx, { w: 844, h: 390 }); T.editMode = true; T.draw(ctx, { w: 844, h: 390 }); T.editMode = false; } catch (e) { threw = e; }
ok(!threw, 'draw ok ' + (threw && threw.stack));

// edit mode
T.editMode = true; T.endFrame();
const jx = T.bx[0], jy = T.by[0];
ev('touchstart', [t(5, jx, jy)]); ev('touchmove', [t(5, jx - 60, jy - 40)]); ev('touchend', [t(5, jx - 60, jy - 40)]);
const o = T.settings.offsets.jump;
ok(o[0] === -60 && o[1] === -40, 'edit offsets ' + o);
ok(!T.jumpHeld && !T.jumpPressed, 'edit not game input');
ok(store.threadbound_controls_v1 && JSON.parse(store.threadbound_controls_v1).offsets.jump[0] === -60, 'persisted');
T.editMode = false; T.endFrame();
T.reset(); ok(T.settings.offsets.jump[0] === 0 && T.bx[0] === jx, 'reset');

// leftHanded
T.settings.leftHanded = true; T.draw(ctx, {});
ok(T.bx[0] < 422 && T.bx[5] > 422, 'leftHanded mirrors');
T.settings.leftHanded = false;

// ui mode
let tapped = 0, rel = 0, drg = 0;
T.uiMode = true; T.hitUI.length = 0; T.hitUI.push({ x: 100, y: 100, w: 50, h: 50, onTap() { tapped++; } });
T.onDrag = () => drg++; T.onRelease = () => rel++;
ev('touchstart', [t(7, 120, 120)]); ok(T.pointer.down && !tapped, 'ui down');
ev('touchend', [t(7, 120, 120)]); ok(tapped === 1 && rel === 1 && drg >= 1 && !T.pointer.down, 'ui tap');
ev('touchstart', [t(8, 300, 300)]); ev('touchend', [t(8, 300, 300)]); ok(tapped === 1, 'miss no tap');
T.draw(ctx, {}); T.uiMode = false;
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
