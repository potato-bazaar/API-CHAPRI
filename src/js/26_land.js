// ───────────────────────── LAND: painted ground, wind-blown grass, fuller trees ─────────────────────────
// Ground: the vertex colours say which country it is; the shader breaks them up per pixel from the noise sheet: lush and dry
// patches, bare soil, rock wherever it is steep, cracks and strata. Grass: clumps scattered on the roadside ribbon in chunks,
// swaying in gusts and flattened by the bike as it passes.
const GRASS_U = { uT: { value: 0 }, uP: { value: new THREE.Vector3(0, -99, 0) }, uNz: { value: null } };
const LAND = {
  ground(m, lite) {
    m.onBeforeCompile = (sh) => { sh.uniforms.uNz = { value: NZ.tex() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D uNz;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 gn = normalize(cross(dFdx(vWp), dFdy(vWp))); float up = abs(gn.y);
          vec4 n1 = texture2D(uNz, vWp.xz * 0.0031), n2 = texture2D(uNz, vWp.zx * 0.017), n3 = ${lite ? 'n2.gbra' : 'texture2D(uNz, vWp.xz * 0.11)'};
          vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.3, 0.59, 0.11));
          float green = smoothstep(0.0, 0.06, c.g - max(c.r, c.b)), white = smoothstep(0.5, 0.75, min(c.r, c.b));
          float steep = smoothstep(0.88, 0.66, up + (n2.r - 0.5) * 0.3);
          float dry = smoothstep(0.42, 0.72, n1.r * 0.6 + n2.g * 0.4);
          c = mix(c, c * vec3(1.75, 1.2, 0.5) + vec3(0.02, 0.012, 0.0), green * dry * 0.75);                       // sun-dried grass
          c = mix(c, c * vec3(0.55, 0.78, 0.62), green * smoothstep(0.58, 0.3, n2.r) * 0.6);                       // damp, darker hollows
          float soil = smoothstep(0.66, 0.76, n2.r * 0.62 + n3.r * 0.38);
          c = mix(c, vec3(0.23, 0.135, 0.07) * (0.7 + 0.6 * n3.a), green * soil * 0.8);                            // bare earth
          float str = 0.5, vein = 0.12; if (steep > 0.02) { str = texture2D(uNz, vec2((vWp.x + vWp.z) * 0.012, vWp.y * 0.075)).g; ${lite ? '' : 'vein = texture2D(uNz, vec2(vWp.x - vWp.z, vWp.y * 1.6) * 0.045).b;'} }
          vec3 rock = mix(vec3(0.15, 0.13, 0.115), vec3(0.4, 0.36, 0.3), str) * (0.65 + 0.5 * smoothstep(0.02, 0.22, vein));
          c = mix(c, mix(rock, c, 0.12), steep * max(green, white * 0.75) * 0.92);                                  // cliffs
          c *= mix(1.0, (0.72 + 0.5 * str) * (0.8 + 0.25 * smoothstep(0.02, 0.2, vein)), steep * (1.0 - max(green, white)));   // strata on red rock
          c = mix(c, c * vec3(0.8, 0.88, 1.04), white * (1.0 - steep) * smoothstep(0.35, 0.7, n2.g) * 0.8);         // blue wind-crust on the snow
          c *= 0.82 + 0.36 * mix(n3.a, n3.r, 0.4);
          diffuseColor.rgb = c; }`); };
    m.customProgramCacheKey = () => 'land2' + (lite ? 'l' : ''); return m;
  },
  // a clump: bent blades, dark at the root and light at the tip; normals point up so it takes the light like the ground
  clump(blades) {
    const pos = [], col = [], nor = [], r = mulberry32(5 + blades), idx = [];
    for (let i = 0; i < blades; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.34, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.34 + r() * 0.42, w = 0.028 + r() * 0.022, f = r() * 6.28, bx = Math.cos(f) * h * 0.38, bz = Math.sin(f) * h * 0.38, px = -Math.sin(f) * w, pz = Math.cos(f) * w, b = pos.length / 3;
      pos.push(x - px, -0.05, z - pz, x + px, -0.05, z + pz, x + bx * 0.35 - px * 0.7, h * 0.6, z + bz * 0.35 - pz * 0.7, x + bx * 0.35 + px * 0.7, h * 0.6, z + bz * 0.35 + pz * 0.7, x + bx, h, z + bz);
      const t = 0.85 + r() * 0.3; for (const k of [0.4, 0.4, 0.85, 0.85, 1.35]) col.push(k * t, k * t, k * t); for (let j = 0; j < 5; j++) nor.push(0, 1, 0); idx.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  },
  grassMat() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false });   // drawn after the solids and left out of depth: the ink pass must not outline every blade
    m.onBeforeCompile = (sh) => { GRASS_U.uNz.value = NZ.tex(); Object.assign(sh.uniforms, GRASS_U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec3 uP; uniform sampler2D uNz;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = max(position.y, 0.0); k *= k * 1.6;
          float gust = texture2D(uNz, o.xz * 0.006 + vec2(uT * 0.035, uT * 0.02)).r; vec2 w = vec2(0.8, 0.5) * (gust * 1.5 - 0.35) + vec2(sin(uT * 4.2 + o.x * 1.7), cos(uT * 3.6 + o.z * 1.9)) * 0.1;
          vec2 away = o.xz - uP.xz; float pd = length(away), push = smoothstep(3.4, 0.6, pd) * step(abs(o.y - uP.y), 2.5); w += away / max(pd, 0.2) * push * 2.2;
          transformed.xz += w * k; transformed.y -= dot(w, w) * k * 0.28 + push * k * 0.5;
          transformed *= 1.0 - smoothstep(95.0, 130.0, distance(o, cameraPosition)); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    m.customProgramCacheKey = () => 'grass1'; return m;
  },
  // jagged tiers with drooping branch tips, darker inside: reads as a deodar, not a traffic cone
  pine(cyl) {
    const tier = (r, h, y, n, c0, c1) => { const pos = [], col = [], a0 = new THREE.Color(c0), a1 = new THREE.Color(c1), rr = mulberry32(n * 31 + Math.round(y * 10));
      const P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, out = i % 2 ? 1 : 0.6, k = r * out * (0.88 + rr() * 0.24); P.push([Math.cos(a) * k, y - (i % 2 ? 0.34 * r * 0.5 : 0) + rr() * 0.12, Math.sin(a) * k, i % 2]); }
      for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; pos.push(0, y + h, 0, q[0], q[1], q[2], p[0], p[1], p[2], 0, y + h * 0.18, 0, p[0], p[1], p[2], q[0], q[1], q[2]);
        for (const e of [0.45, q[3], p[3]]) { const c = a0.clone().lerp(a1, e); col.push(c.r, c.g, c.b); } for (let j = 0; j < 3; j++) col.push(a0.r * 0.45, a0.g * 0.45, a0.b * 0.45); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
    const parts = [hillGeo([[cyl, 0, 1.1, 0, 0.4, 2.4, 0.4, '#4d3622']]), tier(2.1, 2.7, 1.5, 9, '#1c4a2a', '#4f8a45'), tier(1.75, 2.4, 2.9, 8, '#1f5230', '#58954a'), tier(1.35, 2.2, 4.2, 7, '#245a33', '#63a150'), tier(0.92, 1.9, 5.5, 6, '#2a6338', '#72ad58')];
    const pos = [], nor = [], col = []; for (let g of parts) { if (g.index) g = g.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  },
  // knock a sphere or rock out of round with noise (shared vertices move together, so it stays closed)
  lump(g, k, f, sy = 1) { const n = NZ.mk(9, f, 'OpenSimplex2', 'FBm', 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 + n.GetNoise(x, y, z) * k; p.setXYZ(i, x * s, y * s * sy, z * s); } g.computeVertexNormals(); return g; },
};
Object.assign(World.prototype, {
  // called by buildHills for every roadside patch: keep the corners, scatter later
  grassPatch(a, b, c, d, s, dens, col) { (this.gPatch || (this.gPatch = [])).push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z, s, dens, col); },
  buildGrass() {
    const Q = this.opts.quality, G = this.gPatch; if (!G || Q === 'low') { this.gPatch = null; return; } const hi = Q === 'high', R = mulberry32(808), CH = 90, bins = new Map(), per = hi ? 1.5 : 0.7;
    for (let i = 0; i < G.length; i += 15) { const e = (x, y) => G[i + x * 3 + y], w = Math.hypot(e(3, 0) - e(0, 0), e(3, 2) - e(0, 2)), l = Math.hypot(e(1, 0) - e(0, 0), e(1, 2) - e(0, 2)), key = Math.floor(G[i + 12] / CH) * 2 + (e(0, 0) * 7 % 1 > 2 ? 1 : 0); let bin = bins.get(key); if (!bin) bins.set(key, bin = []);
      let n = w * l * per * G[i + 13]; n = Math.floor(n) + (R() < n % 1 ? 1 : 0);
      for (let k = 0; k < n; k++) { const u = R(), v = R(), at = (j) => lerp(lerp(e(0, j), e(1, j), u), lerp(e(3, j), e(2, j), u), v), x = at(0), z = at(2), pt = NZ.rough(x, z); if (pt < -0.12 && R() < 0.8) continue; bin.push(x, at(1), z, 0.75 + R() * 0.6 + pt * 0.5, G[i + 14], pt); } }
    this.gPatch = null; const geo = LAND.clump(hi ? 9 : 6), mat = LAND.grassMat(); this.disposables.push(geo, mat); this.grass = []; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(), dry = new THREE.Color('#c9b255'); let tot = 0;
    for (const a of bins.values()) { const n = a.length / 6; if (!n) continue; const im = new THREE.InstancedMesh(geo, mat, n);
      for (let i = 0; i < n; i++) { const o = i * 6, s = a[o + 3]; M.compose(P.set(a[o], a[o + 1], a[o + 2]), q.setFromAxisAngle(UP, R() * 6.28), S.set(s * 1.25, s, s * 1.25)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(a[o + 4]).lerp(dry, clamp(0.12 + a[o + 5] * 0.8, 0, 0.7)).multiplyScalar(0.85 + R() * 0.3)); }
      im.computeBoundingSphere(); im.renderOrder = 1; im.receiveShadow = false; im.matrixAutoUpdate = false; this.group.add(im); this.disposables.push(im); this.grass.push(im); tot += n; }
    this.grassN = tot;
  },
  updateTrees(camera) { const p = camera.position; for (const t of this.trees) { const b = t.im.boundingSphere, d = b.center.distanceTo(p) - b.radius, near = d < 90; if (t.far) { t.im.visible = near; t.far.visible = !near; } else t.im.visible = d < t.max; } },
  updateGrass(dt, camera, focus) { GRASS_U.uT.value += dt; if (focus) GRASS_U.uP.value.copy(focus); for (const g of this.grass) { const b = g.boundingSphere; g.visible = b.center.distanceTo(camera.position) - b.radius < 130; } },
});
