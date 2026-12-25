'use strict';
/* 공용 수학 · 난수 · 노이즈 · 지오메트리 조립기 */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; // 표준편차 약 0.57
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
const fbm2 = (x, y) => noise2(x, y) * .5 + noise2(x * 2.1 + 7, y * 2.1 + 3) * .3 + noise2(x * 4.3 + 1, y * 4.3 + 9) * .2;

/* 여러 도형을 하나의 지오메트리로 합친다 (정점색 + 선택 속성) */
class GB {
  constructor(extra = []) { this.p = []; this.n = []; this.c = []; this.i = []; this.extra = extra = ['mt', ...extra]; this.x = {}; for (const e of extra) this.x[e] = []; this.d = {}; }
  /* 이후 추가하는 부품의 기본값 (재질 등) */
  set(d) { this.d = d; return this; }
  add(geo, o = {}) {
    o = { mt: 6, ...this.d, ...o }; let m = o.m || new THREE.Matrix4().compose(
      new THREE.Vector3(...(o.at || [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]), o.order || 'XYZ')),
      new THREE.Vector3(...(o.s || [1, 1, 1])));
    if (o.pm) m = o.pm.clone().multiply(m);
    const nm = new THREE.Matrix3().getNormalMatrix(m), base = this.p.length / 3;
    const P = geo.attributes.position, N = geo.attributes.normal, v = new THREE.Vector3(), col = new THREE.Color(o.c ?? 0xffffff);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k); v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      const s = 1 + (hash2(Math.round(v.x * 97), Math.round(v.y * 97 + v.z * 57)) - .5) * (o.vary ?? .05);
      this.c.push(col.r * s, col.g * s, col.b * s);
      v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      if (o.wf) o.wf(this.x, this.p.length / 3 - 1, this.p); for (const e of this.extra) { const q = this.x[e]; if (q.length < this.p.length / 3) q.push(o[e] ?? 0); }
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  rbox(w, h, d, r, o) { return this.add(rboxG(w, h, d, r), o); }
  slab(pts, w, bev, o, seg) { return this.add(slabG(pts, w, bev, seg), o); }
  cyl(r1, r2, h, seg, o) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), o); }
  sph(r, a, b, o) { return this.add(new THREE.SphereGeometry(r, a, b), o); }
  lathe(pts, seg, o) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), o); }
  /* 두 점을 잇는 막대 */
  beam(a, b, w, h, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1));
    return this.add(o.round ? new THREE.CylinderGeometry(w, h, L, o.round).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, L), { ...o, m });
  }
  build(instanced) {
    const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    for (const e of this.extra) g.setAttribute(e, new THREE.Float32BufferAttribute(this.x[e], 1));
    g.setIndex(this.i); return g;
  }
}

/* 타일링되는 노이즈 텍스처 (지형·바다·연기 공용) */
function makeNoiseTexture(size = 256) {
  const d = new Uint8Array(size * size * 4);
  const value = (x, y, f, o) => {
    const X = x / size * f, Y = y / size * f, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash2((a % f) + o * 131, (b % f) + o * 57);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
  const tile = (x, y, f, o) => { // 격자 무늬가 보이지 않는 그래디언트 노이즈
    const X = x / size * f, Y = y / size * f, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi, q = t => t * t * t * (t * (t * 6 - 15) + 10);
    const g = (i, j) => { const a = hash2(((xi + i) % f) + o * 131, ((yi + j) % f) + o * 57) * TAU; return Math.cos(a) * (fx - i) + Math.sin(a) * (fy - j); }, u = q(fx), v = q(fy);
    return clamp(.5 + .85 * lerp(lerp(g(0, 0), g(1, 0), u), lerp(g(0, 1), g(1, 1), u), v), 0, 1);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = (y * size + x) * 4;
    d[k] = 255 * clamp(.5 + 1.35 * (tile(x, y, 6, 1) * .5 + tile(x, y, 13, 2) * .27 + tile(x, y, 29, 3) * .15 + tile(x, y, 61, 4) * .08 - .5), 0, 1);
    d[k + 1] = 255 * clamp(.5 + 1.35 * (tile(x, y, 14, 5) * .5 + tile(x, y, 31, 6) * .3 + tile(x, y, 62, 7) * .2 - .5), 0, 1);
    d[k + 2] = 255 * value(x, y, 64, 8);
    d[k + 3] = 255 * hash2(x, y);
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const TIME = { value: 0 };           // 모든 셰이더가 공유하는 시간
let NOISE = null;                    // makeNoiseTexture 결과
const FOG = { color: new THREE.Color(0x8a9394), density: .0031 };
