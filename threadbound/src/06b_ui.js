// THREADBOUND — HUD, menus, settings (Canvas2D on the overlay canvas, CSS pixels)
const UIF = '"Trebuchet MS","Avenir Next","Segoe UI",system-ui,sans-serif';
function rr(h, x, y, w, hh, r) { h.beginPath(); h.moveTo(x + r, y); h.arcTo(x + w, y, x + w, y + hh, r); h.arcTo(x + w, y + hh, x, y + hh, r); h.arcTo(x, y + hh, x, y, r); h.arcTo(x, y, x + w, y, r); h.closePath(); }
Object.assign(Game.prototype, {
  T(str, x, y, size, col, align, weight, shadow) {
    const h = this.hctx; h.font = `${weight || 700} ${size}px ${UIF}`; h.textAlign = align || 'left'; h.textBaseline = 'middle';
    if (shadow !== false) { h.fillStyle = 'rgba(8,2,16,0.75)'; h.fillText(str, x + 1, y + 1.5); }
    h.fillStyle = col || '#fff'; h.fillText(str, x, y);
  },
  btn(label, x, y, w, hh, fn, opt) {
    opt = opt || {}; const h = this.hctx, p = TBInput.pointer;
    const inside = p.down && p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + hh;
    rr(h, x, y, w, hh, hh * 0.3); h.fillStyle = inside ? 'rgba(255,214,130,0.35)' : (opt.fill || 'rgba(24,12,40,0.78)'); h.fill();
    h.lineWidth = 2; h.strokeStyle = opt.stroke || (inside ? '#ffe9a0' : 'rgba(255,214,150,0.55)'); h.stroke();
    this.T(label, x + w / 2, y + hh / 2 + 1, opt.size || Math.min(20, hh * 0.42), opt.col || '#fff4dc', 'center');
    if (!opt.noHit) TBInput.hitUI.push({ x, y, w, h: hh, onTap: () => { if (typeof TBAudio !== 'undefined') TBAudio.play(opt.snd || 'ui_ok'); fn(); } });
  },
  slider(label, x, y, w, val, min, max, fn, fmt) {
    const h = this.hctx; const k = clamp((val - min) / (max - min), 0, 1);
    this.T(label, x, y - 10, 14, '#e8d8ff', 'left', 600); this.T(fmt ? fmt(val) : Math.round(k * 100) + '%', x + w, y - 10, 14, '#ffd98a', 'right', 700);
    rr(h, x, y, w, 8, 4); h.fillStyle = 'rgba(255,255,255,0.14)'; h.fill();
    rr(h, x, y, Math.max(8, w * k), 8, 4); h.fillStyle = '#ffc45a'; h.fill();
    h.beginPath(); h.arc(x + w * k, y + 4, 11, 0, 6.283); h.fillStyle = '#fff4dc'; h.fill(); h.lineWidth = 2; h.strokeStyle = '#c0762a'; h.stroke();
    this.sliders.push({ x: x - 14, y: y - 18, w: w + 28, h: 44, x0: x, w0: w, min, max, fn });
  },
  toggle(label, x, y, w, on, fn) {
    const h = this.hctx; this.T(label, x, y + 12, 14, '#e8d8ff', 'left', 600);
    const bx = x + w - 52; rr(h, bx, y, 52, 24, 12); h.fillStyle = on ? '#ffc45a' : 'rgba(255,255,255,0.18)'; h.fill();
    h.beginPath(); h.arc(on ? bx + 40 : bx + 12, y + 12, 9, 0, 6.283); h.fillStyle = '#fff4dc'; h.fill();
    TBInput.hitUI.push({ x, y: y - 6, w, h: 36, onTap: () => { TBAudio.play('ui'); fn(!on); } });
  },
  panel(x, y, w, hh, title) {
    const h = this.hctx; rr(h, x, y, w, hh, 18); h.fillStyle = 'rgba(14,6,26,0.86)'; h.fill(); h.lineWidth = 2; h.strokeStyle = 'rgba(255,214,150,0.4)'; h.stroke();
    if (title) this.T(title, x + w / 2, y + 26, 20, '#ffe3a6', 'center');
  },
  drawHUD() {
    const h = this.hctx, W = this.iw, H = this.ih; h.setTransform(this.hdpr || this.dpr, 0, 0, this.hdpr || this.dpr, 0, 0); h.clearRect(0, 0, W, H);
    this.sliders = [];
    if (this.state === 'play' || this.state === 'win' || this.state === 'story') TBInput.hitUI = []; else TBInput.hitUI = [];
    TBInput.onDrag = (x, y) => this.onDrag(x, y); TBInput.onRelease = () => { if (this.dragSlider) { this.saveSettings(); TBInput.save(); } this.dragSlider = null; };
    const s = this.state;
    if (s === 'play' || s === 'win' || s === 'story' || s === 'edit') this.drawPlayHUD(h, W, H);
    if (s === 'menu') this.drawMenu(h, W, H);
    if (s === 'pause') this.drawPause(h, W, H);
    if (s === 'settings') this.drawSettings(h, W, H);
    if (s === 'ach') this.drawAch(h, W, H);
    if (s === 'help') this.drawHelp(h, W, H);
    if (s === 'chapters') this.drawChapters(h, W, H);
    if (s === 'album') this.drawAlbum(h, W, H);
    if (s === 'cosm') this.drawCosm(h, W, H);
    if (s === 'win2') this.drawWin2(h, W, H);
    if (s === 'story' && this.story) this.story.drawOverlay(h, W, H);
    if (this.story && s !== 'story') this.story.drawCards(h, W, H);
    if (this.settings.fps) this.T(this.fps + ' fps', W - 10, H - 10, 12, '#9f9', 'right');
    if (this.portrait) { h.fillStyle = 'rgba(8,3,16,0.96)'; h.fillRect(0, 0, W, H); this.T('Поверни телефон горизонтально', W / 2, H / 2, 20, '#ffe3a6', 'center'); h.save(); h.translate(W / 2, H / 2 - 60); h.rotate(Math.sin(this.t * 2) * 0.4 - 0.4); rr(h, -28, -16, 56, 32, 6); h.strokeStyle = '#ffe3a6'; h.lineWidth = 3; h.stroke(); h.restore(); }
  },
  onDrag(x, y) {
    if (!this.dragSlider) { for (const s of this.sliders) if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) { this.dragSlider = s; break; } }
    const s = this.dragSlider; if (!s) return; const k = clamp((x - s.x0) / s.w0, 0, 1); s.fn(lerp(s.min, s.max, k));
  },
  drawPlayHUD(h, W, H) {
    const w = this.world, u = clamp(H / 390, 0.8, 1.25);
    if (this.state === 'win') { for (const sb of this.subs) { const a = clamp(Math.min(sb.t / 0.6, (sb.dur - sb.t) / 0.8), 0, 1); h.globalAlpha = a; this.T(sb.text, W / 2, H * 0.3, 20 * u, '#fff2d6', 'center', 600); h.globalAlpha = 1; } for (const b of this.bubbles) this.drawBubble(h, b, u); return; }
    if (this.state !== 'edit') {
      // altitude pill
      const row = w.cy(w.a) / TS, m = Math.max(0, Math.round(((this.level.startRow || START_ROW) - row) * M_PER_TILE));
      const sl = (this.safe && this.safe.l) || 0; h.save(); h.translate(sl, 0);
      rr(h, 14, 12, 118 * u, 34 * u, 12 * u); h.fillStyle = 'rgba(30,20,70,0.62)'; h.fill(); h.lineWidth = 2; h.strokeStyle = 'rgba(150,130,255,0.55)'; h.stroke();
      h.fillStyle = '#c7b6ff'; h.beginPath(); h.moveTo(26, 38 * u); h.lineTo(36, 20 * u); h.lineTo(46, 38 * u); h.closePath(); h.fill(); h.fillStyle = '#fff'; h.beginPath(); h.moveTo(33, 25 * u); h.lineTo(36, 20 * u); h.lineTo(39, 25 * u); h.closePath(); h.fill();
      const txt = m + 'm'; h.font = `800 ${24 * u}px ${UIF}`; h.textAlign = 'left'; h.textBaseline = 'middle';
      h.fillStyle = 'rgba(255,90,160,0.8)'; h.fillText(txt, 58 + 1.5, 30 * u + 1); h.fillStyle = 'rgba(80,220,255,0.8)'; h.fillText(txt, 58 - 1.5, 30 * u); h.fillStyle = '#fff'; h.fillText(txt, 58, 29 * u); h.restore();
      { const lv = this.level, sr = lv.startRow || START_ROW, er = lv.exitRow || 10, pr = clamp((sr - row) / Math.max(1, sr - er), 0, 1); const bwp = 118 * u; rr(h, 14, 12 + 34 * u + 5, bwp, 5, 2.5); h.fillStyle = 'rgba(255,255,255,0.14)'; h.fill(); rr(h, 14, 12 + 34 * u + 5, Math.max(5, bwp * pr), 5, 2.5); h.fillStyle = pr > 0.85 ? '#ffe9a0' : '#b9a0ff'; h.fill(); }
      // link indicator
      const cx = W / 2, cy = 30 * u, sp = 46 * u; const act = w.active;
      const tens = w.tension;
      h.lineWidth = 2 + tens * 3; const g = h.createLinearGradient(cx - sp, 0, cx + sp, 0); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, tens > 0.8 ? '#ff7a8a' : '#9a63ff'); h.strokeStyle = g; h.globalAlpha = 0.9;
      h.beginPath(); h.moveTo(cx - sp, cy); h.quadraticCurveTo(cx, cy + (1 - tens) * 10 * u, cx + sp, cy); h.stroke(); h.globalAlpha = 1;
      for (let i = 0; i < 2; i++) { const x = cx + (i ? sp : -sp), id = i ? 'umbra' : 'sol'; const on = (act === i); const r = (on ? 15 : 12) * u;
        h.beginPath(); h.arc(x, cy, r + 3, 0, 6.283); h.fillStyle = on ? (i ? 'rgba(160,120,255,0.55)' : 'rgba(255,225,130,0.6)') : 'rgba(0,0,0,0.35)'; h.fill();
        h.beginPath(); h.arc(x, cy, r, 0, 6.283); h.fillStyle = id === 'sol' ? '#f7e7c6' : '#303a8a'; h.fill(); h.lineWidth = 2; h.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.35)'; h.stroke();
        h.fillStyle = id === 'sol' ? '#2a1a33' : '#b8f6ff'; h.fillRect(x - 5 * u, cy - 2 * u, 3 * u, 5 * u); h.fillRect(x + 2 * u, cy - 2 * u, 3 * u, 5 * u);
        h.fillStyle = id === 'sol' ? '#ffd23f' : '#9a63ff'; h.fillRect(x - 1.5 * u, cy - r - 5 * u, 3 * u, 6 * u);
      }
      if (!w.follow) this.T('ждёт', cx + sp * (act === 0 ? 1 : -1), cy + 26 * u, 12, '#ffe3a6', 'center', 700);
      // shards
      const pr = TBInput.pauseR || 24; const sx = (TBInput.pauseX || W - 40) - pr - 14;
      this.T(w.shardsGot.size + ' / ' + w.shards.length, sx, 30 * u, 16 * u, '#ffe9a0', 'right', 800);
      h.fillStyle = '#ffd23f'; const dx = sx - h.measureText(w.shardsGot.size + ' / ' + w.shards.length).width - 14; h.beginPath(); h.moveTo(dx, 30 * u - 7); h.lineTo(dx + 5, 30 * u); h.lineTo(dx, 30 * u + 7); h.lineTo(dx - 5, 30 * u); h.closePath(); h.fill();
      // toasts
      let ty = 74 * u; const tcx = (sl || 0) + 14 + 92; for (const t of this.toasts.slice(-2)) { const a = clamp(Math.min(t.t / 0.25, (t.dur - t.t) / 0.4), 0, 1); h.globalAlpha = a; const wd = 184; rr(h, tcx - wd / 2, ty - 16 * u + (1 - a) * -8, wd, (t.small ? 34 : 46) * u, 12); h.fillStyle = 'rgba(20,10,40,0.82)'; h.fill(); h.strokeStyle = 'rgba(255,214,150,0.5)'; h.lineWidth = 1.5; h.stroke();
        this.T(t.title, tcx, ty - 2 * u + (1 - a) * -8, 13 * u, '#ffd98a', 'center'); if (t.text) this.T(t.text, tcx, ty + 16 * u + (1 - a) * -8, 15 * u, '#fff', 'center', 800); ty += (t.small ? 40 : 54) * u; h.globalAlpha = 1; }
      // ability cooldown arc
      if (TBInput.touchMode && TBInput.br) { const bx = TBInput.bx[2], by = TBInput.by[2], br = TBInput.br[2]; const a = w.a; if (a.abilCD > 0) { const k = a.abilCD / (a.id === 'sol' ? 1.2 : 3.2); h.beginPath(); h.arc(bx, by, br + 3, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); h.lineWidth = 4; h.strokeStyle = 'rgba(255,255,255,0.7)'; h.stroke(); } }
      // hint
      const hv = this.hintOv; const hintTxt = hv ? null : (w.hint || this.helpHint); if (hintTxt && this.state === 'play') { const txt = hintTxt; h.font = `600 ${15 * u}px ${UIF}`; const maxW = Math.min(W * 0.5, 470); const lines = this.wrap(h, txt, maxW - 28); const bh = lines.length * 20 * u + 16; const by = 62 * u; if (this._hintTxt !== txt) { this._hintTxt = txt; this._hintA = 0; } this._hintA = Math.min(1, (this._hintA || 0) + 0.06); h.globalAlpha = this._hintA;
        rr(h, W / 2 - maxW / 2, by, maxW, bh, 12); h.fillStyle = 'rgba(16,8,30,0.8)'; h.fill(); h.lineWidth = 1.5; h.strokeStyle = 'rgba(255,214,150,0.45)'; h.stroke(); lines.forEach((l, i) => this.T(l, W / 2, by + 16 * u + i * 20 * u, 15 * u, '#ffeccc', 'center', 600)); h.globalAlpha = 1; } else this._hintTxt = null;
      if (hv && this.state === 'play') this.drawHintOverlay(h, W, H, u, hv);
      // subtitles
      for (const sb of this.subs) { const a = clamp(Math.min(sb.t / 0.6, (sb.dur - sb.t) / 0.8), 0, 1); h.globalAlpha = a; this.T(sb.text, W / 2, H * 0.36, 20 * u, sb.col || '#fff2d6', 'center', 600); h.globalAlpha = 1; }
      // bubbles
      for (const b of this.bubbles) this.drawBubble(h, b, u);
    }
    // on-screen controls
    if (this.state === 'play' || this.state === 'edit') TBInput.draw(h, { w: W, h: H });
    if (this.state === 'edit') {
      rr(h, W / 2 - 200, 10, 400, 70, 14); h.fillStyle = 'rgba(14,6,26,0.9)'; h.fill();
      this.T('Перетащи кнопки пальцем, куда удобно', W / 2, 28, 16, '#ffe3a6', 'center');
      const rects = { done: { x: W / 2 - 150, y: 40, w: 140, h: 34 }, reset: { x: W / 2 + 10, y: 40, w: 140, h: 34 } };
      this.btn('Готово', rects.done.x, rects.done.y, rects.done.w, rects.done.h, () => {}, { noHit: true, size: 16 }); this.btn('Сбросить', rects.reset.x, rects.reset.y, rects.reset.w, rects.reset.h, () => {}, { noHit: true, size: 16 });
      if (this.inpF && this.inpF.anyTapPressed) { this.inpF.anyTapPressed = false; const p = TBInput.pointer; const inR = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; if (inR(rects.done)) { TBInput.save(); this.setState('settings'); TBInput.forceShow = false; } else if (inR(rects.reset)) { TBInput.reset(); } }
    }
  },
  drawHintOverlay(h, W, H, u, hv) {
    const w = this.world, age = this.t - hv.t0, a = clamp(Math.min(age / 0.25, (hv.until - this.t) / 0.6), 0, 1); h.globalAlpha = a;
    const act = w.a.id, who = hv.who, wrongHero = hv.tier >= 2 && who && act !== who;
    const wn = who === 'umbra' ? 'Умбру' : 'Соль'; let txt = hv.text; if (who && act !== who) txt = `Смени героя на ${wn} (кнопка ⇄). ` + txt; else if (who && hv.tier >= 3) txt = `Играй за ${wn}. ` + txt;
    h.font = `600 ${15 * u}px ${UIF}`; const maxW = Math.min(W * 0.5, 450), lines = this.wrap(h, txt, maxW - 64), bh = lines.length * 20 * u + 34 * u, bx = W / 2 - maxW / 2 - 10, by = H - bh - 14 * u;
    rr(h, bx, by, maxW, bh, 14); h.fillStyle = 'rgba(40,26,6,0.9)'; h.fill(); h.lineWidth = 2; h.strokeStyle = '#ffd76a'; h.stroke();
    // bulb + tier dots
    h.fillStyle = '#ffe9a0'; h.beginPath(); h.arc(bx + 26, by + 22 * u, 9 * u, 0, 6.283); h.fill(); h.fillRect(bx + 22, by + 30 * u, 8, 4); h.fillRect(bx + 23, by + 35 * u, 6, 2);
    for (let i = 1; i <= 3; i++) { h.beginPath(); h.arc(bx + 18 + i * 9, by + bh - 12 * u, 3, 0, 6.283); h.fillStyle = i <= hv.tier ? '#ffd76a' : 'rgba(255,255,255,0.25)'; h.fill(); }
    this.T(hv.tier < 3 ? 'нажми лампочку ещё раз — точнее' : 'самая точная подсказка', bx + maxW - 14, by + bh - 12 * u, 11 * u, 'rgba(255,225,160,0.75)', 'right', 500);
    lines.forEach((l, i) => this.T(l, bx + 50, by + 18 * u + i * 20 * u, 15 * u, '#fff0cc', 'left', 600));
    // pointer to the target (from level 2 of the hint on)
    if (hv.tier >= 2 && hv.target) {
      const tp = this.w2s(hv.target[0] * TS + 8, hv.target[1] * TS + 8), m = 56, pul = 0.5 + 0.5 * Math.sin(this.t * 5);
      const inside = tp.x > m && tp.x < W - m && tp.y > m + 20 && tp.y < by - 20;
      h.strokeStyle = '#ffd76a'; h.fillStyle = '#ffd76a';
      if (inside) { h.lineWidth = 3; h.beginPath(); h.arc(tp.x, tp.y, 20 + 6 * pul, 0, 6.283); h.stroke(); h.globalAlpha = a * 0.25; h.beginPath(); h.arc(tp.x, tp.y, 14, 0, 6.283); h.fill(); h.globalAlpha = a; const ay = tp.y - 40 - 6 * pul; h.beginPath(); h.moveTo(tp.x, ay + 14); h.lineTo(tp.x - 10, ay); h.lineTo(tp.x + 10, ay); h.closePath(); h.fill(); }
      else { const cx = W / 2, cy = H / 2, dx = tp.x - cx, dy = tp.y - cy, k = Math.min((W / 2 - 46) / (Math.abs(dx) || 1), (H / 2 - 46) / (Math.abs(dy) || 1)), px = cx + dx * k, py = cy + dy * k, ang = Math.atan2(dy, dx); h.save(); h.translate(px, py); h.rotate(ang); h.beginPath(); h.moveTo(16 + 4 * pul, 0); h.lineTo(-10, -12); h.lineTo(-4, 0); h.lineTo(-10, 12); h.closePath(); h.fill(); h.restore(); const meters = Math.round(Math.hypot(hv.target[0] * TS + 8 - w.cx(w.a), hv.target[1] * TS + 8 - w.cy(w.a)) / TS * 0.9); this.T(meters + ' м', px - Math.cos(ang) * 30, py - Math.sin(ang) * 30, 13, '#ffe9a0', 'center', 700); }
    }
    // tier 3: point at the swap button when the other hero is needed
    if (wrongHero && TBInput.touchMode && TBInput.br) { const bx2 = TBInput.bx[3], by2 = TBInput.by[3], br = TBInput.br[3], pu = 0.5 + 0.5 * Math.sin(this.t * 6); h.lineWidth = 3; h.strokeStyle = '#ffd76a'; h.beginPath(); h.arc(bx2, by2, br + 5 + 5 * pu, 0, 6.283); h.stroke(); }
    h.globalAlpha = 1;
  },
  wrap(h, text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (h.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; } if (cur) lines.push(cur); return lines; },
  drawBubble(h, b, u) {
    const c = this.world[b.who]; if (!c) return; const p = this.w2s(c.x + c.w / 2, c.y - 12);
    const a = clamp(Math.min(b.t / 0.2, (b.dur - b.t) / 0.3), 0, 1); const y = p.y - 6 - (1 - a) * 6 - Math.sin(b.t * 5) * 1.5; const x = p.x + (b.who === 'sol' ? -4 : 4); const s = 15 * u;
    h.globalAlpha = a; rr(h, x - s, y - s * 1.9, s * 2, s * 1.8, s * 0.6); h.fillStyle = 'rgba(255,248,235,0.96)'; h.fill();
    h.beginPath(); h.moveTo(x - 4, y - s * 0.15); h.lineTo(x + 2, y + 5); h.lineTo(x + 4, y - s * 0.15); h.closePath(); h.fill();
    const cy = y - s * 1.0; h.fillStyle = '#3a2447'; h.strokeStyle = '#3a2447'; h.lineWidth = 2.2;
    switch (b.icon) {
      case '!': h.fillRect(x - 1.5, cy - 7, 3, 9); h.fillRect(x - 1.5, cy + 4, 3, 3); break;
      case '?': h.font = `800 ${s * 1.3}px ${UIF}`; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText('?', x, cy + 1); break;
      case 'heart': h.fillStyle = '#e8456a'; h.beginPath(); h.moveTo(x, cy + 7); h.bezierCurveTo(x - 12, cy - 2, x - 5, cy - 10, x, cy - 3); h.bezierCurveTo(x + 5, cy - 10, x + 12, cy - 2, x, cy + 7); h.fill(); break;
      case 'spark': h.fillStyle = '#e0a020'; h.beginPath(); h.moveTo(x, cy - 8); h.lineTo(x + 2.5, cy - 2.5); h.lineTo(x + 8, cy); h.lineTo(x + 2.5, cy + 2.5); h.lineTo(x, cy + 8); h.lineTo(x - 2.5, cy + 2.5); h.lineTo(x - 8, cy); h.lineTo(x - 2.5, cy - 2.5); h.closePath(); h.fill(); break;
      case 'dots': for (let i = -1; i <= 1; i++) { h.beginPath(); h.arc(x + i * 6, cy + 2, 2.2 + (Math.floor(b.t * 4) % 3 === i + 1 ? 1 : 0), 0, 6.283); h.fill(); } break;
      case 'sweat': h.fillStyle = '#4a9ad8'; h.beginPath(); h.moveTo(x, cy - 8); h.quadraticCurveTo(x + 8, cy + 2, x, cy + 8); h.quadraticCurveTo(x - 8, cy + 2, x, cy - 8); h.fill(); break;
      case 'note': h.fillStyle = '#6a4ad0'; h.beginPath(); h.arc(x - 2, cy + 5, 3.5, 0, 6.283); h.fill(); h.fillRect(x + 0.5, cy - 8, 2, 13); h.fillRect(x + 0.5, cy - 8, 7, 3); break;
      case 'up': h.beginPath(); h.moveTo(x, cy - 8); h.lineTo(x + 7, cy + 2); h.lineTo(x + 2.5, cy + 2); h.lineTo(x + 2.5, cy + 8); h.lineTo(x - 2.5, cy + 8); h.lineTo(x - 2.5, cy + 2); h.lineTo(x - 7, cy + 2); h.closePath(); h.fill(); break;
    }
    h.globalAlpha = 1;
  },
  // ───────── menus ─────────
  drawMenu(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.3); h.fillStyle = 'rgba(6,2,12,0.28)'; h.fillRect(0, 0, W, H);
    const cx = W / 2; const tY = H * 0.2;
    h.save(); h.font = `900 ${58 * u}px ${UIF}`; h.textAlign = 'center'; h.textBaseline = 'middle';
    const title = 'THREADBOUND'; const g = h.createLinearGradient(cx - 200 * u, 0, cx + 200 * u, 0); g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.5, '#ffb45a'); g.addColorStop(1, '#b08aff');
    h.shadowColor = 'rgba(255,170,80,0.65)'; h.shadowBlur = 24 * u; h.fillStyle = g; h.fillText(title, cx, tY); h.shadowBlur = 0; h.restore();
    this.T('Нить между нами', cx, tY + 40 * u, 17 * u, '#e8d8ff', 'center', 500);
    const bw = 250 * u, bh = 34 * u, gap = 6 * u; let y = H * 0.335; const x = cx - bw / 2;
    if (this.hasSave) { this.btn('Продолжить', x, y, bw, bh, () => this.beginContinue(), { size: 19 * u, stroke: '#ffe9a0' }); y += bh + gap; }
    this.btn('Новая игра', x, y, bw, bh, () => this.beginNew(), { size: 19 * u }); y += bh + gap;
    this.btn('Главы', x, y, bw, bh, () => { this.returnTo = 'menu'; this.setState('chapters'); }, { size: 19 * u }); y += bh + gap;
    const hw = (bw - gap) / 2, sm = { size: 15 * u, fill: 'rgba(24,12,40,0.62)' };
    this.btn('Альбом', x, y, hw, bh, () => { this.returnTo = 'menu'; this.setState('album'); }, sm); this.btn('Наряды', x + hw + gap, y, hw, bh, () => { this.returnTo = 'menu'; this.setState('cosm'); }, sm); y += bh + gap;
    this.btn('Достижения', x, y, hw, bh, () => { this.returnTo = 'menu'; this.setState('ach'); }, sm); this.btn('Настройки', x + hw + gap, y, hw, bh, () => { this.returnTo = 'menu'; this.setState('settings'); }, sm);
    this.T('Глава I · Забытая шахта', cx, H - 18, 12, 'rgba(232,216,255,0.6)', 'center', 500);
    this.btn('Как играть', W - 150 - ((this.safe && this.safe.r) || 0) - 16, H - 52, 150, 36, () => { this.returnTo = 'menu'; this.setState('help'); }, { size: 15, fill: 'rgba(24,12,40,0.55)' });
    if (this.fade > 0.99 && !this._menuInit) this._menuInit = true;
  },
  beginNew() { this.fadeTo = 1; this.fadeSpeed = 3; this._pend = () => this.newGame(); this._pendT = 0.35; },
  beginContinue() { this.fadeTo = 1; this.fadeSpeed = 3; this._pend = () => this.continueGame(); this._pendT = 0.35; },
  drawPause(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.3); h.fillStyle = 'rgba(6,2,12,0.62)'; h.fillRect(0, 0, W, H);
    const bw = 260 * u, bh = 42 * u, x = W / 2 - bw / 2; let y = H * 0.22;
    this.T('ПАУЗА', W / 2, y - 20, 30 * u, '#ffe3a6', 'center', 800);
    this.btn('Продолжить', x, y, bw, bh, () => { this.setState('play'); }, { size: 19 * u }); y += bh + 10 * u;
    this.btn('С контрольной точки', x, y, bw, bh, () => this.restartCheckpoint(), { size: 18 * u }); y += bh + 10 * u;
    this.btn('Настройки', x, y, bw, bh, () => { this.returnTo = 'pause'; this.setState('settings'); }, { size: 19 * u }); y += bh + 10 * u;
    this.btn('В главное меню', x, y, bw, bh, () => this.toMenu(), { size: 19 * u });
    this.btn('Как играть', W - 150 - ((this.safe && this.safe.r) || 0) - 16, H - 52, 150, 36, () => { this.returnTo = 'pause'; this.setState('help'); }, { size: 15, fill: 'rgba(24,12,40,0.55)' });
    const w = this.world; this.T(`Осколки ${w.shardsGot.size}/${w.shards.length} · Воспоминания ${w.relicsGot.size}/${w.relics.length} · Падения ${w.deaths}`, W / 2, H - 22, 13, '#d8c8ff', 'center', 500);
  },
  drawSettings(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.25); h.fillStyle = 'rgba(6,2,12,0.7)'; h.fillRect(0, 0, W, H);
    const pw = Math.min(W - 30, 700), ph = Math.min(H - 20, 350 * u + 30), px = (W - pw) / 2, py = (H - ph) / 2;
    this.panel(px, py, pw, ph, 'Настройки'); const colW = (pw - 90) / 2; const lx = px + 30, rx = px + 60 + colW;
    let y = py + 96 * u; this.T('ЗВУК', lx, py + 54 * u, 13, '#9f8ad8', 'left', 800);
    const S = this.settings;
    this.slider('Общая громкость', lx, y, colW, S.master, 0, 1, (v) => { S.master = v; this.applyVolumes(); }); y += 50 * u;
    this.slider('Музыка', lx, y, colW, S.music, 0, 1, (v) => { S.music = v; this.applyVolumes(); }); y += 48 * u;
    this.slider('Эффекты', lx, y, colW, S.sfx, 0, 1, (v) => { S.sfx = v; this.applyVolumes(); }); y += 40 * u;
    this.toggle('Динамические тени', lx, y, colW, S.shadows !== false, (v) => { S.shadows = v; this.saveSettings(); }); y += 36 * u;
    this.toggle('Показывать FPS', lx, y, colW, S.fps, (v) => { S.fps = v; this.saveSettings(); });
    y = py + 96 * u; this.T('УПРАВЛЕНИЕ', rx, py + 54 * u, 13, '#9f8ad8', 'left', 800);
    const cs = TBInput.settings;
    this.slider('Размер кнопок', rx, y, colW, cs.scale, 0.6, 1.6, (v) => { cs.scale = v; TBInput._layout && TBInput._layout(); }, (v) => Math.round(v * 100) + '%'); y += 48 * u;
    this.slider('Прозрачность', rx, y, colW, cs.opacity, 0.2, 1, (v) => { cs.opacity = v; }); y += 40 * u;
    this.toggle('Режим левши', rx, y, colW, cs.leftHanded, (v) => { cs.leftHanded = v; TBInput.save(); TBInput._layout && TBInput._layout(); }); y += 40 * u;
    this.btn('Расположить кнопки', rx, y, colW, 36 * u, () => { TBInput.forceShow = true; TBInput.touchMode = true; this.setState('edit'); TBInput.editMode = true; TBInput.uiMode = false; }, { size: 15 });
    this.btn('Назад', px + pw / 2 - 90, py + ph - 52 * u, 180, 40 * u, () => { this.saveSettings(); TBInput.save(); this.setState(this.returnTo || 'menu'); }, { size: 18 });
    this.T('Совет: держи телефон горизонтально. Звук включится после первого касания экрана.', px + pw / 2, py + ph - 70 * u, 12, 'rgba(232,216,255,0.55)', 'center', 500);
    if (document.fullscreenEnabled && !document.fullscreenElement) this.btn('Полный экран', lx, py + ph - 52 * u, 150, 36 * u, () => { try { document.documentElement.requestFullscreen(); } catch (e) {} }, { size: 13, fill: 'rgba(24,12,40,0.5)' });
  },
  drawAch(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.25); h.fillStyle = 'rgba(6,2,12,0.75)'; h.fillRect(0, 0, W, H);
    const pw = Math.min(W - 30, 760), ph = H - 24, px = (W - pw) / 2, py = 12; this.panel(px, py, pw, ph, `Достижения ${this.ach.size}/${ACH.length}`);
    const cols = 2, cw = (pw - 60) / cols, rh = Math.min(48 * u, (ph - 120) / Math.ceil(ACH.length / cols));
    ACH.forEach((a, i) => { const x = px + 24 + (i % cols) * (cw + 12), y = py + 54 + Math.floor(i / cols) * (rh + 4); const got = this.ach.has(a.id);
      rr(h, x, y, cw, rh, 10); h.fillStyle = got ? 'rgba(255,200,90,0.16)' : 'rgba(255,255,255,0.05)'; h.fill();
      h.beginPath(); h.arc(x + 20, y + rh / 2, 11, 0, 6.283); h.fillStyle = got ? '#ffd23f' : 'rgba(255,255,255,0.18)'; h.fill();
      this.T(a.name, x + 40, y + rh * 0.34, 15 * u, got ? '#fff2d0' : '#a898c8', 'left', 700); this.T(a.desc, x + 40, y + rh * 0.72, 12 * u, got ? '#e8d8ff' : '#7a6a98', 'left', 500); });
    this.btn('Назад', W / 2 + 10, py + ph - 48, 150, 38, () => this.setState(this.returnTo || 'menu'), { size: 17 });
    if (this.story) this.btn('Финал (предпросмотр)', W / 2 - 200, py + ph - 48, 200, 38, () => this.story.openEndingChoice(true), { size: 14, fill: 'rgba(24,12,40,0.5)' });
  },
  drawAlbum(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.2); h.fillStyle = 'rgba(6,2,12,0.86)'; h.fillRect(0, 0, W, H);
    const pw = Math.min(W - 24, 700), ph = H - 20, px = (W - pw) / 2, py = 10; this.panel(px, py, pw, ph, 'Альбом воспоминаний');
    const found = (this.storyFlags && this.storyFlags.mem) || {}; const ids = Object.keys(STORY_DATA.memories); this.T(`${Object.keys(found).length} / ${ids.length}`, px + pw - 24, py + 26, 14 * u, '#d9c8ff', 'right', 700);
    if (!this.albumCache) this.albumCache = {}; if (!this._albumCv) { this._albumCv = mkCanvas(192, 108); this._albumCx = this._albumCv.getContext('2d'); }
    const cols = 5, gw = pw - 40, cw = gw / cols, tw = Math.min(cw - 12, 104), th = tw * 9 / 16; const top = py + 50;
    for (let c = 0; c < 5; c++) { this.T(['I', 'II', 'III', 'IV', 'V'][c], px + 20 + c * cw + cw / 2, top - 4, 13 * u, '#9f8ad8', 'center', 800);
      for (let r = 0; r < 3; r++) { const id = 'm' + (c * 3 + r + 1), m = STORY_DATA.memories[id]; const x = px + 20 + c * cw + (cw - tw) / 2, y = top + 8 + r * (th + 24 * u); const got = !!found[id];
        h.save(); rr(h, x, y, tw, th, 8); h.clip();
        if (got && m) { let cv = this.albumCache[id]; if (!cv) { this._albumCx.clearRect(0, 0, 192, 108); try { this.story.scene2(this._albumCx, m.scene, 4); } catch (e) {} cv = this.albumCache[id] = mkCanvas(192, 108); cv.getContext('2d').drawImage(this._albumCv, 0, 0); } h.imageSmoothingEnabled = false; h.drawImage(cv, x, y, tw, th); }
        else { h.fillStyle = 'rgba(255,255,255,0.06)'; h.fillRect(x, y, tw, th); this.T('?', x + tw / 2, y + th / 2 + 1, 18 * u, 'rgba(255,255,255,0.25)', 'center', 800); }
        h.restore(); rr(h, x, y, tw, th, 8); h.lineWidth = 2; h.strokeStyle = got ? 'rgba(255,214,150,0.6)' : 'rgba(255,255,255,0.12)'; h.stroke();
        if (got) { TBInput.hitUI.push({ x, y, w: tw, h: th, onTap: () => { TBAudio.play('ui_ok'); this.story.openMemory(id, true); } }); this.T(m.title, x + tw / 2, y + th + 8 * u, 10 * u, '#e8d8ff', 'center', 600); } } }
    this.btn('Назад', W / 2 - 70, py + ph - 42, 140, 34, () => this.setState(this.returnTo || 'menu'), { size: 16 });
  },
  drawCosm(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.2); h.fillStyle = 'rgba(6,2,12,0.86)'; h.fillRect(0, 0, W, H); const tot = this.totalShards(); const C = this.settings.cosm;
    const pw = Math.min(W - 24, 700), ph = H - 20, px = (W - pw) / 2, py = 10; this.panel(px, py, pw, ph, 'Наряды и следы'); this.T(`Осколков света: ${tot}`, px + pw - 24, py + 26, 14 * u, '#ffd98a', 'right', 800);
    // live preview of both heroes
    if (!this._pvCv) { this._pvCv = mkCanvas(64, 28); this._pvCx = this._pvCv.getContext('2d'); }
    const pc = this._pvCx; pc.clearRect(0, 0, 64, 28); const base = { sx: 1, sy: 1, foot: [0, 0, 0, 0], eyes: 'open', bob: 0, armL: -1, armR: -1, mouth: 'smile', vx: 0 };
    drawCreature(pc, 'sol', 20, 26, 1, Object.assign({}, base, { scarf: this.scarfFor('sol', this.t) }), this.t); drawCreature(pc, 'umbra', 44, 26, -1, Object.assign({}, base, { scarf: this.scarfFor('umbra', this.t) }), this.t + 0.6);
    h.imageSmoothingEnabled = false; h.drawImage(this._pvCv, px + pw / 2 - 64 * 1.6, py + 34, 64 * 3.2, 28 * 3.2);
    const rows = [['Соль', 'sol', SCARVES], ['Умбра', 'umbra', SCARVES], ['Следы', 'trail', TRAILS]]; let y = py + 34 + 28 * 3.2 + 14 * u; const sw = Math.min(40 * u, (pw - 170) / 8);
    rows.forEach(([label, key, list]) => { this.T(label, px + 26, y + sw / 2, 15 * u, '#e8d8ff', 'left', 700); let xx = px + 110;
      list.forEach((it, i) => { if (key !== 'trail' && it.only && it.only !== key) return; const ok = it.need <= tot, sel = C[key] === i; const cx = xx + sw / 2, cy = y + sw / 2;
        h.beginPath(); h.arc(cx, cy, sw / 2 - 2, 0, 6.283); if (key === 'trail') { h.fillStyle = it.col ? it.col[0] : 'rgba(255,255,255,0.15)'; } else { const col = it.c ? it.c[0] : `hsl(${(this.t * 140) % 360},90%,64%)`; h.fillStyle = col; } h.globalAlpha = ok ? 1 : 0.28; h.fill(); h.globalAlpha = 1;
        h.lineWidth = sel ? 3.5 : 1.5; h.strokeStyle = sel ? '#fff' : 'rgba(255,255,255,0.35)'; h.stroke(); if (!ok) this.T(String(it.need), cx, cy + 1, 12 * u, '#fff', 'center', 800);
        if (key === 'trail' && i === 0) this.T('✕', cx, cy + 1, 14 * u, '#fff', 'center', 700);
        TBInput.hitUI.push({ x: xx, y, w: sw, h: sw, onTap: () => { if (ok) { C[key] = i; this.saveSettings(); TBAudio.play('ui_ok'); } else TBAudio.play('ui', { pitch: 0.7 }); } }); xx += sw + 8; });
      y += sw + 12 * u; });
    this.T('Цифра на замке — нужно столько осколков', px + 26, py + ph - 24, 12 * u, 'rgba(232,216,255,0.6)', 'left', 500);
    this.btn('Назад', W - 24 - 140 - (W - pw) / 2, py + ph - 42, 140, 34, () => this.setState(this.returnTo || 'menu'), { size: 16 });
  },
  starsRow(h, cx, cy, n, size) { for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * size * 1.35, on = i < n; h.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.16)'; h.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? size * 0.42 : size * 0.95, a = -Math.PI / 2 + k * Math.PI / 5; h.lineTo(x + Math.cos(a) * r, cy + Math.sin(a) * r); } h.closePath(); h.fill(); if (on) { h.lineWidth = 1.5; h.strokeStyle = '#fff3b8'; h.stroke(); } } },
  chapterUnlocked(n) { if (n === 1) return true; const d = this.chaptersDone || {}; return !!d[n - 1] || (this.saved && (this.saved.chapter || 1) >= n); },
  drawChapters(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.2); h.fillStyle = 'rgba(6,2,12,0.82)'; h.fillRect(0, 0, W, H);
    const pw = Math.min(W - 30, 700), ph = H - 20, px = (W - pw) / 2, py = 10; this.panel(px, py, pw, ph, 'Главы');
    const mem = this.story ? this.story.memoriesFound() : 0, memAll = Object.keys(STORY_DATA.memories).length;
    this.T(`Воспоминания ${mem} / ${memAll}`, px + pw - 24, py + 26, 14 * u, '#d9c8ff', 'right', 700);
    const rh = Math.min(54 * u, (ph - 110) / 5); const d = this.chaptersDone || {};
    STORY_DATA.chapters.forEach((c, i) => { const n = i + 1, y = py + 46 + i * (rh + 4), open = this.chapterUnlocked(n) && !!LEVELS[i], done = d[n];
      rr(h, px + 18, y, pw - 36, rh, 12); h.fillStyle = open ? 'rgba(255,200,90,0.12)' : 'rgba(255,255,255,0.04)'; h.fill();
      h.beginPath(); h.arc(px + 44, y + rh / 2, 14 * u, 0, 6.283); h.fillStyle = done ? '#ffd23f' : open ? 'rgba(255,214,150,0.5)' : 'rgba(255,255,255,0.14)'; h.fill();
      this.T(['I', 'II', 'III', 'IV', 'V'][i], px + 44, y + rh / 2 + 1, 13 * u, done ? '#3a2447' : '#fff', 'center', 800);
      this.T(c.name || '', px + 72, y + rh * 0.36, 16 * u, open ? '#fff2d0' : '#8a7aa8', 'left', 700); this.T(open ? (done ? `Осколки ${done.shards}/${done.shardsMax} · Воспоминания ${done.relics}/3 · Падения ${done.deaths}` : (c.sub || '')) : (LEVELS[i] ? 'Откроется после предыдущей главы' : 'Скоро'), px + 72, y + rh * 0.74, 12 * u, open ? '#c8b8ff' : '#6a5a88', 'left', 500);
      if (done) this.starsRow(h, px + pw - 170, y + rh / 2, this.chapterStars(n), 7 * u);
      if (open) this.btn(done ? 'Заново' : 'Играть', px + pw - 18 - 110, y + rh * 0.16, 100, rh * 0.68, () => this.startChapter(n), { size: 14 * u }); });
    this.btn('Назад', W / 2 - 70, py + ph - 42, 140, 34, () => this.setState(this.returnTo || 'menu'), { size: 16 });
  },
  drawHelp(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.25); h.fillStyle = 'rgba(6,2,12,0.82)'; h.fillRect(0, 0, W, H);
    const pw = Math.min(W - 30, 760), ph = H - 24, px = (W - pw) / 2, py = 12; this.panel(px, py, pw, ph, 'Как играть');
    const rows = [
      ['Левый палец', 'джойстик — там, где коснулся левой половины'],
      ['↑  (большая справа)', 'прыжок; держи дольше — прыжок выше'],
      ['Петля нити', 'держи — нить подтянет напарника; у рычага — тянуть'],
      ['✦  Соль', 'свет: зажигает фонари, проявляет ступени и тайники'],
      ['✦  Умбра', 'тень: 2 секунды проходит сквозь фиолетовые врата'],
      ['⇄', 'сменить героя'],
      ['◉  ждать', 'напарник стоит на месте (на плите) или идёт следом'],
      ['Нить', 'герои всегда рядом; повис — раскачивайся джойстиком'],
      ['Огни памяти', 'сохранение. Напарник выдернет тебя из шипов'],
    ];
    const lh = Math.min(30 * u, (ph - 110) / rows.length);
    rows.forEach((r, i) => { const y = py + 60 + i * lh; this.T(r[0], px + 30, y, 14 * u, '#ffd98a', 'left', 800); this.T(r[1], px + 210, y, 13 * u, '#eadcff', 'left', 500); });
    this.T('Настроить размер и место кнопок: Настройки → Расположить кнопки', W / 2, py + ph - 62, 12 * u, '#a898c8', 'center', 500);
    this.btn('Понятно', W / 2 - 80, py + ph - 48, 160, 38, () => this.setState(this.returnTo || 'menu'), { size: 17 });
  },
  drawWin2(h, W, H) {
    const u = clamp(H / 390, 0.75, 1.25); h.fillStyle = 'rgba(8,3,18,0.8)'; h.fillRect(0, 0, W, H); const s = this.stats || {};
    const pw = Math.min(W - 30, 520), ph = Math.min(H - 20, 340 * u), px = (W - pw) / 2, py = (H - ph) / 2; this.panel(px, py, pw, ph, '');
    const roman = ['', 'I', 'II', 'III', 'IV', 'V'][s.chapter || 1];
    this.T(`ГЛАВА ${roman} ПРОЙДЕНА`, W / 2, py + 34 * u, 13, '#9f8ad8', 'center', 800); this.T(s.name || '', W / 2, py + 64 * u, 28 * u, '#ffe3a6', 'center', 800);
    const mm = Math.floor((s.time || 0) / 60), ss = Math.floor((s.time || 0) % 60);
    const rows = [['Осколки света', `${s.shards}/${s.shardsMax}`], ['Воспоминания', `${s.relics}/${s.relicsMax}`], ['Падения', `${s.deaths}`], ['Время', `${mm}:${String(ss).padStart(2, '0')}`]];
    rows.forEach((r, i) => { const y = py + 108 * u + i * 30 * u; this.T(r[0], px + 50, y, 16 * u, '#e8d8ff', 'left', 500); this.T(r[1], px + pw - 50, y, 18 * u, '#ffd98a', 'right', 800); });
    this.starsRow(h, W / 2, py + 88 * u, this.chapterStars(s.chapter || 1), 11 * u);
    const nx = LEVELS[(s.chapter || 1)] ? (STORY_DATA.chapters[(s.chapter || 1)] || {}).name : null;
    if (nx) this.T('Дальше: ' + nx, W / 2, py + ph - 88 * u, 14 * u, '#c8b8ff', 'center', 500); else this.T('Остался последний выбор', W / 2, py + ph - 88 * u, 14 * u, '#c8b8ff', 'center', 500);
    this.btn(nx ? 'Дальше' : 'Финал', px + 30, py + ph - 56 * u, (pw - 70) / 2, 40 * u, () => (nx ? this.nextChapter() : this.finishGame()), { size: 17, stroke: '#ffe9a0' });
    this.btn('В меню', px + pw / 2 + 5, py + ph - 56 * u, (pw - 70) / 2, 40 * u, () => this.toMenu(), { size: 16 });
  },
});
// delayed actions after fade-out (menu → game)
const _upd = Game.prototype.update;
Game.prototype.update = function (dt, first) {
  if (this._pend) { this._pendT -= dt; this.fade += clamp(1 - this.fade, 0, dt * 3); if (this._pendT <= 0) { const f = this._pend; this._pend = null; f(); } return; }
  if (this.portrait && this.state === 'play') return;
  return _upd.call(this, dt, first);
};
