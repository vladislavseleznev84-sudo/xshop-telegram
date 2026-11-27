// THREADBOUND — recorded music player (composed tracks), layered over the synth engine.
// Tracks live next to the page (audio/*.mp3). If they cannot be loaded the synth music simply keeps playing.
const TBMusic = (function () {
  const TRACKS = { cave: { url: 'audio/cave.mp3', loop: true }, menu: { url: 'audio/menu.mp3', loop: true }, memory: { url: 'audio/memory.mp3', loop: false } };
  const buf = {}, loading = {}, voices = {}; let lp = null, duckG = null, hostCtx = null, timer = null, level = 1, wantSynth = true, bright = 0.2;
  function ext() { const e = TBAudio.ext(); if (!e) return null; if (hostCtx !== e.ctx) { hostCtx = e.ctx; lp = null; duckG = null; for (const k in voices) delete voices[k]; }
    if (!lp) { duckG = e.ctx.createGain(); duckG.gain.value = level; lp = e.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.4; duckG.connect(lp); lp.connect(e.bus); }
    return e; }
  function load(name) {
    if (buf[name]) return Promise.resolve(buf[name]); if (loading[name]) return loading[name]; const e = ext(); if (!e || !TRACKS[name]) return Promise.resolve(null);
    loading[name] = fetch(TRACKS[name].url).then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { const c = e.ctx; const p = c.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }))
      .then((b) => { buf[name] = b; return b; }).catch(() => { loading[name] = null; TRACKS[name].failed = true; return null; });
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
        v.queued = true; const at = last.end - v.xf; const nx = startSrc(v, at, v.xf); last.g.gain.setValueAtTime(v.vol, at); last.g.gain.linearRampToValueAtTime(0.0001, last.end); v.nextAt = at; setTimeout(() => { v.queued = false; }, Math.max(100, (at - now) * 1000 + 300)); }
      v.srcs = v.srcs.filter((o) => { if (o.end < now - 0.5) { try { o.src.disconnect(); o.g.disconnect(); } catch (e) {} return false; } return true; });
      if (!v.loop && last && last.end < now - 0.2) delete voices[k];
    }
  }
  function ensureTimer() { if (!timer) timer = setInterval(tick, 300); }
  return {
    available() { return !!ext() && !TRACKS.cave.failed; },
    preload(names) { names.forEach((n) => load(n)); },
    // play a track; others in `exclusive` list fade out
    play(name, o) {
      o = o || {}; const e = ext(); if (!e) return; const T = TRACKS[name]; if (!T) return;
      load(name).then((b) => {
        const e2 = ext(); if (!b || !e2) return; const c = e2.ctx;
        for (const k in voices) if (k !== name && (o.only || o.exclusive && o.exclusive.indexOf(k) >= 0)) this.stop(k, o.fade || 2.5);
        const cur = voices[name]; if (cur && !cur.stopping) { cur.vol = o.vol == null ? cur.vol : o.vol; return; }
        const v = { name, buf: b, loop: T.loop && o.loop !== false, vol: o.vol == null ? 1 : o.vol, xf: Math.min(6, b.duration * 0.12), srcs: [], stopping: false };
        voices[name] = v; const now = c.currentTime + 0.05; startSrc(v, now, o.fade == null ? 2.5 : o.fade);
        if (!v.loop) { const o2 = v.srcs[0]; const out = Math.min(4, b.duration * 0.15); o2.g.gain.setValueAtTime(v.vol, o2.end - out); o2.g.gain.linearRampToValueAtTime(0.0001, o2.end); }
        ensureTimer(); TBAudio.setSynthMusic(false);
      });
    },
    stop(name, fade) {
      const v = voices[name]; if (!v || v.stopping) return; v.stopping = true; const c = hostCtx; if (!c) return; const now = c.currentTime, f = fade == null ? 2.5 : fade;
      v.srcs.forEach((o) => { try { o.g.gain.cancelScheduledValues(now); o.g.gain.setValueAtTime(Math.max(0.0001, o.g.gain.value), now); o.g.gain.linearRampToValueAtTime(0.0001, now + f); o.src.stop(now + f + 0.1); } catch (e) {} });
      setTimeout(() => { if (voices[name] === v) delete voices[name]; }, (f + 0.3) * 1000);
    },
    stopAll(fade) { for (const k in voices) this.stop(k, fade); },
    // overall level of everything TBMusic plays (e.g. duck under a story scene)
    duck(x, tc) { level = x; if (duckG && hostCtx) { try { duckG.gain.setTargetAtTime(x, hostCtx.currentTime, tc || 0.6); } catch (e) {} } },
    // 0..1 : how open/bright the sound is (1 = high above the cave, light everywhere)
    setBright(x) { x = Math.max(0, Math.min(1, x)); if (Math.abs(x - bright) < 0.01) return; bright = x; if (lp && hostCtx) { try { lp.frequency.setTargetAtTime(2600 + x * x * 13000, hostCtx.currentTime, 1.2); } catch (e) {} } },
    playing(name) { return !!voices[name] && !voices[name].stopping; },
    any() { for (const k in voices) if (!voices[k].stopping) return true; return false; },
    suspendFix() { tick(); },
  };
})();
