// Builds dist/index.html — one self-contained file (no external dependencies)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'src');
const files = fs.readdirSync(dir).filter((f) => /^\d.*\.js$/.test(f)).sort();
const js = files.map((f) => `// ── ${f}\n` + fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#0b0612">
<title>Threadbound</title>
<style>
html,body{margin:0;padding:0;height:100%;background:#05010a;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
#view{position:absolute;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:-webkit-optimize-contrast;image-rendering:pixelated;background:#000}
#hud{position:absolute;left:0;top:0;touch-action:none}
#loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ffe3a6;font:700 18px system-ui,sans-serif;letter-spacing:.1em;background:#05010a}
</style></head><body>
<canvas id="view"></canvas><canvas id="hud"></canvas><div id="loading">THREADBOUND · загрузка…</div>
<script>
${js}
</script></body></html>`;
const frag = `<title>Threadbound</title>
<style>
:root{color-scheme:dark}
html,body{margin:0;padding:0;height:100%;background:#05010a;color:#ffe3a6;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
#view{position:fixed;image-rendering:pixelated;image-rendering:-webkit-optimize-contrast;image-rendering:pixelated;background:#000}
#hud{position:fixed;left:0;top:0;touch-action:none}
#loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#ffe3a6;font:700 18px system-ui,sans-serif;letter-spacing:.1em;background:#05010a}
</style>
<canvas id="view"></canvas><canvas id="hud"></canvas><div id="loading">THREADBOUND · загрузка…</div>
<script>
${js}
</script>`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'artifact.html'), frag);
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('built dist/index.html', (html.length / 1024).toFixed(0) + ' KB', files.length + ' files');
