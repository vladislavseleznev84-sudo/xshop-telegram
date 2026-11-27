// THREADBOUND — bootstrap
(function () {
  const g = new Game(); window.__game = g;
  TBInput.init(document.getElementById('hud'));
  const loading = document.getElementById('loading');
  const go = () => {
    try { g.boot(); } catch (e) { loading.textContent = 'Ошибка запуска: ' + e.message; console.error(e); return; }
    loading.style.display = 'none'; g.setState('menu'); g.start();
  };
  window.addEventListener('resize', () => { try { g.resize(); } catch (e) {} });
  window.addEventListener('orientationchange', () => setTimeout(() => { try { g.resize(); } catch (e) {} }, 250));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { try { TBAudio.suspend(); } catch (e) {} if (g.state === 'play') g.openPause(); } else { try { TBAudio.resume(); } catch (e) {} } });
  const unlock = () => { try { TBAudio.init(); } catch (e) {} };
  ['touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));
  setTimeout(go, 60);
})();
