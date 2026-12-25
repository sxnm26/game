/* 브라우저 테스트 도우미: 정적 서버 + 수동 프레임 진행 */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), T = { '.html': 'text/html', '.js': 'text/javascript' };
exports.open = async (o = {}) => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise(k => srv.listen(0, k));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const { q: _, tex: _t, ...po } = o, p = await b.newPage({ viewport: { width: 1280, height: 720 }, ...po }); const errs = [];
  p.on('pageerror', e => errs.push(e.stack || String(e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 1500)); });
  await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(q => { try { localStorage.setItem('nmd.q2', q); } catch (e) { } }, o.q || 'low'); await p.goto(`http://localhost:${srv.address().port}/?manual&tex=${o.tex || 64}`); await p.waitForFunction(() => G.state === 'menu' || !document.getElementById('load') || /WebGL/.test(document.getElementById('load').textContent), null, { timeout: 90000 });
  return { p, errs, close: async () => { await b.close(); srv.close(); } };
};
