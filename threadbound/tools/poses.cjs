// Contact sheet of hero poses → /tmp/poses.png
const { chromium } = require('playwright'); const serve = require('./serve.cjs'); const fs = require('fs');
(async () => { const srv = await serve(8775); const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:8775/'); await page.waitForTimeout(1500);
  const url = await page.evaluate(() => {
    const g = window.__game; const amb = ['teeter', 'push', 'strain', 'lookaround', 'yawn', 'sit', 'lean', 'shiver', 'scared', 'lookup']; const emo = ['joy', 'worry', 'hug', 'wave', 'laugh', 'dizzy', 'ready', 'look'];
    const all = [['idle', null, null]].concat(amb.map((k) => [k, k, null])).concat(emo.map((k) => [k, null, k]));
    const S = 6, cw = 22, ch = 24, cols = 9, rows = Math.ceil(all.length * 2 / cols); const cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = rows * ch; const x = cv.getContext('2d'); x.fillStyle = '#2a1c3a'; x.fillRect(0, 0, cv.width, cv.height);
    let i = 0; for (const [name, a, e] of all) for (const id of ['sol', 'umbra']) { const c = { id, face: 1, vx: 0, vy: 0, amb: a, emoteKind: e, animT: 5, anim: 'idle', ground: true, x: 0, y: 0, w: 8, h: 11, impact: 0, dead: 0 }; const o = { id: id === 'sol' ? 'umbra' : 'sol', x: 10, y: 0, w: 8, h: 11 };
      let pose = { sx: 1, sy: 1, foot: [0, 0, 0, 0], eyes: 'open', bob: 0, armL: -1, armR: -1, vx: 0 }; if (e) pose = g.emotePose(c, pose, 1.3); else if (a) pose = g.ambPose(c, pose, 1.3, o);
      const cx = (i % cols) * cw + cw / 2, cy = Math.floor(i / cols) * ch + ch - 3; drawCreature(x, id, cx, cy, 1, pose, 1.3); i++; }
    const big = document.createElement('canvas'); big.width = cv.width * S; big.height = cv.height * S; const bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(cv, 0, 0, big.width, big.height); return [big.toDataURL('image/png'), all.map((a) => a[0])];
  });
  fs.writeFileSync('/tmp/poses.png', Buffer.from(url[0].split(',')[1], 'base64')); console.log(url[1].join(' ')); console.log('errors', errs); await b.close(); srv.close(); })();
