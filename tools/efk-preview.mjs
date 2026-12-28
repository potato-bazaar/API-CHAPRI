// Contact sheet of Effekseer sample effects at several times: node tools/efk-preview.mjs <resourceDir> <distDir> <out.png>
import { chromium } from 'playwright'; import fs from 'fs'; import path from 'path';
const [,, RES, DIST, OUT] = process.argv;
const names = ['ToonHit', 'Blow1', 'Cure1', 'Light', 'Arrow1', 'ToonWater'], times = [6, 14, 26, 45, 75];
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 1200 } }); p.on('console', m => console.log(m.text().slice(0, 200))); p.on('pageerror', e => console.log('ERR', e.message));
await p.route('http://efk.test/**', r => { const u = decodeURIComponent(new URL(r.request().url()).pathname); if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#223"><canvas id=c width=200 height=200 style="display:none"></canvas><canvas id=o width=1000 height=1200></canvas><script src="/d/effekseer.js"></script>' });
  const f = u.startsWith('/d/') ? path.join(DIST, u.slice(3)) : path.join(RES, u.slice(3)); if (!fs.existsSync(f)) { console.log('404', u); return r.fulfill({ status: 404 }); } r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); });
await p.goto('http://efk.test/');
await p.evaluate(async ({ names, times }) => {
  await new Promise((ok, no) => effekseer.initRuntime('/d/effekseer.wasm', ok, no));
  const gl = c.getContext('webgl2', { preserveDrawingBuffer: true }), ctx = effekseer.createContext(); ctx.init(gl); const O = o.getContext('2d');
  ctx.setProjectionPerspective(40, 1, 0.1, 500); ctx.setCameraLookAt(9, 7, 14, 0, 1.5, 0, 0, 1, 0);
  for (let i = 0; i < names.length; i++) { const e = await new Promise((ok, no) => { const x = ctx.loadEffect('/r/' + names[i] + '.efkefc', 1, () => ok(x), (m, u) => { console.log('load', m, u); ok(x); }); });
    ctx.stopAll(); ctx.play(e, 0, 0, 0); let t = 0;
    for (let k = 0; k < times.length; k++) { while (t < times[k]) { ctx.update(1); t++; } gl.viewport(0, 0, 200, 200); gl.clearColor(.35, .38, .45, 1); gl.clear(16640); ctx.draw(); O.drawImage(c, k * 200, i * 200); O.fillStyle = '#fff'; O.fillText(names[i] + ' f' + times[k], k * 200 + 4, i * 200 + 12); } } }, { names, times });
await p.screenshot({ path: OUT }); await b.close();
