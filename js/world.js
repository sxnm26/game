'use strict';
/* 오마하 해변: 지형, 장애물, 엄폐물, 충돌/사선 판정, 바다
   좌표계 — x: 해안선 방향, z: 내륙 방향(+), y: 높이. 해수면 y=0, 물가 z≈0 */
const Z = { LAND: -38, SHINGLE: 143, WIRE: 159, HEDGE: 318 };
const GULLY = [-25, 50, -118];                         // 절벽을 오르는 골짜기(돌파구)
const CASES = [{ x: -66, name: '서쪽 토치카' }, { x: 12, name: '중앙 토치카' }, { x: 92, name: '동쪽 토치카' }];
const NESTS = [-104, -88, -46, -8, 28, 70, 112, 132];

const World = {
  X0: -240, X1: 240, dx: .8, zs: [], H: null, B: null, chunks: [], cols: [], covers: [], mines: [], gaps: [], craters: [],

  crest(x) { return 238 + (noise2(x * .02 + 40, 3) - .5) * 14; },
  gullyF(x) { let g = 0; for (const c of GULLY) g = Math.max(g, Math.exp(-(((x - c) / 6.5) ** 2))); return g; },
  base(x, z) {
    let y = z < 0 ? z * .028 : Math.min(z, 141) * .0145;
    const f = sstep(-90, -10, z) * (1 - sstep(125, 140, z));
    if (f > 0) y += (fbm2(x * .018, z * .055) - .5) * .85 * f + Math.sin(z * .12 + noise2(x * .02, 5) * 6) * .13 * f;
    y += 2.35 * sstep(140.5, 145.5, z) - .55 * sstep(147, 156, z);
    if (z > 150) {
      y += (fbm2(x * .05, z * .05) - .5) * 1.1 * sstep(150, 165, z);
      const cr = this.crest(x), bz = cr - 46, g = this.gullyF(x), top = 25 + (noise2(x * .015, 9) - .5) * 6;
      const steep = sstep(bz, bz + 52, z), path = clamp((z - bz + 8) / 62, 0, 1);
      y += top * lerp(steep, path * .96, g);
      y += (fbm2(x * .06 + 5, z * .06) - .5) * 3 * steep * (1 - steep) * 3.2 * (1 - g);
      const dr = Math.exp(-(((x - 185) / 24) ** 2)); y -= top * .7 * steep * dr;     // 비에르빌 계곡(통로)
      y += (fbm2(x * .02, z * .02) - .5) * 3 * sstep(260, 300, z);
      y += 1.7 * Math.exp(-(((z - Z.HEDGE - (noise2(x * .03, 1) - .5) * 6) / 2.2) ** 2)) * (noise2(x * .06, 77) > .3 ? 1 : 0);
    }
    return y;
  },
  trenchZ(x) { const t = Math.abs(((x / 17) % 2 + 2) % 2 - 1); return this.crest(x) + (t - .5) * 4; },
  trenchD(x) { return 1.75 * (1 - sstep(.18, .5, this.gullyF(x))) * sstep(-128, -122, x) * (1 - sstep(146, 152, x)); },

  build() {
    const zs = this.zs; let z = -90;
    while (z < 362) { zs.push(z); z += z < -12 ? 3 : z < 138 ? 1.6 : z < 158 ? .8 : z < 222 ? 1.8 : z < 256 ? .7 : 3; }
    this.NZ = zs.length; this.NX = Math.round((this.X1 - this.X0) / this.dx) + 1; this.Z0 = zs[0]; this.Z1 = zs[this.NZ - 1];
    this.lut = new Uint16Array(Math.ceil((this.Z1 - this.Z0) / .5) + 2);
    for (let i = 0, r = 0; i < this.lut.length; i++) { const zz = this.Z0 + i * .5; while (r < this.NZ - 2 && zs[r + 1] <= zz) r++; this.lut[i] = r; }
    const { NX, NZ } = this; this.H = new Float32Array(NX * NZ); this.B = new Float32Array(NX * NZ);
    for (const c of CASES) { c.z = this.crest(c.x) - 8; c.floor = this.base(c.x, c.z - 3.4) + .05; c.door = c.x + 1.5; }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = this.X0 + i * this.dx, zz = zs[j]; let y = this.base(x, zz), b = 0;
      if (zz > 215 && zz < 262) {
        const tz = this.trenchZ(x), d = this.trenchD(x), f = 1 - sstep(.85, 1.6, Math.abs(zz - tz));
        if (d > .05 && f > 0) { y = lerp(y, this.base(x, tz) - d, f); b = f * Math.min(1, d); }
        else if (d > .05) b = .7 * (1 - sstep(1.6, 4, Math.abs(zz - tz)));
        for (const c of CASES) {
          const tf = this.base(c.door, this.trenchZ(c.door)) - 1.75, tzc = this.trenchZ(c.door);
          if (Math.abs(x - c.door) < 1.9 && zz > c.z + 2 && zz < tzc + .5) { y = Math.min(y, lerp(c.floor, tf, clamp((zz - c.z - 3) / (tzc - c.z - 3), 0, 1))); b = 1; }
          if (Math.abs(x - c.x) < 4.7 && Math.abs(zz - c.z) < 3.3) { y = c.floor; b = .8; }
        }
      }
      for (const nx of NESTS) {
        const nz = this.crest(nx) - 5, r = hyp(x - nx, zz - nz);
        if (r < 4) { const p = this.base(nx, nz) - .55; y = lerp(y, p, 1 - sstep(1.7, 3, r)); b = Math.max(b, 1 - sstep(2, 4, r)); }
      }
      this.H[j * NX + i] = y; this.B[j * NX + i] = b;
    }
    const R = mulberry(606);
    for (let k = 0; k < 95; k++) this.crater(lerp(-215, 215, R()), k < 55 ? lerp(12, 134, R()) : k < 72 ? lerp(163, 205, R()) : lerp(262, 312, R()), 1.7 + R() * 2.2, true);
  },
  row(z) { let r = this.lut[clamp((z - this.Z0) * 2 | 0, 0, this.lut.length - 1)]; while (r < this.NZ - 2 && this.zs[r + 1] < z) r++; return r; },
  h(x, z) {
    if (z < this.Z0) return z * .028;
    x = clamp(x, this.X0, this.X1 - .01); z = Math.min(z, this.Z1 - .01);
    const fx = (x - this.X0) / this.dx, i = fx | 0, u = fx - i, r = this.row(z), v = (z - this.zs[r]) / (this.zs[r + 1] - this.zs[r]), k = r * this.NX + i, H = this.H;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + this.NX] * (1 - u) + H[k + this.NX + 1] * u) * v;
  },
  crater(x, z, r, init) {
    if (z < this.Z0 + 4) return;
    for (const c of CASES) if (Math.abs(x - c.x) < 6 + r && Math.abs(z - c.z) < 6 + r) return;
    const { NX, NZ, zs } = this, R = r * 1.9, i0 = Math.max(0, Math.floor((x - R - this.X0) / this.dx)), i1 = Math.min(NX - 1, Math.ceil((x + R - this.X0) / this.dx));
    const nearTrench = z > 222 && z < 256, dep = r * (nearTrench ? .12 : .42);
    for (let j = this.row(Math.max(z - R, this.Z0)); j < NZ && zs[j] < z + R; j++) for (let i = i0; i <= i1; i++) {
      const d = hyp(this.X0 + i * this.dx - x, zs[j] - z) / r, k = j * NX + i;
      if (d < 1.9) {
        const o = this.H[k], n = o + (d < 1 ? -dep * (1 - d * d) : dep * .28 * Math.sin((d - 1) / .9 * Math.PI));
        this.H[k] = Math.max(n, this.base(this.X0 + i * this.dx, zs[j]) - 2.4); this.B[k] = Math.min(1, this.B[k] + (1 - d / 1.9) * 1.1);
      }
    }
    if (r > 1.6 && z > 4 && z < 137) this.addCover({ x, z: z - .1, cap: r > 2.6 ? 5 : 3, n: 0, kind: 'crater' });
    if (!init) this.refresh(x, z, R + 2);
  },

  /* ── 사선/충돌용 콜라이더 ── */
  C: 8, cg: new Map(), stamp: 1,
  addBox(x, y, z, hx, hy, hz, yaw = 0, p = 1, solid = true) {
    const c = { x, y, z, hx, hy, hz, c: Math.cos(yaw), s: Math.sin(yaw), p, solid, m: 0, R: hyp(hx, hz) }; this.cols.push(c);
    for (let i = Math.floor((x - c.R) / 8); i <= Math.floor((x + c.R) / 8); i++) for (let j = Math.floor((z - c.R) / 8); j <= Math.floor((z + c.R) / 8); j++) {
      const k = i * 1000 + j; if (!this.cg.has(k)) this.cg.set(k, []); this.cg.get(k).push(c);
    }
    return c;
  },
  /* 광선-회전상자. 맞으면 t, 아니면 Infinity */
  hitBox(c, ox, oy, oz, dx, dy, dz) {
    const rx = ox - c.x, rz = oz - c.z, lx = rx * c.c - rz * c.s, lz = rx * c.s + rz * c.c, ex = dx * c.c - dz * c.s, ez = dx * c.s + dz * c.c, ly = oy - c.y;
    let a = -Infinity, b = Infinity;
    for (let k = 0; k < 3; k++) {
      const o = k === 0 ? lx : k === 1 ? ly : lz, d = k === 0 ? ex : k === 1 ? dy : ez, h = k === 0 ? c.hx : k === 1 ? c.hy : c.hz;
      if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return Infinity; continue; }
      let t0 = (-h - o) / d, t1 = (h - o) / d; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; }
      if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return Infinity;
    }
    return b < 0 ? Infinity : a < 0 ? 0 : a;
  },
  rayCols(ox, oy, oz, dx, dy, dz, max, solidOnly) {
    let best = max; this.hitCol = null; const st = ++this.stamp, C = 8;
    let i = Math.floor(ox / C), j = Math.floor(oz / C); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
    const tdx = Math.abs(C / dx), tdz = Math.abs(C / dz);
    let tx = dx === 0 ? Infinity : ((dx > 0 ? (i + 1) * C - ox : ox - i * C) / Math.abs(dx)), tz = dz === 0 ? Infinity : ((dz > 0 ? (j + 1) * C - oz : oz - j * C) / Math.abs(dz)), t = 0;
    while (t <= best) {
      const L = this.cg.get(i * 1000 + j);
      if (L) for (const c of L) if (c.m !== st) {
        c.m = st; if (solidOnly ? c.p < .8 : c.p < 1 && Math.random() > c.p) continue;
        const h = this.hitBox(c, ox, oy, oz, dx, dy, dz); if (h < best) { best = h; this.hitCol = c; }
      }
      if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; }
      if (t === Infinity) break;
    }
    return best;
  },
  rayTerrain(ox, oy, oz, dx, dy, dz, max) {
    let t = 0, pt = 0;
    for (let k = 0; k < 220 && t < max; k++) {
      const y = oy + dy * t, x = ox + dx * t, z = oz + dz * t, g = y - this.h(x, z);
      if (g < 0) { let a = pt, b = t; for (let q = 0; q < 6; q++) { const m = (a + b) / 2; if (oy + dy * m - this.h(ox + dx * m, oz + dz * m) < 0) b = m; else a = m; } return b; }
      if (dy > 0 && y > 45) return max;
      pt = t; t += clamp(g * .85, .45, 25);
    }
    return max;
  },
  los(ax, ay, az, bx, by, bz) {
    let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < .5) return true; dx /= L; dy /= L; dz /= L;
    return this.rayTerrain(ax, ay, az, dx, dy, dz, L) >= L - .35 && this.rayCols(ax, ay, az, dx, dy, dz, L, true) >= L - .35;
  },
  groundAt(x, z, y) {
    let g = this.h(x, z); const L = this.cg.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8));
    if (L) for (const c of L) if (c.solid) {
      const top = c.y + c.hy; if (top > y + .55 || top < g) continue;
      const rx = x - c.x, rz = z - c.z; if (Math.abs(rx * c.c - rz * c.s) < c.hx + .15 && Math.abs(rx * c.s + rz * c.c) < c.hz + .15) g = top;
    }
    return g;
  },
  /* 플레이어 원기둥을 벽 밖으로 밀어낸다 */
  resolve(p, r, hgt) {
    const L = this.cg.get(Math.floor(p.x / 8) * 1000 + Math.floor(p.z / 8)); if (!L) return;
    for (const c of L) if (c.solid) this.push(c, p, r, hgt);
  },
  push(c, p, r, hgt) {
    if (p.y + .55 > c.y + c.hy || p.y + hgt < c.y - c.hy) return false;
    const rx = p.x - c.x, rz = p.z - c.z; let lx = rx * c.c - rz * c.s, lz = rx * c.s + rz * c.c;
    const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ex = lx - qx, ez = lz - qz, d = hyp(ex, ez);
    if (d >= r) return false;
    if (d < 1e-5) { if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r); }
    else { lx = qx + ex / d * r; lz = qz + ez / d * r; }
    p.x = c.x + lx * c.c + lz * c.s; p.z = c.z - lx * c.s + lz * c.c; return true;
  },

  /* ── 엄폐 지점 ── */
  bk: new Map(),
  addCover(c) { this.covers.push(c); const k = Math.floor(c.x / 10) * 1000 + Math.floor(c.z / 10); if (!this.bk.has(k)) this.bk.set(k, []); this.bk.get(k).push(c); },
  findCover(x, z, lane) {
    let best = null, bs = 1e9; const i0 = Math.floor(x / 10), j0 = Math.floor((z + 5) / 10);
    for (let j = j0; j <= j0 + 3; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const L = this.bk.get(i * 1000 + j); if (L) for (const c of L) {
        if (c.n >= c.cap || c.z < z + 5) continue;
        const s = Math.abs(c.x - x) * .9 + Math.abs(c.x - lane) * .3 + Math.abs(c.z - z - 14) * .5 + Math.random() * 10; if (s < bs) { bs = s; best = c; }
      }
    }
    return best;
  },
  wireAt(x, z) { if (z < 157 || z > 161.5) return false; for (const g of this.gaps) if (Math.abs(x - g.x) < g.w) return false; return true; },

  /* ── 파도 (셰이더의 식과 동일) ── */
  wave(x, z, t) {
    const a = clamp((25 - z) / 90, .22, 1);
    return a * (.34 * Math.sin(z * .105 + x * .012 - t * 1.05) + .17 * Math.sin(z * .24 - x * .06 - t * 1.75) + .08 * Math.sin(z * .5 + x * .21 - t * 2.6)) + .1 * Math.sin(t * .42);
  },
};
const WAVE_GLSL = `
float waveH(vec2 p,float t){ float a=clamp((25.-p.y)/90.,.22,1.);
 return a*(.34*sin(p.y*.105+p.x*.012-t*1.05)+.17*sin(p.y*.24-p.x*.06-t*1.75)+.08*sin(p.y*.5+p.x*.21-t*2.6))+.1*sin(t*.42); }`;

