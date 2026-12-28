// ───────────────────────── PHYSICS (Jolt, loaded after the menu is up) ─────────────────────────
// The bikes keep their own arcade physics; Jolt runs what is loose: riders thrown off as jointed ragdolls, wrecked bikes
// tumbling on the real road and hillside, parts that fly off, and roadside stacks you can plough through.
// If it can't load (offline, very old browser, Low quality) crashes use the simpler tumble in 50_combat.js.
const PHYS = { J: null, ready: false, loading: null, url: 'https://cdn.jsdelivr.net/npm/jolt-physics@1.1.2/dist/jolt-physics.wasm-compat.js',
  load() { if (this.loading || !window.WebAssembly || URLP.get('phys') === '0') return this.loading; return this.loading = import(this.url).then(m => m.default()).then(J => { this.J = J; this.ready = true; }).catch(e => console.warn('Physics unavailable, using simple crashes:', e && e.message)); } };
const PL = { ROAD: 0, PROP: 1, RAG: 2, BIKE: 3, WRECK: 4 };
const SMASH = {   // size: half extents (box) or [radius, half height] (cyl) or radius (ball)
  carton: { sh: 'box', size: [0.27, 0.22, 0.27], m: 3, cols: ['#c79a62', '#b98a52', '#d4aa74'] },
  crate: { sh: 'box', size: [0.32, 0.17, 0.24], m: 5, cols: ['#a8733a', '#c28a4c', '#8f5f2e'] },
  pot: { sh: 'cyl', size: [0.2, 0.19], m: 4, cols: ['#b4582f', '#c46a3a', '#9c4a28'] },
  drum: { sh: 'cyl', size: [0.24, 0.36], m: 8, cols: ['#1d5fa8', '#c8321e', '#2f8a4e', '#e0a521'] },
  cone: { sh: 'cyl', size: [0.17, 0.3], m: 2, cols: ['#ff6a1f'] },
  ball: { sh: 'ball', size: 0.14, m: 1.5, cols: ['#ff7a2f', '#ffd23f', '#6fae45', '#d43c2c'] },
  coco: { sh: 'ball', size: 0.15, m: 2, cols: ['#5f9a3a', '#79ad45', '#8a6a3a'] },
  bale: { sh: 'box', size: [0.55, 0.28, 0.32], m: 12, cols: ['#d8b45a', '#c9a24a'] },
};
const SMASH_SETS = { market: ['crate', 'pot', 'ball', 'carton'], city: ['cone', 'carton', 'drum', 'crate'], basti: ['drum', 'pot', 'carton', 'crate'], sea: ['coco', 'cone', 'crate'], flyover: ['cone', 'drum'], hills: ['bale', 'drum', 'crate'] };
function smashGeo(k) {
  const K = SMASH[k], b = new Batch(), W = new THREE.Color('#ffffff'), D = new THREE.Color('#8d8d8d'), M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), add = (g, x, y, z, sx, sy, sz, c) => { M.compose(new THREE.Vector3(x, y, z), q0, new THREE.Vector3(sx, sy, sz)); b.add(g, M, c); };
  if (k === 'crate') { const [x, y, z] = K.size; add(UNIT_BOX, 0, 0, 0, x * 1.86, y * 1.8, z * 1.86, D); for (const h of [-0.62, 0, 0.62]) add(UNIT_BOX, 0, h * y, 0, x * 2, y * 0.42, z * 2, W); for (const a of [-1, 1]) for (const c of [-1, 1]) add(UNIT_BOX, a * x * 0.94, 0, c * z * 0.92, 0.05, y * 2, 0.05, D); }
  else if (k === 'carton') { const [x, y, z] = K.size; add(UNIT_BOX, 0, 0, 0, x * 2, y * 2, z * 2, W); add(UNIT_BOX, 0, 0, 0, x * 0.3, y * 2.02, z * 2.02, new THREE.Color('#e9dcb8')); }
  else if (k === 'bale') { const [x, y, z] = K.size; add(LAND.lump(new THREE.BoxGeometry(1, 1, 1, 4, 3, 3), 0.12, 3), 0, 0, 0, x * 2, y * 2, z * 2, W); for (const a of [-0.45, 0.45]) add(UNIT_BOX, a * x, 0, 0, 0.05, y * 2.08, z * 2.08, new THREE.Color('#b0503a')); }
  else if (k === 'cone') { const [r, h] = K.size; add(UNIT_BOX, 0, -h + 0.025, 0, r * 2.1, 0.05, r * 2.1, new THREE.Color('#3a3a3a')); const c = new THREE.CylinderGeometry(0.16, 1, 1, 12); add(c, 0, 0.02, 0, r * 0.85, h * 1.9, r * 0.85, W); add(new THREE.CylinderGeometry(0.62, 0.8, 1, 12), 0, 0.02, 0, r * 0.74, h * 0.42, r * 0.74, new THREE.Color('#fff')); }
  else if (k === 'pot') { const [r, h] = K.size, pr = [[0.35, -1], [0.8, -0.75], [1, -0.2], [0.85, 0.35], [0.5, 0.65], [0.5, 0.8], [0.66, 1], [0.4, 0.98], [0.01, 0.6]].map(([a, y]) => new THREE.Vector2(a * r, y * h)); add(new THREE.LatheGeometry(pr, 14), 0, 0, 0, 1, 1, 1, W); }
  else if (k === 'drum') { const [r, h] = K.size; add(new THREE.CylinderGeometry(1, 1, 1, 14), 0, 0, 0, r * 0.96, h * 2, r * 0.96, W); for (const y of [-0.98, -0.33, 0.33, 0.98]) add(new THREE.CylinderGeometry(1, 1, 1, 14), 0, y * h, 0, r, 0.05, r, D); }
  else add(new THREE.IcosahedronGeometry(1, 2), 0, 0, 0, K.size, K.size * 0.95, K.size, W);
  return b.build();
}
class PhysOps {
  constructor(race) {
    const J = this.J = PHYS.J, R = this.race = race, T = race.track; this.acc = 0; this.wrecks = new Map(); this.items = []; this.debris = []; this.group = new THREE.Group(); race.group.add(this.group); this.disp = []; this.combo = 0; this.comboT = 0;
    const st = new J.JoltSettings(), of = new J.ObjectLayerPairFilterTable(5), on = (a, b) => of.EnableCollision(a, b);
    on(PL.PROP, PL.ROAD); on(PL.PROP, PL.PROP); on(PL.PROP, PL.RAG); on(PL.PROP, PL.BIKE); on(PL.PROP, PL.WRECK); on(PL.RAG, PL.ROAD); on(PL.WRECK, PL.ROAD); on(PL.WRECK, PL.WRECK);
    const bi = new J.BroadPhaseLayerInterfaceTable(5, 2), b0 = new J.BroadPhaseLayer(0), b1 = new J.BroadPhaseLayer(1); for (let l = 0; l < 5; l++) bi.MapObjectToBroadPhaseLayer(l, l === PL.ROAD ? b0 : b1);
    st.mObjectLayerPairFilter = of; st.mBroadPhaseLayerInterface = bi; st.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bi, 2, of, 5); st.mMaxBodies = 2048; st.mMaxBodyPairs = 8192; st.mMaxContactConstraints = 4096; st.mMaxWorkerThreads = 0;
    this.jolt = new J.JoltInterface(st); J.destroy(st); J.destroy(b0); J.destroy(b1); this.sys = this.jolt.GetPhysicsSystem(); this.bi = this.sys.GetBodyInterface();
    this._v = new J.Vec3(0, 0, 0); this._v2 = new J.Vec3(0, 0, 0); this._r = new J.RVec3(0, 0, 0); this._q = new J.Quat(0, 0, 0, 1); { const g = new J.Vec3(0, -G * 1.45, 0); this.sys.SetGravity(g); J.destroy(g); }
    this.P = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.S = new THREE.Vector3(1, 1, 1);
    this.road(); this.kin = R.riders.map(() => { const b = this.body(this.box(0.34, 0.75, 1.0), this.P.set(0, -400, 0), this.Q.identity(), PL.BIKE, 0, 'kin'); b._p = new THREE.Vector3(0, -400, 0); return b; });
    if (R.def.id !== 'cliff-run' && !R.police) this.stacks(); this.parts();
  }
  // ── small wrappers ──
  box(x, y, z) { const J = this.J, h = new J.Vec3(x, y, z), s = new J.BoxShape(h, Math.min(0.03, x * 0.4, y * 0.4, z * 0.4)); J.destroy(h); return s; }
  body(shape, p, q, layer, mass, kind = 'dyn', fr = 0.7, re = 0.2) {
    const J = this.J, a = new J.RVec3(p.x, p.y, p.z), b = new J.Quat(q.x, q.y, q.z, q.w), c = new J.BodyCreationSettings(shape, a, b, kind === 'dyn' ? J.EMotionType_Dynamic : kind === 'kin' ? J.EMotionType_Kinematic : J.EMotionType_Static, layer);
    c.mFriction = fr; c.mRestitution = re; if (kind === 'dyn') { c.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; c.mMassPropertiesOverride.mMass = mass; c.mLinearDamping = 0.08; c.mAngularDamping = 0.25; c.mMaxLinearVelocity = 45; c.mMaxAngularVelocity = 22; if (layer !== PL.PROP) c.mMotionQuality = J.EMotionQuality_LinearCast; }
    const o = this.bi.CreateBody(c); J.destroy(a); J.destroy(b); J.destroy(c); this.bi.AddBody(o.GetID(), kind === 'dyn' && layer === PL.PROP ? J.EActivation_DontActivate : J.EActivation_Activate); return { o, id: o.GetID() };
  }
  kill(b) { this.bi.RemoveBody(b.id); this.bi.DestroyBody(b.id); }
  vel(b, v, w) { this._v.Set(v.x, v.y, v.z); this._v2.Set(w.x, w.y, w.z); this.bi.SetLinearAndAngularVelocity(b.id, this._v, this._v2); }
  get(b, p, q) { const a = b.o.GetPosition(), r = b.o.GetRotation(); p.set(a.GetX(), a.GetY(), a.GetZ()); q.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()); }
  put(b, p, q) { this._r.Set(p.x, p.y, p.z); this._q.Set(q.x, q.y, q.z, q.w); this.bi.SetPositionAndRotation(b.id, this._r, this._q, this.J.EActivation_DontActivate); }
  // the road, its verges (or the hillside) and walls at the building line, as one static mesh
  road() {
    const J = this.J, T = this.race.track, W = this.race.world, hills = !!W.hS, end = T.p2p ? T.finS + 140 : T.L, tl = new J.TriangleList(), rows = [], step = 3, A = new J.Vec3(0, 0, 0), B = new J.Vec3(0, 0, 0), C = new J.Vec3(0, 0, 0), t = new J.Triangle(A, B, C), sw = (SIDEWALK[W.theme] ?? 2) + 0.5;
    const tri = (a, b, c) => { for (const [i, p] of [[0, a], [1, b], [2, c]]) { const f = t.get_mV(i); f.x = p.x; f.y = p.y; f.z = p.z; } tl.push_back(t); };
    for (let s = T.p2p ? -40 : 0; s <= end + 0.01; s += step) { const w = T.wAt(s) / 2, y = T.yAt(s), r = [], off = hills ? [-w - 24, -w - 13, -w - 5, -w, w, w + 5, w + 13, w + 24] : [-w - sw, -w - sw, -w, w, w + sw, w + sw];
      off.forEach((d, i) => { const p = T.pos(s, d, new THREE.Vector3(), 0); if (hills && Math.abs(d) > w + 1) p.y = Math.max(W.hillH(p.x, p.z), y - 60); if (!hills && (i === 0 || i === 5)) p.y += 3.5; r.push(p); }); rows.push(r); }
    for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i]; if (T.pit && T.pitAt(i * step)) continue; for (let k = 0; k < a.length - 1; k++) { tri(a[k], b[k], b[k + 1]); tri(a[k], b[k + 1], a[k + 1]); tri(a[k], b[k + 1], b[k]); tri(a[k], a[k + 1], b[k + 1]); } }
    const ms = new J.MeshShapeSettings(tl), res = ms.Create(); if (res.HasError()) throw new Error('road mesh: ' + res.GetError().c_str()); this.body(res.Get(), this.P.set(0, 0, 0), this.Q.identity(), PL.ROAD, 0, 'static', 0.85, 0.15);
    J.destroy(ms); J.destroy(tl); for (const x of [A, B, C, t]) J.destroy(x);
  }
  shape(k) { const J = this.J, K = SMASH[k]; return K.sh === 'box' ? this.box(...K.size) : K.sh === 'ball' ? new J.SphereShape(K.size) : new J.CylinderShape(K.size[1], K.size[0], 0.02); }
  // ── roadside stacks ──
  stacks() {
    const R = this.race, T = R.track, W = R.world, r = mulberry32(T.def.id.length * 97 + 5), set = SMASH_SETS[W.theme] || SMASH_SETS.city, end = T.p2p ? T.finS - 60 : T.L - 30, near = (a, s, m) => (a || []).some(x => Math.abs(T.wrapD((x.s ?? x) - s)) < m), shapes = {}, list = {}; let n = 0; const max = R.game.quality === 'high' ? 300 : 170, gap = Math.max(34, end / (max / 6.5));
    for (let s = 70; s < end && n < max; s += gap * (0.75 + r() * 0.5)) { const w = T.wAt(s) / 2;
      if (near(W.obstacles.filter(o => o.kind !== 'traffic'), s, 9) || near(T.kickers, s, 26) || near(T.nitros, s, 16) || near(T.nakas, s, 30) || (T.shortcuts || []).some(c => s > c.s0 - 14 && s < c.s1 + 14) || T.gapAt(s) || T.stairDir(s) || T.inWater(s, 0) || T.bumps.some(b => s > b.s - 12 && s < b.s + (b.len || 4) + 12) || (T.pit && s > T.pit[0] - 40)) continue;
      const sd = r() < 0.5 ? -1 : 1, k = set[Math.floor(r() * set.length)], K = SMASH[k], d0 = sd * (w - (K.sh === 'box' ? 1.25 : 1.05)), hx = K.sh === 'box' ? K.size[0] : K.sh === 'ball' ? K.size : K.size[0], hy = K.sh === 'box' ? K.size[1] : K.sh === 'ball' ? K.size : K.size[1], q = new THREE.Quaternion().setFromAxisAngle(UP, T.yawAt(s) + (k === 'bale' ? Math.PI / 2 : 0)); shapes[k] = shapes[k] || this.shape(k);
      const rowsN = k === 'cone' ? [5] : K.sh === 'ball' ? [4, 3, 2] : k === 'drum' ? [3, 2, 1] : [3, 2, 1], pit = hx * 2.06;   // cones in a line, everything else a pyramid along the kerb
      rowsN.forEach((cnt, row) => { for (let i = 0; i < cnt && n < max; i++) { const sp = k === 'cone' ? 1.5 : pit, ds = (i - (cnt - 1) / 2) * sp, p = T.pos(s + ds, d0, new THREE.Vector3(), 0), it = { k, s: s + ds, p: p.clone(), q: q.clone(), hit: false };
        p.y = T.yAt(s + ds) + hy + row * hy * (K.sh === 'ball' ? 1.62 : 2.01) + 0.004; it.p.copy(p); it.b = this.body(shapes[k], p, q, PL.PROP, K.m, 'dyn', 0.6, k === 'cone' || K.sh === 'ball' ? 0.45 : 0.2); (list[k] = list[k] || []).push(it); this.items.push(it); n++; } }); }
    this.im = {}; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), c = new THREE.Color(); this.disp.push(mat);
    for (const k in list) { const g = smashGeo(k), im = new THREE.InstancedMesh(g, mat, list[k].length); im.frustumCulled = false; im.castShadow = R.game.quality === 'high'; im.receiveShadow = true; this.group.add(im); this.im[k] = im; this.disp.push(g, im); list[k].forEach((it, i) => { it.i = i; im.setColorAt(i, c.set(SMASH[k].cols[Math.floor(r() * SMASH[k].cols.length)])); im.setMatrixAt(i, this.M.compose(it.p, it.q, this.S)); }); }
  }
  // ── bits that come off a bike (and a chappal or two) ──
  parts() {
    const D = [['#c9ccd2', 0.07, 0.045, 0.02], ['#ff8a1f', 0.04, 0.03, 0.03], ['#f4f1e4', 0.12, 0.05, 0.01], ['#26262a', 0.05, 0.015, 0.13], ['#8a4a28', 0.05, 0.015, 0.13], ['#ffd23f', 0.06, 0.06, 0.05], ['#b9bec6', 0.02, 0.02, 0.16], ['#d63a2a', 0.09, 0.02, 0.06]], n = 32, mat = new THREE.MeshLambertMaterial(), im = this.dm = new THREE.InstancedMesh(UNIT_BOX, mat, n); im.frustumCulled = false; this.group.add(im); this.disp.push(mat, im); const c = new THREE.Color();
    for (let i = 0; i < n; i++) { const d = D[i % D.length], b = this.body(this.box(d[1], d[2], d[3]), this.P.set(i, -300, 0), this.Q.identity(), PL.PROP, 0.6, 'dyn', 0.5, 0.45); this.bi.RemoveBody(b.id); this.debris.push({ b, on: false, t: 0, s: new THREE.Vector3(d[1] * 2, d[2] * 2, d[3] * 2) }); im.setColorAt(i, c.set(d[0])); im.setMatrixAt(i, this.M.makeScale(0, 0, 0)); }
  }
  scatter(p, v, n) { for (let k = 0; k < n; k++) { const o = this.debris[this.di = ((this.di || 0) + 1) % this.debris.length]; if (!o.on) this.bi.AddBody(o.b.id, this.J.EActivation_Activate); o.on = true; o.t = 0; this.P.copy(p); this.P.x += (Math.random() - 0.5) * 0.8; this.P.y += 0.4 + Math.random() * 0.5; this.P.z += (Math.random() - 0.5) * 0.8; this.put(o.b, this.P, this.Q.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0))); this.bi.ActivateBody(o.b.id);
    this.vel(o.b, this.V.set(v.x * 0.8 + (Math.random() - 0.5) * 7, 3 + Math.random() * 6, v.z * 0.8 + (Math.random() - 0.5) * 7), { x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 30, z: (Math.random() - 0.5) * 30 }); } }
  // ── a rider goes down ──
  startWreck(r) {
    const W = r.wreck, rig = r.rig, T = this.race.track, yaw = T.yawAt(r.s) + r.psi, v = Math.max(7, r.v), fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw), roll = r.lean >= 0 ? 1 : -1, big = W.big, rec = { r };
    rig.root.updateMatrixWorld(true); const q0 = rig.body.getWorldQuaternion(new THREE.Quaternion()), c = rig.body.localToWorld(new THREE.Vector3(0, 0.52, 0)); if (c.y < T.yAt(r.s) + 0.55) c.y = T.yAt(r.s) + 0.55;
    rec.bike = this.body(this.box(0.2, 0.4, 0.88), c, q0, PL.WRECK, 110, 'dyn', 0.6, 0.14); rec.rel = rig.root.getWorldQuaternion(new THREE.Quaternion()).premultiply(q0.clone().invert());
    const side = W.bike.vd; this.vel(rec.bike, this.V.set(fx * v * 0.75 + lx * side, big ? 2.2 + v * 0.1 : 0.9, fz * v * 0.75 + lz * side), { x: fx * -roll * (big ? 6 : 3) + (Math.random() - 0.5) * (big ? 5 : 1), y: (Math.random() - 0.5) * 5, z: fz * -roll * (big ? 6 : 3) + (Math.random() - 0.5) * (big ? 5 : 1) });
    if (rig.rm && W.rg) { const RP = rig.rfit.pelvis; rig.body.localToWorld(W.rg.position.set(RP[0], RP[1], RP[2])); W.rg.quaternion.copy(q0); W.rg.updateMatrixWorld(true); }   // his model already hangs off the wreck group: put that where the bike had him
    if (rig.rm && W.rg) this.ragdoll(rec, r, { x: fx * v * 0.92 + lx * W.rider.vd, y: 2.6 + v * 0.09, z: fz * v * 0.92 + lz * W.rider.vd }, { x: lx * (2 + v * 0.16), y: (Math.random() - 0.5) * 3, z: lz * (2 + v * 0.16) }, q0);
    this.scatter(c, this.V.set(fx * v, 0, fz * v).clone(), r.isPlayer ? 8 : 5); this.wrecks.set(r, rec); W.phys = rec;
  }
  // eleven capsules on ball joints with limits, fitted to the pose he was in when he came off
  ragdoll(rec, r, v, w, q0) {
    const J = this.J, rm = r.rig.rm, B = rm.b, wp = (n) => B[n].getWorldPosition(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0), parts = rec.parts = [], cons = rec.cons = [], by = {}, hd = wp('Head'), nk = wp('neck_01'), top = hd.clone().addScaledVector(hd.clone().sub(nk).normalize(), 0.17);
    const seg = (n, bone, a, b, rad, m, par, cone, tw) => { const dir = b.clone().sub(a), len = dir.length(); dir.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(up, dir), mid = a.clone().lerp(b, 0.5), sh = new J.CapsuleShape(Math.max(0.02, len / 2 - rad * 0.7), rad), o = this.body(sh, mid, q, PL.RAG, m, 'dyn', 0.65, 0.12); this.vel(o, v, w);
      const e = by[n] = { b: o, bone: B[bone], off: q.clone().invert().multiply(B[bone].getWorldQuaternion(new THREE.Quaternion())), a0: a.clone().sub(mid).applyQuaternion(q.clone().invert()) }; parts.push(e);
      if (par) { const s = new J.SwingTwistConstraintSettings(), pl = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); pl.addScaledVector(dir, -pl.dot(dir)).normalize(); s.mSpace = J.EConstraintSpace_WorldSpace; this._r.Set(a.x, a.y, a.z); s.mPosition1 = this._r; s.mPosition2 = this._r; this._v.Set(dir.x, dir.y, dir.z); s.mTwistAxis1 = this._v; s.mTwistAxis2 = this._v; this._v2.Set(pl.x, pl.y, pl.z); s.mPlaneAxis1 = this._v2; s.mPlaneAxis2 = this._v2;
        s.mNormalHalfConeAngle = cone; s.mPlaneHalfConeAngle = cone; s.mTwistMinAngle = -tw; s.mTwistMaxAngle = tw; s.mMaxFrictionTorque = 2.5; const k = s.Create(by[par].b.o, o.o); this.sys.AddConstraint(k); cons.push(k); J.destroy(s); } };
    const pel = wp('pelvis'), sp = wp('spine_02'); seg('pelvis', 'pelvis', pel, sp, 0.12, 16); seg('chest', 'spine_02', sp, nk, 0.14, 22, 'pelvis', 0.5, 0.35); seg('head', 'neck_01', nk, top, 0.095, 5, 'chest', 0.6, 0.6);
    for (const s of ['l', 'r']) { seg('ua' + s, 'upperarm_' + s, wp('upperarm_' + s), wp('lowerarm_' + s), 0.045, 3, 'chest', 1.5, 0.8); seg('la' + s, 'lowerarm_' + s, wp('lowerarm_' + s), wp('hand_' + s), 0.04, 2, 'ua' + s, 1.1, 0.4); seg('th' + s, 'thigh_' + s, wp('thigh_' + s), wp('calf_' + s), 0.07, 9, 'pelvis', 1.0, 0.4); seg('ca' + s, 'calf_' + s, wp('calf_' + s), wp('foot_' + s), 0.055, 5, 'th' + s, 1.0, 0.25); }
    rec.rgq = by.pelvis.b.o.GetRotation(); rec.pq = new THREE.Quaternion(); { const p = new THREE.Vector3(); this.get(by.pelvis.b, p, rec.pq); } rec.rgRel = rec.pq.clone().invert().multiply(q0); rec.pel = by.pelvis;
    rec.keep = ['spine_01', 'spine_03', 'Head', 'clavicle_l', 'clavicle_r', 'hand_l', 'hand_r', 'foot_l', 'foot_r'].filter(n => B[n]).map(n => [B[n], B[n].quaternion.clone()]);
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = new THREE.Vector3(), W = r.wreck;
    r.rig.ragPose = () => { for (const [b, q] of rec.keep) b.quaternion.copy(q); qb.copy(W.rg.quaternion).invert(); for (const e of parts) { this.get(e.b, pa, qa); qa.multiply(e.off).premultiply(qb); e.bone.parent.updateWorldMatrix(true, false); e.bone.quaternion.copy(qa.premultiply(e.bone.parent.getWorldQuaternion(this.Q).invert())); e.bone.updateMatrixWorld(true); } };
  }
  poseWreck(r) {
    const W = r.wreck, rec = W.phys, T = this.race.track, P = this.P, Q = this.Q; this.get(rec.bike, P, Q); r.rig.root.quaternion.copy(Q).multiply(rec.rel); r.rig.root.position.copy(P).sub(this.V.set(0, 0.52, 0).applyQuaternion(Q));
    const track = (o, p, vv) => { for (let i = 0; i < 2; i++) { const c = T.pos(o.s, 0, this.V, 0), y = T.yawAt(o.s); o.s += (p.x - c.x) * Math.sin(y) + (p.z - c.z) * Math.cos(y); o.d = (p.x - c.x) * Math.cos(y) - (p.z - c.z) * Math.sin(y); } o.y = p.y; o.vs = vv; };   // the takedown camera follows track coordinates
    const lv = rec.bike.o.GetLinearVelocity(); track(W.bike, P, Math.hypot(lv.GetX(), lv.GetZ())); if (!rec.pel) return;
    this.get(rec.pel.b, P, Q); W.rg.quaternion.copy(Q).multiply(rec.rgRel); W.rg.position.copy(rec.pel.a0).applyQuaternion(Q).add(P); track(W.rider, W.rg.position, 0);
  }
  endWreck(r) { const rec = this.wrecks.get(r); if (!rec) return; this.wrecks.delete(r); r.rig.ragPose = null; for (const c of rec.cons || []) this.sys.RemoveConstraint(c); for (const e of rec.parts || []) this.kill(e.b); this.kill(rec.bike); }
  update(dt) {
    const R = this.race, T = R.track, H = 1 / 60, Pl = R.player; this.acc = Math.min(this.acc + dt, H * 3); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    while (this.acc >= H - 1e-6) { this.acc -= H;
      R.riders.forEach((r, i) => { const b = this.kin[i], gone = r.eliminated || r.crashed || r.invuln > 1.2; if (gone) this.P.set(i * 3, -400, 0); else T.pos(r.s, r.d, this.P, r.y - T.yAt(r.s) + 0.78); this.Q.setFromAxisAngle(UP, gone ? 0 : T.yawAt(r.s) + r.psi);
        if (b._p.distanceToSquared(this.P) > 9) this.put(b, this.P, this.Q); else { this._r.Set(this.P.x, this.P.y, this.P.z); this._q.Set(this.Q.x, this.Q.y, this.Q.z, this.Q.w); this.bi.MoveKinematic(b.id, this._r, this._q, H); } b._p.copy(this.P); });
      this.jolt.Step(H, 1); }
    // stacks: move what moved, score what you hit, set them up again before the next lap
    let dirty = null;
    for (const it of this.items) { const rel = T.wrapD(it.s - Pl.s);
      if (it.hit && !T.p2p && rel > 140 && rel < 260) { it.hit = it.far = false; this.put(it.b, it.p, it.q); this.vel(it.b, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }); this.bi.DeactivateBody(it.b.id); this.im[it.k].setMatrixAt(it.i, this.M.compose(it.p, it.q, this.S)); (dirty = dirty || new Set()).add(it.k); continue; }
      if (it.far || !it.b.o.IsActive()) continue; if (Math.abs(rel) > 170) { if (it.hit) { it.far = true; this.bi.DeactivateBody(it.b.id); } continue; }
      this.get(it.b, this.P, this.Q); if (this.P.y < -80) { it.far = true; this.bi.DeactivateBody(it.b.id); }
      this.im[it.k].setMatrixAt(it.i, this.M.compose(this.P, this.Q, this.S)); (dirty = dirty || new Set()).add(it.k);
      if (!it.hit) { const lv = it.b.o.GetLinearVelocity(), sp = Math.hypot(lv.GetX(), lv.GetY(), lv.GetZ()); if (sp > 2.2) { it.hit = true; this.onSmash(it, Math.abs(rel) < 4.5 && !Pl.crashed && Math.abs(Pl.d - (it.d0 ?? Pl.d)) < 9, sp); } } }
    if (dirty) for (const k of dirty) this.im[k].instanceMatrix.needsUpdate = true;
    let dd = false; this.debris.forEach((o, i) => { if (!o.on) return; dd = true; o.t += dt; if (o.t > 6) { o.on = false; this.bi.RemoveBody(o.b.id); this.dm.setMatrixAt(i, this.M.makeScale(0, 0, 0)); return; } this.get(o.b, this.P, this.Q); this.dm.setMatrixAt(i, this.M.compose(this.P, this.Q, o.s)); }); if (dd) this.dm.instanceMatrix.needsUpdate = true;
  }
  onSmash(it, mine, sp) {
    const R = this.race, P = R.player; if (!mine) return; const first = this.comboT <= 0; this.combo++; this.comboT = 1.1; R.score.smashed = (R.score.smashed || 0) + 1; P.v *= 0.992; P.boost = Math.min(100, P.boost + 1.2); R.award('stunts', 4);
    AUDIO.thud(clamp(sp / 26, 0.2, 0.7) * (first ? 1 : 0.4)); if (first) { R.rumble(0.45, 0.15); R.game.shake(0.22); R.game.comicPop(pickOne(['TOD PHOD!', 'DHADAAM!', 'HATO HATO!', 'KHATAAK!']), P, 1, '#ffc21a'); if (FXK.ready) FXK.play('hit', it.p, 0.1); }
    if (R.combat) for (let i = 0; i < 4; i++) R.combat.mud.emit(it.p.x, it.p.y, it.p.z, (Math.random() - 0.5) * 6, 1 + Math.random() * 4, (Math.random() - 0.5) * 6, 0.6, 0.12, 0.04, C_GRIT, 1, 1, 9);
  }
  dispose() { for (const r of [...this.wrecks.keys()]) this.endWreck(r); this.group.removeFromParent(); this.disp.forEach(d => d.dispose()); const J = this.J; for (const x of [this._v, this._v2, this._r, this._q]) J.destroy(x); J.destroy(this.jolt); }
}
function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
