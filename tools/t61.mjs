// v43: each Effekseer effect in the game, 7 m ahead of the camera. node tools/t61.mjs <out> [quality]
import { openGame } from './serve-test.mjs';
const [,, out = 'tools/fx', q = 'high'] = process.argv;
const { browser, page, logs } = await openGame({ query: `?autopilot&test&q=${q}&laps=1&track=mumbai-central`, width: 640, height: 360 });
try { await page.waitForSelector('#hud.show', { timeout: 120000 }); await page.waitForFunction(() => window.__FXK.ready, null, { timeout: 60000 });
  await page.evaluate(() => { const g = window.__chapri, R = g.race; for (let i = 0; i < 420; i++) R.update(1 / 60); g.camInit = false; g.__u = R.update; R.update = () => {}; window.__FXK.__up = window.__FXK.update.bind(window.__FXK); window.__FXK.update = () => {}; });
  await page.waitForTimeout(1500);
  for (const [k, sc, f] of [['hit', 0.4, 24], ['nitro', 0.35, 12], ['spark', 1, 26], ['win', 0.6, 50], ['water', 0.35, 24]]) {
    const r = await page.evaluate(([k, sc, f]) => { const g = window.__chapri, F = window.__FXK, c = g.camera, V = c.position.constructor, d = c.getWorldDirection(new V()); F.clear(); F.ctx.update(1); const Pp = g.race.player, p = g.race.track.pos(Pp.s + 4, 0, new V(), k === 'win' || k === 'water' ? 0.05 : 1); F.play(k, p, sc, g.race.track.yawAt(g.race.player.s), 9); for (let i = 0; i < f; i++) F.__up(1 / 60); return `${k} live ${F.live.length} vis ${F.last.visible} inst ${F.ctx.getRestInstancesCount()} dc ${F.ctx.getDrawCallCount && F.ctx.getDrawCallCount()} gl ${g.renderer.getContext().getError()}`; }, [k, sc, f]);
    const f0 = await page.evaluate(() => window.__chapri.renderer.info.render.frame); await page.waitForFunction(f => window.__chapri.renderer.info.render.frame > f + 9, f0, { timeout: 60000 }); await page.screenshot({ path: `${out}_${k}.png` });
    console.log(r, '| after', await page.evaluate(() => { const F = window.__FXK; return `dc ${F.ctx.getDrawCallCount && F.ctx.getDrawCallCount()} err ${window.__chapri.renderer.getContext().getError()} n ${window.__fxn || 0}`; })); }
} catch (e) { console.log('ERR', e.message.split('\n')[0]); }
const L = [...new Set(logs.filter(l => !/KHR_parallel|GPU stall/.test(l)))]; if (L.length) console.log(L.slice(0, 12).join('\n').slice(0, 2500)); await browser.close();
