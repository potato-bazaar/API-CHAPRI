// Race screenshots at given distances: node tools/shot.mjs <track> <outPrefix> <dist,dist,...> [quality] ; env QX extra query
import { openGame } from './serve-test.mjs';
const [,, track, out, dists, q = 'high'] = process.argv;
const { browser, page, logs } = await openGame({ query: `?autopilot&q=${q}&laps=1&track=${track}${process.env.QX || ''}`, width: 960, height: 540 });
try { await page.waitForSelector('#hud.show', { timeout: 120000 });
  for (const d of dists.split(',').map(Number)) {
    const r = await page.evaluate((d) => { const g = window.__chapri, R = g.race; let n = 0; while (R.player.dist < d && n++ < 60 * 400) R.update(1 / 60); g.camInit = false; const P = R.player; return `${P.dist.toFixed(0)} m v ${P.v.toFixed(1)}`; }, d);
    const f0 = await page.evaluate(() => window.__chapri.renderer.info.render.frame); await page.waitForFunction(f => window.__chapri.renderer.info.render.frame > f + 6, f0, { timeout: 120000, polling: 100 });
    await page.screenshot({ path: `${out}_${d}.png`, timeout: 180000 }); console.log(d, r); }
} catch (e) { console.log('ERR', e.message.split('\n')[0]); }
const L = [...new Set(logs.filter(l => !/KHR_parallel|GPU stall/.test(l)))]; if (L.length) console.log(L.slice(0, 10).join('\n')); await browser.close();
