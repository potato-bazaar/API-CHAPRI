// ───────────────────────── CITY FACES: rooms you can see into, balconies, window cages, rooftops ─────────────────────────
// The wall sheet is 4 bays × 4 floors (12 × 12 m, so a bay is 3 m and a floor is 3 m). Everything bolted on in cityDetail
// lines up with those bays. Stains, damp and flaking paint come from the noise fields.
function weather(x, w, h, o = {}) {   // damp streaks from the ledges, blotches, flaked patches showing brick or cement
  const n = NZ.mk(o.seed || 5, (o.f || 5) / w, 'OpenSimplex2', 'FBm', 4), st = NZ.mk((o.seed || 5) + 1, 1, 'OpenSimplex2', 'FBm', 2), im = x.getImageData(0, 0, w, h), d = im.data, fl = o.flake || [150, 92, 66], th = o.th || 0.42;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const i = (py * w + px) * 4, fx = Math.min(1, px / 40), tx = px + (1 - fx) * 0, a = lerp(n.GetNoise(px + w, py), n.GetNoise(tx, py), fx), s = st.GetNoise(px * 0.09 * 512 / w, py * 0.006 * 512 / h + 40);
    if (o.mask && !o.mask(px, py)) continue; let m = 1 - Math.max(0, a) * 0.22 - Math.max(0, s - 0.1) * 0.38; m *= 0.97 + ((px * 7919 + py * 104729) % 13) / 200;
    if (a < -th) { const k = Math.min(1, (-th - a) * 14), brick = (py >> 3) % 2 ? (px + 8) % 24 < 2 || py % 8 < 1 : px % 24 < 2 || py % 8 < 1, g = brick ? 0.72 : 1; for (let c = 0; c < 3; c++) d[i + c] = lerp(d[i + c] * m, fl[c] * g, k * 0.85); } else for (let c = 0; c < 3; c++) d[i + c] *= m * (c === 2 ? 0.985 : 1); }
  x.putImageData(im, 0, 0);
}
function facadeTextures(low) {
  const S = low ? 512 : 1024, [c, x] = mkCanvas(S, S), [ce, xe] = mkCanvas(S, S), r = mulberry32(2024); xe.fillStyle = '#000'; xe.fillRect(0, 0, S, S); x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
  weather(x, S, S, { seed: 12, f: 4, th: 0.6, flake: [206, 190, 172] }); x.save(); xe.save(); x.scale(S / 1024, S / 1024); xe.scale(S / 1024, S / 1024);
  for (let fy = 0; fy < 4; fy++) { x.fillStyle = 'rgba(70,50,40,0.22)'; x.fillRect(0, fy * 256 + 246, 1024, 5); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, fy * 256 + 241, 1024, 5);
    for (let bx = 0; bx < 4; bx++) { const X = bx * 256 + 44, Y = fy * 256 + 56, W = 168, H = 150, lit = r() < 0.42, tv = lit && r() < 0.22, warm = pick2(r, ['#ffcf86', '#ffdca2', '#ffc06a', '#ffe9c4']), wall = tv ? '#33507e' : lit ? warm : pick2(r, ['#26303f', '#2c3848', '#38445a']);
      const both = (fn) => { fn(x); if (lit) { fn(xe); } };
      x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(X - 14, Y - 12, W + 28, H + 24);
      both(g => { const q = g.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, wall); q.addColorStop(1, tv ? '#1b2a4a' : lit ? '#a8602c' : '#151b26'); g.fillStyle = q; g.fillRect(X, Y, W, H); });
      if (lit) both(g => {   // somebody's room: tube light, fan, a shelf or a calendar, a head at the window
        g.fillStyle = tv ? '#9fd4ff' : '#fffbe8'; if (tv) g.fillRect(X + 100, Y + 66, 46, 28); else g.fillRect(X + 26, Y + 16, 62, 6);
        g.fillStyle = 'rgba(60,34,20,0.75)'; if (r2(fy, bx) < 0.5) { g.fillRect(X + 82, Y, 4, 20); g.fillRect(X + 52, Y + 20, 64, 5); } g.fillRect(X + 110, Y + 40, 34, 4); g.fillRect(X + 114, Y + 28, 8, 12); g.fillRect(X + 126, Y + 24, 6, 16);
        if (r2(bx + 9, fy) < 0.55) { g.fillStyle = 'rgba(34,18,16,0.92)'; const hx = X + 40 + 60 * r2(bx, fy + 5); g.beginPath(); g.arc(hx, Y + 86, 17, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx, Y + 146, 34, 44, 0, Math.PI, 0); g.fill(); } });
      const cc = pick2(r, ['#c2453a', '#2f7f86', '#d9a441', '#7a4f9a', '#e7ded0', '#d0628a']);   // curtains, half drawn
      if (r() < 0.65) both(g => { g.globalAlpha = g === xe ? 0.35 : 0.95; g.fillStyle = cc; const cw = 26 + r2(bx, fy) * 40; for (let k = 0; k < 4; k++) { g.fillRect(X + k * cw / 4, Y, cw / 4 - 2, H); if (r2(fy, bx + 3) < 0.6) g.fillRect(X + W - (k + 1) * cw / 4, Y, cw / 4 - 2, H); } g.globalAlpha = 1; });
      if (!lit) { x.fillStyle = 'rgba(150,190,220,0.22)'; x.beginPath(); x.moveTo(X + 20, Y); x.lineTo(X + 70, Y); x.lineTo(X + 24, Y + H); x.lineTo(X, Y + H); x.lineTo(X, Y + 60); x.fill(); }
      for (const g of [x, xe]) { g.strokeStyle = g === x ? '#efe6d6' : '#000'; g.lineWidth = 9; g.strokeRect(X, Y, W, H); g.lineWidth = 6; g.beginPath(); g.moveTo(X + W / 2, Y); g.lineTo(X + W / 2, Y + H); g.moveTo(X, Y + 44); g.lineTo(X + W, Y + 44); g.stroke(); }
      if (r() < 0.45) for (const g of [x, xe]) { g.strokeStyle = g === x ? '#3a3a40' : '#000'; g.lineWidth = 3; g.beginPath(); for (let k = 1; k < 9; k++) { g.moveTo(X + k * W / 9, Y + 44); g.lineTo(X + k * W / 9, Y + H); } g.moveTo(X, Y + 98); g.lineTo(X + W, Y + 98); g.stroke(); }
      x.fillStyle = '#d9cdbb'; x.fillRect(X - 14, Y + H + 4, W + 28, 9); x.fillStyle = 'rgba(40,28,24,0.4)'; x.fillRect(X - 14, Y + H + 13, W + 28, 6);
      for (let k = 0; k < 5; k++) { const sx = X + r() * W, l = 14 + r() * 26; const q = x.createLinearGradient(0, Y + H + 14, 0, Y + H + 14 + l); q.addColorStop(0, 'rgba(50,38,32,0.35)'); q.addColorStop(1, 'rgba(50,38,32,0)'); x.fillStyle = q; x.fillRect(sx, Y + H + 14, 4 + r() * 6, l); } } }
  x.restore(); xe.restore(); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 6, 6); xe.fillStyle = '#000'; xe.fillRect(0, 0, 6, 6);   // plain-wall pixel for roofs
  TEX.facade = toTex(c, { repeat: true, aniso: 8 }); TEX.facadeEmit = toTex(ce, { repeat: true });
}
function pick2(r, a) { return a[Math.floor(r() * a.length)]; }
function r2(a, b) { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
function bastiTexture() {   // 6 × 6 m: flaking limewash over brick, a couple of windows (one lit), doors
  const [c, x] = mkCanvas(512, 512), [ce, xe] = mkCanvas(512, 512); xe.fillStyle = '#000'; xe.fillRect(0, 0, 512, 512); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512); weather(x, 512, 512, { seed: 43, f: 4, th: 0.47, flake: [176, 112, 84] });
  const win = (X, Y, W, H, lit, fr) => { for (const g of [x, xe]) { if (g === xe && !lit) continue; const q = g.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, lit ? '#ffd58c' : '#2a3038'); q.addColorStop(1, lit ? '#b0622a' : '#171a20'); g.fillStyle = q; g.fillRect(X, Y, W, H); if (lit) { g.fillStyle = 'rgba(40,20,16,0.9)'; g.beginPath(); g.arc(X + W * 0.35, Y + H * 0.55, H * 0.14, 0, 7); g.fill(); g.fillRect(X + W * 0.2, Y + H * 0.7, W * 0.32, H * 0.3); } }
    x.strokeStyle = fr; x.lineWidth = 8; x.strokeRect(X, Y, W, H); x.lineWidth = 3; x.strokeStyle = '#3a3a3e'; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(X + k * W / 6, Y); x.lineTo(X + k * W / 6, Y + H); x.stroke(); } x.fillStyle = 'rgba(40,28,20,0.35)'; x.fillRect(X - 8, Y + H + 5, W + 16, 6); };
  win(56, 72, 104, 84, true, '#2f6f8a'); win(300, 58, 120, 96, false, '#7a5636');
  const door = (X, W, H, col, sh) => { const Y = 512 - H; x.fillStyle = '#4a3a2c'; x.fillRect(X - 9, Y - 9, W + 18, H + 9); x.fillStyle = col; x.fillRect(X, Y, W, H); x.strokeStyle = 'rgba(20,14,10,0.45)'; x.lineWidth = 3; if (sh) for (let k = 0; k < H; k += 12) { x.beginPath(); x.moveTo(X, Y + k); x.lineTo(X + W, Y + k); x.stroke(); } else { x.strokeRect(X + 10, Y + 14, W - 20, H * 0.38); x.strokeRect(X + 10, Y + H * 0.52, W - 20, H * 0.38); x.fillStyle = '#d8b24a'; x.fillRect(X + W - 16, Y + H * 0.48, 8, 8); } };
  door(190, 92, 196, '#2f7f86', false); door(372, 104, 186, '#7d8791', true);
  x.fillStyle = 'rgba(214,68,50,0.85)'; x.font = '700 34px ' + FONT_DISPLAY; x.fillText('चाय ₹10', 30, 300); x.fillStyle = 'rgba(40,70,150,0.8)'; x.fillRect(28, 330, 120, 74); x.fillStyle = '#f4e9c8'; x.fillRect(36, 338, 50, 58); x.fillRect(94, 338, 46, 26);
  const g = x.createLinearGradient(0, 430, 0, 512); g.addColorStop(0, 'rgba(60,40,28,0)'); g.addColorStop(1, 'rgba(60,40,28,0.5)'); x.fillStyle = g; x.fillRect(0, 430, 512, 82); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 12, 12);
  TEX.basti = toTex(c, { repeat: true, aniso: 8 }); TEX.bastiEmit = toTex(ce, { repeat: true });
}
const CLOTHS = ['#e84a5f', '#ffc21a', '#2f9fb8', '#f4f1ea', '#7a4f9a', '#ff7a2f', '#3f8f5a', '#e8b4b8', '#26406e'];
Object.assign(World.prototype, {
  cell(c) { const M = this.cells || (this.cells = new Map()), k = Math.floor(c.x / 90) * 4096 + Math.floor(c.z / 90); let b = M.get(k); if (!b) M.set(k, b = new Batch()); return b; },
  cityDetail(B, c, yaw, F, D, H, side, th, color, front) {
    const low = this.opts.quality === 'low', R = mulberry32(Math.floor(c.x * 131 + c.z * 977) >>> 0), sf = Math.sin(yaw), cf = Math.cos(yaw), P = this.cell(c), wall = new THREE.Color(color);
    // u: along the frontage, o: out from the road face (metres)
    const at = (u, o) => [c.x + sf * u - side * cf * (D / 2 + o), c.z + cf * u + side * sf * (D / 2 + o)];
    const bx = (u, y, o, w, h, dp, col) => { const [px, pz] = at(u, o); P.box(px, y, pz, dp, h, w, yaw, col); };
    const trim = wall.clone().lerp(new THREE.Color('#ffffff'), 0.45), dark = wall.clone().multiplyScalar(0.62), slab = '#cfc6b8';
    // roof edge, stair room and a tank on its stand
    bx(0, H, -0.1, F, 0.75, 0.2, trim); for (const e of [-1, 1]) bx(e * (F / 2 - 0.1), H, -D / 2, 0.2, 0.75, D, trim);
    if (R() < 0.7) { const u = (R() - 0.5) * (F - 4), o = -D * (0.35 + R() * 0.3); bx(u, H, o, 3, 2.5, 2.8, wall.clone().multiplyScalar(0.9)); bx(u, H + 2.5, o, 3.5, 0.16, 3.3, slab); bx(u, H, o + 1.42, 0.9, 1.9, 0.06, '#4a3a2c'); }
    if (R() < 0.75) { const u = (R() - 0.5) * (F - 3), [tx, tz] = at(u, -1.5); for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) { const [lx, lz] = at(u + a, -1.5 + b); P.box(lx, H, lz, 0.1, 1.5, 0.1, yaw, '#8a4a30'); } P.box(tx, H + 1.5, tz, 1.6, 0.1, 1.6, yaw, '#6a6a6a'); const tc = R() < 0.7 ? '#1c1c20' : '#e9e6de'; P.geom(TANK_G, tx, H + 1.6, tz, 0, 1.4, 1.25, 1.4, tc); P.geom(TANK_G, tx, H + 2.85, tz, 0, 0.5, 0.16, 0.5, tc); for (const y of [0.3, 0.7]) P.geom(TANK_G, tx, H + 1.6 + y, tz, 0, 1.47, 0.07, 1.47, tc); }
    if (!front || low) return;
    const style = R(), nb = Math.floor(F / 3), start = side > 0 ? -F / 2 : F / 2, dir = side > 0 ? 1 : -1, nf = Math.floor((H - 0.4) / 3), rail = pick2(R, ['#2c2c30', '#7a3a2a', '#e9e4da', '#1f5a6a']);
    for (const e of [-1, 1]) if (R() < 0.8) { bx(e * (F / 2 - 0.35), 0.2, 0.07, 0.12, H - 0.2, 0.12, '#8d8578'); }   // drain pipes
    for (let fl = 1; fl < nf; fl++) { const y = fl * 3; if (y + 2.8 > H) break;
      if (style < 0.22) { bx(0, y - 0.02, 0.5, F - 0.4, 0.14, 1.0, slab); bx(0, y + 0.95, 0.96, F - 0.4, 0.08, 0.08, rail); bx(0, y + 0.55, 0.96, F - 0.4, 0.05, 0.05, rail); for (let u = -F / 2 + 0.4; u < F / 2; u += 0.75) bx(u, y + 0.1, 0.96, 0.05, 0.88, 0.05, rail); }   // the old chawl gallery
      for (let i = 0; i < nb; i++) { const u = start + dir * (i * 3 + 1.5), q = R();
        bx(u, y + 2.44, 0.3, 2.35, 0.08, 0.6, slab);                                                                 // chajja over the window
        if (style < 0.22) { if (q < 0.3) this.washing(P, at, u, y + 1.75, 0.9, R); continue; }
        if (q < 0.34) { const solid = style > 0.6; bx(u, y + 0.02, 0.45, 2.5, 0.12, 0.9, slab);                       // balcony: solid front or bars
          if (solid) { bx(u, y + 0.14, 0.86, 2.5, 0.85, 0.08, dark); for (const e of [-1, 1]) bx(u + e * 1.21, y + 0.14, 0.45, 0.08, 0.85, 0.9, dark); bx(u, y + 0.99, 0.86, 2.56, 0.07, 0.14, trim); }
          else { bx(u, y + 0.98, 0.86, 2.5, 0.07, 0.07, rail); for (const e of [-1, 1]) bx(u + e * 1.22, y + 0.98, 0.45, 0.06, 0.07, 0.9, rail); for (let k = 0; k <= 8; k++) bx(u - 1.22 + k * 0.305, y + 0.14, 0.86, 0.04, 0.86, 0.04, rail); }
          if (R() < 0.5) this.washing(P, at, u, y + 1.85, 0.75, R); else if (R() < 0.6) for (let k = 0; k < 3; k++) { const v = u - 0.8 + k * 0.75; bx(v, y + 1.05, 0.86, 0.26, 0.2, 0.2, '#a8502e'); const [gx, gz] = at(v, 0.86); P.geom(BLOB, gx, y + 1.36, gz, k, 0.2, 0.22, 0.2, k % 2 ? '#4f8f36' : '#6fae45'); } }
        else if (q < 0.56) { for (const e of [0, 1]) bx(u, y + 0.5 + e * 1.8, 0.28, 2.1, 0.05, 0.56, rail); for (let k = 0; k <= 7; k++) bx(u - 1.04 + k * 0.297, y + 0.5, 0.55, 0.035, 1.85, 0.035, rail); bx(u, y + 1.35, 0.55, 2.1, 0.04, 0.04, rail);   // window cage
          if (R() < 0.6) { bx(u - 0.5, y + 0.55, 0.3, 0.5, 0.3, 0.35, pick2(R, CLOTHS)); const [gx, gz] = at(u + 0.5, 0.3); P.geom(BLOB, gx, y + 0.78, gz, 1, 0.24, 0.26, 0.2, '#5a9a3c'); } }
        else if (q < 0.74) { bx(u + 0.75, y + 0.02, 0.24, 0.85, 0.56, 0.36, '#e4e2dc'); bx(u + 0.65, y + 0.08, 0.43, 0.46, 0.44, 0.02, '#4c5157'); }   // AC outdoor unit
      } }
  },
  washing(P, at, u, y, o, R) { const q = [0, 1, 2, 3].map(() => new THREE.Vector3()); let v = u - 1.1; while (v < u + 0.8) { const w = 0.3 + R() * 0.32, h = 0.45 + R() * 0.5; for (const [i, a, b] of [[0, v, y], [1, v + w, y], [2, v + w, y - h], [3, v, y - h]]) { const [x, z] = at(a, o + (i > 1 ? 0.05 : 0)); q[i].set(x, b, z); } P.quad(q[0], q[1], q[2], q[3], pick2(R, CLOTHS)); v += w + 0.07; } const [x0, z0] = at(u - 1.25, o), [x1, z1] = at(u + 1.25, o); P.box((x0 + x1) / 2, y, (z0 + z1) / 2, 0.02, 0.02, 2.5, Math.atan2(x1 - x0, z1 - z0), '#d8d8d8'); },
  bastiDetail(B, c, yaw, F, D, H, side) {
    if (this.opts.quality === 'low') return; const R = mulberry32(Math.floor(c.x * 131 + c.z * 977 + 9) >>> 0), sf = Math.sin(yaw), cf = Math.cos(yaw), P = this.cell(c);
    const at = (u, o) => [c.x + sf * u - side * cf * (D / 2 + o), c.z + cf * u + side * sf * (D / 2 + o)], bx = (u, y, o, w, h, dp, col) => { const [px, pz] = at(u, o); P.box(px, y, pz, dp, h, w, yaw, col); };
    bx(0, 0, 0.05, F, 0.32, 0.1, '#7d6f60');                                                                          // plinth
    if (R() < 0.75) { const w = Math.min(F - 0.4, 2 + R() * 2), u = (R() - 0.5) * (F - w), v = [[u - w / 2, -0.02, H - 0.3], [u + w / 2, -0.02, H - 0.3], [u + w / 2, 0.8, H - 0.75], [u - w / 2, 0.8, H - 0.75]].map(([a, o, y]) => { const [x, z] = at(a, o); return new THREE.Vector3(x, y, z); });   // a tin or tarpaulin lean-to over the door
      (R() < 0.5 ? B.tin : B.tarp).quad(v[0], v[1], v[2], v[3], '#ffffff', [[0, 0], [w / 2, 0], [w / 2, 0.5], [0, 0.5]], UP); for (const e of [-1, 1]) bx(u + e * w * 0.42, H - 0.95, 0.4, 0.05, 0.6, 0.05, '#7a5a34'); }
    if (R() < 0.45) this.washing(P, at, (R() - 0.5) * (F - 2.6), H - 0.35, 0.14, R);
    if (R() < 0.6) { const u = (R() - 0.5) * (F - 1), [x, z] = at(u, 0.22); P.geom(TANK_G, x, 0, z, 0, 0.5, 0.75, 0.5, pick2(R, ['#1d4fa0', '#1f6fc0', '#c8321e'])); const [x2, z2] = at(u + 0.5, 0.18); P.geom(BLOB, x2, 0.17, z2, 0, 0.17, 0.17, 0.17, '#b4633a'); }
    for (let k = 0; k < 2; k++) { const y = H - 0.15 - k * 0.12; bx(0, y, 0.06, F, 0.025, 0.025, '#202024'); }                // cables stapled along the wall
    if (R() < 0.5) bx((R() - 0.5) * F * 0.8, H * 0.55, 0.09, 0.3, 0.42, 0.14, '#9aa0a6');                                       // meter box
  },
});
