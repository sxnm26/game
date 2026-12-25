'use strict';
/* 형상 생성: 거리 함수(SDF)를 곡면으로 바꾸는 도구와 깎은 모서리 부품 */
const SD = {
  smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
  smax(a, b, k) { return -SD.smin(-a, -b, k); },
  /* 양 끝 반지름이 다른 캡슐 */
  cap(x, y, z, A, B, r1, r2) { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - (r1 + (r2 - r1) * t); },
  ell(x, y, z, c, r) { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k0 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; },
  box(x, y, z, c, h, r) { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r; },
  /* 표면망(surface nets) */
  mesh(f, lo, hi, st) {
    const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / st) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), at = (i, j, k) => (k * Y + j) * X + i;
    for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[at(i, j, k)] = f(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st);
    const id = new Int32Array(X * Y * Z).fill(-1), p = [], nr = [], ix = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Array(8);
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
      let a = 0, b = 0, d = 0, q = 0; for (const [s, t] of E) if ((v[s] < 0) !== (v[t] < 0)) { const u = v[s] / (v[s] - v[t]); a += lerp(s & 1, t & 1, u); b += lerp(s >> 1 & 1, t >> 1 & 1, u); d += lerp(s >> 2, t >> 2, u); q++; }
      let x = lo[0] + (i + a / q) * st, y = lo[1] + (j + b / q) * st, z = lo[2] + (k + d / q) * st; const e = st * .45, g = () => { const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), L = Math.hypot(gx, gy, gz) || 1; return [gx / L, gy / L, gz / L]; };
      let N = g(); const w = clamp(f(x, y, z), -st * .5, st * .5); x -= N[0] * w; y -= N[1] * w; z -= N[2] * w; N = g(); id[at(i, j, k)] = p.length / 3; p.push(x, y, z); nr.push(...N);
    }
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c); };
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const s = F[at(i, j, k)] < 0;
      if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
      if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
      if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(ix); return g;
  },
};
/* 모서리를 깎은 상자 */
function rboxG(w, h, d, r) {
  r = Math.min(r, w * .49, h * .49, d * .49); const p = [], n = [], ix = [], H = [w / 2, h / 2, d / 2];
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, b = p.length / 3, U = [-H[u], -H[u] + r, H[u] - r, H[u]], V = [-H[v], -H[v] + r, H[v] - r, H[v]];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = [0, 0, 0], m = [0, 0, 0], eu = i === 0 ? -1 : i === 3 ? 1 : 0, ev = j === 0 ? -1 : j === 3 ? 1 : 0, e = Math.abs(eu) + Math.abs(ev), k = e ? r * (e === 1 ? .293 : .423) : 0; q[u] = U[i] - eu * k; q[v] = V[j] - ev * k; q[ax] = s * (H[ax] - k); m[u] = eu; m[v] = ev; m[ax] = s; const L = Math.hypot(...m); p.push(...q); n.push(m[0] / L, m[1] / L, m[2] / L); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = b + j * 4 + i; if (s > 0) ix.push(a, a + 1, a + 5, a, a + 5, a + 4); else ix.push(a, a + 5, a + 1, a, a + 4, a + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
/* 옆모습(z,y 점 목록)을 두께 w로 뽑아내고 모서리를 둥글린다 */
function slabG(pts, w, bev, seg = 2) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.0005, w - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, -(w - 2 * bev) / 2);
  const P = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < P.count; k++) { const a = P.getX(k), b = P.getY(k), c = P.getZ(k), d = N.getX(k), e = N.getY(k), f = N.getZ(k); P.setXYZ(k, -c, b, a); N.setXYZ(k, -f, e, d); } return smoothG(g, .75);
}
/* 같은 자리의 정점 법선을 (꺾임이 완만하면) 합쳐 매끈하게 */
function smoothG(g, cos) {
  const P = g.attributes.position, N = g.attributes.normal, M = new Map(), key = k => `${Math.round(P.getX(k) * 5e3)},${Math.round(P.getY(k) * 5e3)},${Math.round(P.getZ(k) * 5e3)}`, out = new Float32Array(P.count * 3); for (let k = 0; k < P.count; k++) { const q = key(k); if (!M.has(q)) M.set(q, []); M.get(q).push(k); }
  for (const L of M.values()) for (const a of L) { let x = 0, y = 0, z = 0; for (const b of L) if (N.getX(a) * N.getX(b) + N.getY(a) * N.getY(b) + N.getZ(a) * N.getZ(b) > 1 - cos) { x += N.getX(b); y += N.getY(b); z += N.getZ(b); } const l = Math.hypot(x, y, z) || 1; out[a * 3] = x / l; out[a * 3 + 1] = y / l; out[a * 3 + 2] = z / l; } N.array.set(out); return g;
}
/* 매개변수 곡면 f(u,v) → [x,y,z] */
function surfG(f, nu, nv) {
  const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return smoothG(g, .999);
}
