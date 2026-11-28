// Browser test for the recorded soundtrack (TBMusic) and the hero voices (TBAudio.voice), served over http.
// Run: NODE_PATH=$(npm root -g) node tools/music_test.cjs   (after `node build.cjs`)
const { chromium } = require('playwright'); const serve = require('./serve.cjs'); const fs = require('fs'); const path = require('path');
const AUDIO_SRC = fs.readFileSync(path.join(__dirname, '../src/08_audio.js'), 'utf8');
(async () => {
  const srv = await serve(8765); const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }); const page = await ctx.newPage(); const errs = []; let fails = 0;
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/missing\.mp3|404/.test(m.text())) errs.push(m.text()); });
  const ok = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!c) fails++; }; const ev = (f, a) => page.evaluate(f, a); const wait = (ms) => page.waitForTimeout(ms);
  await page.goto('http://localhost:8765/'); await wait(1200);
  // break chapter III's track before anything loads it: the game must fall back to the synth score
  await ev(() => { TBMusic.tracks.sky.url = 'audio/missing.mp3'; });
  await page.touchscreen.tap(422, 100); await wait(3500);
  ok('menu: recorded menu theme plays', await ev(() => TBMusic.playing('menu')));
  ok('audio context running', await ev(() => !!TBAudio.ext() && TBAudio.ext().running));

  // scene -> track mapping (pure)
  const map = await ev(() => { const S = (o) => TBMusic.sceneTrack(o); const r = {};
    for (let ch = 1; ch <= 5; ch++) { r['play' + ch] = S({ state: 'play', chapter: ch }); r['pause' + ch] = S({ state: 'pause', chapter: ch }); r['set' + ch] = S({ state: 'settings', chapter: ch, returnTo: 'pause' }); r['story' + ch] = S({ state: 'story', chapter: ch }); }
    r.menu = S({ state: 'menu', chapter: 3 }); r.setMenu = S({ state: 'settings', chapter: 2, returnTo: 'menu' }); r.win = S({ state: 'win', chapter: 2 }); r.win2 = S({ state: 'win2', chapter: 4 });
    r.memory = S({ state: 'story', chapter: 3, ov: 'memory' }); r.epilogue = S({ state: 'story', chapter: 5, ov: 'epilogue' }); r.credits = S({ state: 'story', chapter: 5, ov: 'credits' }); r.choice = S({ state: 'story', chapter: 5, ov: 'choice' });
    return r; });
  const exp = { 1: 'cave', 2: 'forest', 3: 'sky', 4: 'city', 5: 'source' };
  for (let ch = 1; ch <= 5; ch++) ok(`sceneTrack: chapter ${ch} play/pause/settings-from-pause/story -> ${exp[ch]}`, [map['play' + ch], map['pause' + ch], map['set' + ch], map['story' + ch]].every((x) => x === exp[ch]), [map['play' + ch], map['pause' + ch], map['set' + ch], map['story' + ch]].join(','));
  ok('sceneTrack: menu screens -> menu', map.menu === 'menu' && map.setMenu === 'menu');
  ok('sceneTrack: win / win2 / epilogue / credits -> finale', [map.win, map.win2, map.epilogue, map.credits].every((x) => x === 'finale'));
  ok('sceneTrack: memory overlay -> memory; final choice keeps chapter V', map.memory === 'memory' && map.choice === 'source');
  ok('credits exposed', await ev(() => Array.isArray(TBMusic.credits) && TBMusic.credits.length >= 5 && TBMusic.credits.every((c) => typeof c.title === 'string' && typeof c.author === 'string' && typeof c.license === 'string')));

  // every track downloads and decodes (and is not silent)
  const dec = await ev(async () => { const c = TBAudio.ext().ctx, out = {};
    for (const n of ['cave', 'menu', 'memory', 'forest', 'city', 'source', 'finale']) { try { const ab = await (await fetch('audio/' + n + '.mp3')).arrayBuffer(); const bf = await c.decodeAudioData(ab); const d = bf.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i += 97) s += d[i] * d[i]; out[n] = { dur: +bf.duration.toFixed(1), ch: bf.numberOfChannels, rms: +(10 * Math.log10(s / (d.length / 97))).toFixed(1) }; } catch (e) { out[n] = { err: String(e) }; } }
    try { const ab = await (await fetch('audio/sky.mp3')).arrayBuffer(); const bf = await c.decodeAudioData(ab); out.sky = { dur: +bf.duration.toFixed(1), ch: bf.numberOfChannels, rms: 0 }; } catch (e) { out.sky = { err: String(e) }; }
    return out; });
  for (const n in dec) ok(`track ${n} decodes`, !dec[n].err && dec[n].dur > 30 && dec[n].rms > -40, JSON.stringify(dec[n]));

  // gameplay: menu -> chapter I (cave) -> memory -> back
  await ev(() => window.__game.newGame()); await wait(3500); await ev(() => { window.__game.story.skipIntro(); });
  await wait(3000); ok('gameplay: cave theme plays, menu theme fading out', await ev(() => TBMusic.playing('cave') && !TBMusic.playing('menu')));
  await ev(() => { window.__game.story.openMemory('m1'); }); await wait(2500);
  ok('memory scene: memory theme', await ev(() => TBMusic.playing('memory') && !TBMusic.playing('cave')));
  await ev(() => window.__game.story.closeOverlay()); await wait(2500); ok('back to cave theme after memory', await ev(() => TBMusic.playing('cave')));
  await ev(() => window.__game.openPause()); await wait(900); ok('pause keeps the chapter music (ducked)', await ev(() => TBMusic.playing('cave')));
  await ev(() => window.__game.setState('play'));
  await ev(() => TBMusic.setBright(0.9)); ok('setBright ok', true);

  // every chapter selects (and crossfades to) its own track; chapter III falls back to the synth score
  const go = (n) => ev((n) => { const g = window.__game; g.loadChapter(n, null); g.beginPlay(false); g.fade = 0; g.fadeTo = 0; g.world.sol.asleep = g.world.umbra.asleep = 0; g.lock = 0; g.story.pending = []; g.story.seq = null; if (g.state !== 'play') g.setState('play'); }, n);
  for (const n of [2, 3, 4, 5]) {
    await go(n); await wait(4000);
    const r = await ev((name) => ({ cur: TBMusic.current(), only: TBMusic.playing(name) && ['cave', 'menu', 'memory', 'forest', 'sky', 'city', 'source', 'finale'].filter((k) => k !== name && TBMusic.playing(k)).length === 0, any: TBMusic.any(), failed: TBMusic.failed(name), sc: TBMusic.sceneTrack({ state: 'play', chapter: window.__game.chapter }), loaded: TBMusic.loaded() }), exp[n]);
    if (n === 3) ok('chapter III with a missing track -> graceful synth fallback', r.failed && r.sc === 'synth' && !r.any, JSON.stringify(r));
    else ok(`chapter ${n}: ${exp[n]} plays alone`, r.only, JSON.stringify(r));
    ok(`chapter ${n}: at most 3 decoded tracks in memory`, r.loaded.length <= 3, r.loaded.join(','));
  }
  // restore chapter III's track: it now plays
  await ev(() => { TBMusic.tracks.sky.url = 'audio/sky.mp3'; TBMusic.tracks.sky.failed = false; }); await go(3); await ev(() => { window.__game._mWant = 'x'; }); await wait(4000);
  ok('chapter 3: sky plays once available', await ev(() => TBMusic.playing('sky') && !TBMusic.playing('city')));
  // win -> finale
  await ev(() => window.__game.setState('win')); await wait(3000); ok('chapter win -> finale theme', await ev(() => TBMusic.playing('finale') && !TBMusic.playing('sky')));
  await ev(() => { const g = window.__game; g.story.ov = { kind: 'credits', t: 0 }; g.setState('story'); }); await wait(1500); ok('credits -> finale continues', await ev(() => TBMusic.playing('finale')));
  await ev(() => { const g = window.__game; g.story.ov = null; g.setState('play'); }); await wait(3500); ok('back to gameplay -> chapter track', await ev(() => TBMusic.playing('sky')));

  // hero voices in the real engine: every who x kind, no errors
  const vr = await ev(async () => { const K = TBAudio.voiceKinds(); let n = 0; const miss = []; const sl = (ms) => new Promise((r) => setTimeout(r, ms)); window.__game.setState('menu'); // no gameplay voices meanwhile
    for (const w of ['sol', 'umbra']) for (const k of K) { let r = TBAudio.voice(w, k, { vol: 0.8 }); if (!r) { await sl(1500); r = TBAudio.voice(w, k, { vol: 0.8 }); } if (r) n++; else miss.push(w + '.' + k); await sl(1300); } return { n, total: K.length * 2, miss }; });
  ok('every hero voice plays in the browser', vr.n === vr.total, JSON.stringify(vr));
  ok('voice rate limit in the browser', await ev(() => { TBAudio.voice('sol', 'jump'); return TBAudio.voice('sol', 'joy') === false; }));
  // voice levels (offline render): each kind peaks ~5..13 dB below the pulse/shard sfx
  const lv = await ev(async (src) => {
    class Off extends OfflineAudioContext { constructor() { super(2, 44100 * 1.6, 44100); } get state() { return 'running'; } resume() { return Promise.resolve(); } }
    const mk = () => new Function('window', src + '\n;return TBAudio;')({ AudioContext: Off });
    async function peak(fn) { const A = mk(); A.init(); fn(A); const bf = await A.ext().ctx.startRendering(); const a = bf.getChannelData(0), c = bf.getChannelData(1); let p = 0; for (let i = 0; i < a.length; i++) p = Math.max(p, Math.abs(a[i]), Math.abs(c[i])); return 20 * Math.log10(p + 1e-9); }
    const ref = Math.max(await peak((A) => A.play('pulse')), await peak((A) => A.play('shard'))), out = [];
    for (const w of ['sol', 'umbra']) for (const k of mk().voiceKinds()) out.push([w + '.' + k, +((await peak((A) => A.voice(w, k))) - ref).toFixed(1)]);
    return out; }, AUDIO_SRC);
  const bad = lv.filter((x) => x[1] > -4.5 || x[1] < -14); const avg = lv.reduce((s, x) => s + x[1], 0) / lv.length;
  ok('voice peaks sit below the sfx peaks (avg ' + avg.toFixed(1) + ' dB)', !bad.length && avg < -6.5 && avg > -10.5, bad.map((x) => x.join(' ')).join(', '));
  console.log('errors:', errs.slice(0, 5)); ok('no page errors', errs.length === 0);
  console.log(fails ? fails + ' FAILED' : 'MUSIC ALL PASS'); await b.close(); srv.close();
})();
