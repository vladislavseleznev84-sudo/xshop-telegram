// THREADBOUND — recorded music player (composed tracks), layered over the synth engine.
// Tracks live next to the page (audio/*.mp3). If one cannot be loaded/decoded the synth biome music takes over.
// Credits for the CC BY tracks: docs/MUSIC_CREDITS.md and TBMusic.credits (rendered in the in-game credits roll).
const TBMusic = (function () {
  const TRACKS = {
    cave: { url: 'audio/cave.mp3', loop: true }, menu: { url: 'audio/menu.mp3', loop: true }, memory: { url: 'audio/memory.mp3', loop: false },
    forest: { url: 'audio/forest.mp3', loop: true }, // II  Luminous Forest — "Echoes Of Home", Scott Buckley (CC BY 4.0)
    sky: { url: 'audio/sky.mp3', loop: true },       // III Frozen Sky — "Permafrost", Scott Buckley (CC BY 4.0)
    city: { url: 'audio/city.mp3', loop: true },     // IV  City Above the Clouds — "Passage of Time", Scott Buckley (CC BY 4.0)
    source: { url: 'audio/source.mp3', loop: true }, // V   The Source — "Hymn to the Dawn", Scott Buckley (CC BY 4.0)
    finale: { url: 'audio/finale.mp3', loop: true }  // chapter wins, endings, credits — "Amberlight", Scott Buckley (CC BY 4.0)
  };
  const CHAPTER = { 1: 'cave', 2: 'forest', 3: 'sky', 4: 'city', 5: 'source' };
  const MAX_BUF = 3; // decoded tracks kept in memory (a 2-min stereo buffer is ~45 MB on iOS) — least recently used go first
  const buf = {}, loading = {}, voices = {}, used = {}; let lp = null, duckG = null, hostCtx = null, timer = null, level = 1, bright = 0.2, want = null;
  function ext() { const e = TBAudio.ext(); if (!e) return null; if (hostCtx !== e.ctx) { hostCtx = e.ctx; lp = null; duckG = null; for (const k in voices) delete voices[k]; }
    if (!lp) { duckG = e.ctx.createGain(); duckG.gain.value = level; lp = e.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600 + bright * bright * 13000; lp.Q.value = 0.4; duckG.connect(lp); lp.connect(e.bus); }
    return e; }
  function evict(keep) {
    const names = Object.keys(buf).filter((k) => k !== keep && !voices[k]).sort((a, b) => (used[a] || 0) - (used[b] || 0));
    while (Object.keys(buf).length > MAX_BUF && names.length) { const k = names.shift(); delete buf[k]; loading[k] = null; }
  }
  function load(name) {
    used[name] = Date.now();
    if (buf[name]) return Promise.resolve(buf[name]); if (loading[name]) return loading[name]; const e = ext(); if (!e || !TRACKS[name] || TRACKS[name].failed) return Promise.resolve(null);
    loading[name] = fetch(TRACKS[name].url).then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { const c = e.ctx; const p = c.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }))
      .then((b) => { if (!b || !(b.duration > 5)) throw new Error('bad track'); buf[name] = b; evict(name); return b; })
      .catch(() => { loading[name] = null; TRACKS[name].failed = true; return null; });
    return loading[name];
  }
  function startSrc(v, at, fadeIn) {
    const c = hostCtx, src = c.createBufferSource(), g = c.createGain(); src.buffer = v.buf; g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v.vol, at + Math.max(0.05, fadeIn)); src.connect(g); g.connect(duckG); src.start(at);
    const o = { src, g, at, end: at + v.buf.duration }; v.srcs.push(o); return o;
  }
  function tick() {
    const c = hostCtx; if (!c || c.state !== 'running') return; const now = c.currentTime;
    for (const k in voices) { const v = voices[k]; if (!v || v.stopping) continue;
      const last = v.srcs[v.srcs.length - 1];
      if (v.loop && last && last.end - v.xf - now < 1.2 && !v.queued) { // schedule the next lap with an equal-length crossfade
        v.queued = true; const at = last.end - v.xf; startSrc(v, at, v.xf); last.g.gain.setValueAtTime(v.vol, at); last.g.gain.linearRampToValueAtTime(0.0001, last.end); v.nextAt = at; setTimeout(() => { v.queued = false; }, Math.max(100, (at - now) * 1000 + 300)); }
      v.srcs = v.srcs.filter((o) => { if (o.end < now - 0.5) { try { o.src.disconnect(); o.g.disconnect(); } catch (e) {} return false; } return true; });
      if (!v.loop && last && last.end < now - 0.2) delete voices[k];
    }
  }
  function ensureTimer() { if (!timer) timer = setInterval(tick, 300); }
  // a chapter's own track, or 'synth' when it is unavailable (the generative biome score then plays)
  function chapterTrack(ch) { const n = CHAPTER[ch] || 'cave'; return TRACKS[n].failed ? (n === 'cave' ? 'menu' : 'synth') : n; }
  const api = {
    tracks: TRACKS,
    // in-game credits roll lines, worded as the composer asks: "[Track Title] by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au"
    credits: [
      { title: 'Echoes Of Home', author: 'Scott Buckley', license: 'released under CC-BY 4.0 · www.scottbuckley.com.au' },
      { title: 'Permafrost', author: 'Scott Buckley', license: 'released under CC-BY 4.0 · www.scottbuckley.com.au' },
      { title: 'Passage of Time', author: 'Scott Buckley', license: 'released under CC-BY 4.0 · www.scottbuckley.com.au' },
      { title: 'Hymn to the Dawn', author: 'Scott Buckley', license: 'released under CC-BY 4.0 · www.scottbuckley.com.au' },
      { title: 'Amberlight', author: 'Scott Buckley', license: 'released under CC-BY 4.0 · www.scottbuckley.com.au' },
      { title: 'Forgotten Cave · Main Theme · Memories', author: 'original score (ElevenLabs Music)', license: '' }
    ],
    available() { return !!ext() && !TRACKS.cave.failed; },
    failed(name) { return !!(TRACKS[name] && TRACKS[name].failed); },
    chapterTrack,
    // which track belongs to the current screen; called by Game.syncMusic every frame (cheap, no side effects).
    // Returns a track name, 'synth' (generative biome music) or null (game default).
    sceneTrack(s) {
      s = s || {}; const st = s.state, ch = s.chapter || 1, ov = s.ov;
      const fin = TRACKS.finale.failed ? 'menu' : 'finale';
      if (st === 'play' || st === 'pause' || st === 'edit') return chapterTrack(ch);
      if (st === 'win' || st === 'win2') return fin;
      if (st === 'story') {
        if (ov === 'memory') return TRACKS.memory.failed ? chapterTrack(ch) : 'memory';
        if (ov === 'epilogue' || ov === 'credits') return fin;
        return chapterTrack(ch); // in-level cutscenes, small emotes and the final choice keep the chapter's music
      }
      if (st === 'settings' || st === 'help' || st === 'ach' || st === 'chapters') return s.returnTo === 'pause' ? chapterTrack(ch) : 'menu';
      return 'menu';
    },
    preload(names) { names.forEach((n) => load(n)); },
    // play a track; with `only` every other track fades out (crossfade) once the new one is decoded
    play(name, o) {
      o = o || {}; const e = ext(); if (!e) return; const T = TRACKS[name]; if (!T) return;
      if (o.only) want = name;
      load(name).then((b) => {
        const e2 = ext(); if (!e2) return; const c = e2.ctx;
        if (o.only && want !== name) return; // a newer request superseded this one while it was loading
        if (!b) { if (o.only) { this.stopAll(o.fade || 2.5); TBAudio.setSynthMusic(true); } return; } // graceful fallback: synth score
        const f = o.fade == null ? 2.5 : o.fade;
        for (const k in voices) if (k !== name && (o.only || o.exclusive && o.exclusive.indexOf(k) >= 0)) this.stop(k, f * 1.3);
        const cur = voices[name]; if (cur && !cur.stopping) { cur.vol = o.vol == null ? cur.vol : o.vol; return; }
        const v = { name, buf: b, loop: T.loop && o.loop !== false, vol: o.vol == null ? 1 : o.vol, xf: Math.min(6, b.duration * 0.12), srcs: [], stopping: false };
        voices[name] = v; used[name] = Date.now(); const now = c.currentTime + 0.05; startSrc(v, now, f);
        if (!v.loop) { const o2 = v.srcs[0]; const out = Math.min(4, b.duration * 0.15); o2.g.gain.setValueAtTime(v.vol, o2.end - out); o2.g.gain.linearRampToValueAtTime(0.0001, o2.end); }
        ensureTimer(); TBAudio.setSynthMusic(false);
      });
    },
    stop(name, fade) {
      const v = voices[name]; if (!v || v.stopping) return; v.stopping = true; const c = hostCtx; if (!c) return; const now = c.currentTime, f = fade == null ? 2.5 : fade;
      v.srcs.forEach((o) => { try { o.g.gain.cancelScheduledValues(now); o.g.gain.setValueAtTime(Math.max(0.0001, o.g.gain.value), now); o.g.gain.linearRampToValueAtTime(0.0001, now + f); o.src.stop(now + f + 0.1); } catch (e) {} });
      setTimeout(() => { if (voices[name] === v) delete voices[name]; }, (f + 0.3) * 1000);
    },
    stopAll(fade) { want = null; for (const k in voices) this.stop(k, fade); },
    // overall level of everything TBMusic plays (e.g. duck under a story scene)
    duck(x, tc) { level = x; if (duckG && hostCtx) { try { duckG.gain.setTargetAtTime(x, hostCtx.currentTime, tc || 0.6); } catch (e) {} } },
    // 0..1 : how open/bright the sound is (1 = high above the cave, light everywhere)
    setBright(x) { x = Math.max(0, Math.min(1, x)); if (Math.abs(x - bright) < 0.01) return; bright = x; if (lp && hostCtx) { try { lp.frequency.setTargetAtTime(2600 + x * x * 13000, hostCtx.currentTime, 1.2); } catch (e) {} } },
    playing(name) { return !!voices[name] && !voices[name].stopping; },
    current() { for (const k in voices) if (!voices[k].stopping) return k; return null; },
    any() { for (const k in voices) if (!voices[k].stopping) return true; return false; },
    loaded() { return Object.keys(buf); },
    suspendFix() { tick(); },
  };
  return api;
})();
