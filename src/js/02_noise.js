// ───────────────────────── NOISE (FastNoiseLite, src/vendor/fastnoise.js) ─────────────────────────
// Land shapes, ground cover, stained walls and drifting grass all come out of the same few noise fields.
const NZ = (() => {
  const mk = (seed, freq, type, fractal, oct, gain = 0.5, lac = 2.0) => { const n = new FastNoiseLite(seed); n.SetNoiseType(FastNoiseLite.NoiseType[type]); n.SetFrequency(freq); n.SetFractalType(FastNoiseLite.FractalType[fractal]); n.SetFractalOctaves(oct); n.SetFractalGain(gain); n.SetFractalLacunarity(lac); return n; };
  const land = mk(4711, 1 / 520, 'OpenSimplex2', 'FBm', 5), ridge = mk(902, 1 / 760, 'OpenSimplex2', 'Ridged', 5, 0.52), rough = mk(77, 1 / 46, 'OpenSimplex2', 'FBm', 3);
  const wx = mk(31, 1 / 340, 'OpenSimplex2', 'FBm', 2), wz = mk(32, 1 / 340, 'OpenSimplex2', 'FBm', 2);
  return {
    mk,
    // 0..1 rolling hills: the sample point is pushed about first, so valleys wander instead of sitting in round blobs
    hills(x, z) { const u = x + wx.GetNoise(x, z) * 95, v = z + wz.GetNoise(x, z) * 95; return clamp(0.5 + land.GetNoise(u, v) * 0.62, 0, 1); },
    // 0..1 sharp crests with gullies between them: far peaks and the high ground
    ridges(x, z) { const u = x + wx.GetNoise(x, z) * 70, v = z + wz.GetNoise(x, z) * 70; return clamp(0.5 + ridge.GetNoise(u, v) * 0.5, 0, 1); },
    rough(x, z) { return rough.GetNoise(x, z); },
    // one tiling RGBA sheet for the shaders: R broad patches, G ridged veins, B cells (cracks between them), A grain
    tex() {
      if (this._tex) return this._tex; const N = 256, d = new Uint8Array(N * N * 4), P = 1 / N;
      const ch = [mk(1, 4 * P, 'OpenSimplex2', 'FBm', 4), mk(2, 5 * P, 'OpenSimplex2', 'Ridged', 4), mk(3, 11 * P, 'Cellular', 'None', 1), mk(4, 40 * P, 'OpenSimplex2', 'FBm', 2)];
      ch[2].SetCellularReturnType(FastNoiseLite.CellularReturnType.Distance2Sub);
      for (let c = 0; c < 4; c++) { const n = ch[c], v = new Float32Array(N * N), B = 48; let lo = 9, hi = -9;   // cross-fade a border so the sheet tiles
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = n.GetNoise(x, y); const fx = x < B ? 1 - x / B : 0, fy = y < B ? 1 - y / B : 0;
          if (fx) a = lerp(a, n.GetNoise(x + N, y), fx); if (fy) { let b = n.GetNoise(x, y + N); if (fx) b = lerp(b, n.GetNoise(x + N, y + N), fx); a = lerp(a, b, fy); }
          v[y * N + x] = a; if (a < lo) lo = a; if (a > hi) hi = a; }
        for (let i = 0; i < N * N; i++) d[i * 4 + c] = 255 * (v[i] - lo) / (hi - lo); }
      const t = this._tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
    },
  };
})();
