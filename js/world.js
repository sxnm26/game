'use strict';
/* 오마하 해변: 지형, 장애물, 엄폐물, 충돌/사선 판정, 바다
   좌표계 — x: 해안선 방향, z: 내륙 방향(+), y: 높이. 해수면 y=0, 물가 z≈0 */
const Z = { LAND: -38, SHINGLE: 143, WIRE: 159, HEDGE: 318 };
const GULLY = [-25, 50, -118];                         // 절벽을 오르는 골짜기(돌파구)
const CASES = [{ x: -66, name: '서쪽 토치카' }, { x: 12, name: '중앙 토치카' }, { x: 92, name: '동쪽 토치카' }];
const NESTS = [-104, -88, -46, -8, 28, 70, 112, 132];

const World = {
  X0: -240, X1: 240, dx: 1.6, zs: [], H: null, B: null, chunks: [], cols: [], covers: [], mines: [], gaps: [], craters: [],

  crest(x) { return 238 + (noise2(x * .02 + 40, 3) - .5) * 14; },
  gullyF(x) { let g = 0; for (const c of GULLY) g = Math.max(g, Math.exp(-(((x - c) / 6.5) ** 2))); return g; },
  base(x, z) {
    let y = z < 0 ? z * .028 : Math.min(z, 141) * .0145;
    const f = sstep(-90, -10, z) * (1 - sstep(125, 140, z));
    if (f > 0) y += (fbm2(x * .018, z * .055) - .5) * .85 * f + Math.sin(z * .12 + noise2(x * .02, 5) * 6) * .1 * f;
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

/* ───────────── 화면에 보이는 것들 ───────────── */
World.buildVisual = function (scene, Q) {
  this.scene = scene;
  /* 지형 */
  const mat = this.terrainMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = s => {
    s.uniforms.uNoise = { value: NOISE }; s.uniforms.uTime = TIME; s.uniforms.uBlood = this.uBlood; s.uniforms.uFogC = { value: FOG.color };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float burn; varying float vBurn; varying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBurn=burn; vWP=position; vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBurn; varying vec3 vWP; varying vec3 vWN; uniform sampler2D uNoise; uniform float uTime,uBlood; uniform vec3 uFogC; float gWet;')
      .replace('#include <color_fragment>', `
      vec2 P=vWP.xz; vec4 n1=texture2D(uNoise,P*.013), n2=texture2D(uNoise,P*.11), n3=texture2D(uNoise,P*.71); float y=vWP.y, z=vWP.z, sl=1.-normalize(vWN).y;
      float wet=1.-smoothstep(.15,1.5,y+(n1.r-.5)*1.6);
      vec3 c=mix(vec3(.285,.245,.18),vec3(.115,.102,.083),wet)*(.72+.56*n2.r)*(.82+.36*n3.g);
      c=mix(c,vec3(.12,.11,.085),smoothstep(.62,.72,n1.g)*.35);
      float sh=smoothstep(139.6,141.2,z+(n2.r-.5)*3.)*(1.-smoothstep(148.,152.,z+(n1.g-.5)*6.));
      vec3 pb=mix(vec3(.12,.117,.11),vec3(.36,.34,.31),n3.b*n3.b)*(.55+.9*n3.g); c=mix(c,pb,sh);
      float gr=smoothstep(150.,158.,z+(n1.r-.5)*18.);
      vec3 g=mix(vec3(.052,.055,.022),vec3(.155,.135,.066),n2.r*.8+n1.g*.35)*(.55+.9*n3.g);
      g=mix(g,vec3(.17,.13,.085)*(.6+.8*n3.r),smoothstep(.2,.42,sl+(n2.g-.5)*.22)); g=mix(g,vec3(.045,.04,.034),smoothstep(.55,.68,n1.b*.4+n1.r*.6)*.7);
      c=mix(c,g,gr);
      vec3 earth=mix(vec3(.13,.10,.072),vec3(.075,.062,.05),n2.g)*(.6+.8*n3.r); c=mix(c,earth,clamp(vBurn*(.75+n2.r*.5),0.,1.)*.88);
      c=mix(c,vec3(.055,.01,.008),uBlood*smoothstep(1.,.05,y)*step(y,1.)*smoothstep(.35,.7,n1.g)*.55);
      gWet=wet*(1.-gr); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e=.05; vec2 q=vWP.xz*.71; float a=texture2D(uNoise,q).g, b=texture2D(uNoise,q+vec2(e*.35,0.)).g, d=texture2D(uNoise,q+vec2(0.,e*.35)).g;
        float fd=1./(1.+length(vViewPosition)*.05); normal=normalize(normal+(viewMatrix*vec4(a-b,0.,a-d,0.)).xyz*2.2*fd*(1.-gWet*.7)); }`)
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.); outgoingLight=mix(outgoingLight,uFogC*.8,gWet*fr*.75);
      #include <opaque_fragment>`);
  };
  this.uBlood = { value: 0 };
  const cx = 10, cz = 8, xi = k => Math.round(k * (this.NX - 1) / cx), zi = k => Math.round(k * (this.NZ - 1) / cz);
  for (let b = 0; b < cz; b++) for (let a = 0; a < cx; a++) {
    const i0 = xi(a), i1 = xi(a + 1), j0 = zi(b), j1 = zi(b + 1), w = i1 - i0 + 1, d = j1 - j0 + 1, g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(w * d * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(w * d * 3), 3)); g.setAttribute('burn', new THREE.BufferAttribute(new Float32Array(w * d), 1));
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
    const ch = { i0, i1, j0, j1, w, g, dirty: true }; this.chunks.push(ch); this.fill(ch);
  }
  this.buildSkirts(scene, mat); this.buildSea(scene); this.buildSky(scene); this.buildProps(scene, Q);
};
World.fill = function (c) {
  const { NX, NZ, H, B, zs, dx, X0 } = this, P = c.g.attributes.position, N = c.g.attributes.normal, U = c.g.attributes.burn; let k = 0;
  for (let j = c.j0; j <= c.j1; j++) for (let i = c.i0; i <= c.i1; i++, k++) {
    const q = j * NX + i; P.array[k * 3] = X0 + i * dx; P.array[k * 3 + 1] = H[q]; P.array[k * 3 + 2] = zs[j]; U.array[k] = B[q];
    const l = i > 0 ? q - 1 : q, r = i < NX - 1 ? q + 1 : q, u = j > 0 ? q - NX : q, d = j < NZ - 1 ? q + NX : q;
    const gx = (H[l] - H[r]) / ((r - l) * dx), gz = (H[u] - H[d]) / (zs[Math.min(NZ - 1, j + 1)] - zs[Math.max(0, j - 1)]), L = 1 / Math.sqrt(gx * gx + gz * gz + 1);
    N.array[k * 3] = gx * L; N.array[k * 3 + 1] = L; N.array[k * 3 + 2] = gz * L;
  }
  P.needsUpdate = N.needsUpdate = U.needsUpdate = true; c.g.computeBoundingSphere(); c.dirty = false;
};
World.refresh = function (x, z, R) {
  for (const c of this.chunks) {
    const x0 = this.X0 + c.i0 * this.dx, x1 = this.X0 + c.i1 * this.dx;
    if (x + R > x0 && x - R < x1 && z + R > this.zs[c.j0] && z - R < this.zs[c.j1]) c.dirty = true;
  }
};
World.updateVisual = function () { let n = 0; for (const c of this.chunks) if (c.dirty && n++ < 2) this.fill(c); };
World.buildSkirts = function (scene, mat) {
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry(), P = [], N = [], B = [], I = [], nx = 24, zz = []; for (let z = -90; z <= 420; z += 10) zz.push(z);
    for (const z of zz) for (let i = 0; i <= nx; i++) { const x = s * (239 + i * 22); P.push(x, this.base(x, z) - (i === 0 ? .5 : 0), z); const e = 6; const v = new THREE.Vector3(this.base(x - e, z) - this.base(x + e, z), 2 * e, this.base(x, z - e) - this.base(x, z + e)).normalize(); N.push(v.x, v.y, v.z); B.push(0); }
    for (let j = 0; j < zz.length - 1; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, w = nx + 1; if (s > 0) I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); else I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('burn', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); scene.add(new THREE.Mesh(g, mat));
  }
  const g = new THREE.PlaneGeometry(1600, 500, 1, 1).rotateX(-Math.PI / 2).translate(0, 24.5, 605); g.setAttribute('burn', new THREE.Float32BufferAttribute([0, 0, 0, 0], 1)); scene.add(new THREE.Mesh(g, mat));
};
World.buildSea = function (scene) {
  const W = 256, D = 128, a = new Float32Array(W * D * 4);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) a[(j * W + i) * 4] = this.h(-240 + i / (W - 1) * 480, -88 + j / (D - 1) * 128);
  const half = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) half[i] = THREE.DataUtils.toHalfFloat(a[i]);
  const ht = new THREE.DataTexture(half, W, D, THREE.RGBAFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const zs = []; for (let z = -950; z < 34; z += z < -300 ? 50 : z < -120 ? 8 : 1.7) zs.push(z); const nx = 150, P = [], I = [];
  for (const z of zs) for (let i = 0; i <= nx; i++) P.push((i / nx * 2 - 1) * (z < -300 ? 1100 : 480), 0, z);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx; i++) { const w = nx + 1, k = j * w + i; I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = this.seaMat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { uBt: { value: this.uBt = Array.from({ length: 10 }, () => new THREE.Vector2(0, 9e3)) }, uTime: TIME, uNoise: { value: NOISE }, uH: { value: ht }, uFogC: { value: FOG.color }, uFogD: { value: FOG.density }, uBlood: this.uBlood },
    vertexShader: WAVE_GLSL + `uniform float uTime; varying vec3 vP; varying vec3 vN; void main(){ vec3 p=position; p.y=waveH(p.xz,uTime); float e=.8;
      vN=normalize(vec3(p.y-waveH(p.xz+vec2(e,0.),uTime),e,p.y-waveH(p.xz+vec2(0.,e),uTime))); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec2 uBt[10]; uniform sampler2D uNoise,uH; uniform float uTime,uFogD,uBlood; uniform vec3 uFogC; varying vec3 vP; varying vec3 vN;
    void main(){ vec2 p=vP.xz; vec2 uv=vec2((p.x+240.)/480.,(p.y+88.)/128.); float gh=p.y<-86.?-2.5:texture2D(uH,clamp(uv,0.,1.)).r; float dep=vP.y-gh; if(dep<0.) discard; for(int i=0;i<10;i++){ vec2 q=abs(p-uBt[i]-vec2(0.,-.1)); if(q.x<1.6&&q.y<4.95) discard; }
      vec3 V=cameraPosition-vP; float dist=length(V); V/=dist;
      vec4 a=texture2D(uNoise,p*.045+vec2(0.,-uTime*.03)), b=texture2D(uNoise,p*.13+vec2(uTime*.02,-uTime*.05)); vec4 a2=texture2D(uNoise,p*.045+vec2(.012,-uTime*.03)), b2=texture2D(uNoise,p*.13+vec2(.012,.012)+vec2(uTime*.02,-uTime*.05));
      float k=1./(1.+dist*.012); vec3 n=normalize(vN+vec3((a.r-a2.r)*1.3+(b.r-b2.r)*1.1,0.,(a.g-a2.g)*1.1+(b.g-b2.g)*.9)*k);
      float fr=.03+.97*pow(1.-clamp(abs(dot(n,V)),0.,1.),5.);
      vec3 deepC=vec3(.028,.05,.048), sh=vec3(.115,.115,.085); vec3 c=mix(sh,deepC,smoothstep(.1,2.2,dep));
      float bl=uBlood*smoothstep(-34.,-4.,p.y)*smoothstep(.5,.72,a.r*.65+b.g*.35)*smoothstep(190.,110.,abs(p.x)); c=mix(c,vec3(.10,.012,.009),bl*.85);
      c=mix(c,uFogC*.95,fr*(1.-bl*.6)*.88); c+=vec3(.5)*pow(max(dot(reflect(-V,n),normalize(vec3(-.3,.6,.5))),0.),50.)*.25;
      float br=sin(p.y*.24-p.x*.06-uTime*1.75+a.r*3.)*.5+.5; float shore=smoothstep(.75,.0,dep);
      float foam=smoothstep(.74,1.05,br*.62+b.r*.55+shore*.32)*smoothstep(2.0,.35,dep); foam=max(foam,smoothstep(.16,.02,dep)*(.45+b.g*.6)); foam=max(foam,smoothstep(.72,.9,a.g*.6+b.r*.45+vP.y*.3)*.3*smoothstep(-4.,-30.,p.y));
      c=mix(c,mix(vec3(.5,.52,.51),vec3(.36,.15,.12),bl*.8),clamp(foam,0.,1.)*.85);
      float al=max(clamp(dep*1.15+.1,0.,.985),foam*.8); if(!gl_FrontFacing){ c=vec3(.16,.2,.18)+fr*.1; al=.8; }
      float f=1.-exp(-uFogD*uFogD*dist*dist); gl_FragColor=vec4(mix(c,uFogC,f),al); }` });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 1; scene.add(s); this.sea = s;
};
World.buildSky = function (scene) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uNoise: { value: NOISE }, uTime: TIME, uFogC: { value: FOG.color } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uFogC; void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec2 p=v.xz/(h+.16);
      float c=texture2D(uNoise,p*.035+uTime*.0006).r*.62+texture2D(uNoise,p*.1-uTime*.0009).g*.38; float t=smoothstep(.3,.72,c);
      vec3 s=mix(vec3(.125,.145,.16),vec3(.36,.38,.385),t); s=mix(uFogC,s,smoothstep(.015,.34,h)); gl_FragColor=vec4(s,1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s);
};

/* 인스턴스 배치 도우미 */
function scatter(scene, geo, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach((o, i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1))); });
  m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); scene.add(m); return m;
}
World.buildProps = function (scene, Q) {
  const R = mulberry(1944), vm = this.vmat = new THREE.MeshLambertMaterial({ vertexColors: true }), rr = (a, b) => lerp(a, b, R());
  const clearOfPath = (x, w) => GULLY.every(g => Math.abs(x - g) > w);
  /* 체코 고슴도치 */
  { const b = new GB(), st = 0x4a3a30, L = 1.15;
    for (const [d, r] of [[[1, .82, .25], 0], [[-.75, .85, .8], 1], [[-.2, .85, -1.05], 2]]) { const v = new THREE.Vector3(...d).normalize().multiplyScalar(L); b.beam([-v.x, .72 - v.y, -v.z], [v.x, .72 + v.y, v.z], .15, .04, { c: st, vary: .4 }); b.beam([-v.x, .79 - v.y, -v.z], [v.x, .79 + v.y, v.z], .04, .15, { c: 0x3a2d26, vary: .4 }); }
    const L2 = []; for (let r = 0; r < 4; r++) for (let x = -205; x < 206; x += 12) { const X = x + rr(-4, 4) + (r % 2) * 6, z0 = 34 + r * 23 + rr(-5, 5), s = rr(.95, 1.2); L2.push({ x: X, z: z0, y: this.h(X, z0) - .12, ry: rr(0, 6), s }); this.addBox(X, this.h(X, z0) + .55, z0, .55, .6, .5, 0, .72, true); this.addCover({ x: X, z: z0 - 1.05, cap: 4, n: 0, kind: 'hog' }); }
    scatter(scene, b.build(), vm, L2); }
  /* 벨기에 문 */
  { const b = new GB(), c = 0x43372f; for (let x = -1.4; x <= 1.41; x += .56) b.beam([x, 0, 0], [x, 2.7, 0], .1, .1, { c, vary: .3 }); for (const y of [.25, 1.3, 2.6]) b.beam([-1.45, y, 0], [1.45, y, 0], .12, .1, { c, vary: .3 }); for (const x of [-1.3, 1.3]) { b.beam([x, 2.4, 0], [x, .1, 2.6], .12, .12, { c }); b.beam([x, .1, 0], [x, .1, 2.8], .16, .14, { c }); }
    const L = []; for (let x = -200; x < 201; x += 21) { const X = x + rr(-6, 6), z = rr(8, 22); L.push({ x: X, z, y: this.h(X, z) - .15, ry: rr(-.3, .3), rz: rr(-.08, .08) }); this.addBox(X, this.h(X, z) + 1.2, z, 1.4, 1.3, .15, 0, .4, true); this.addCover({ x: X, z: z - 1, cap: 4, n: 0, kind: 'gate' }); }
    scatter(scene, b.build(), vm, L); }
  /* 말뚝 지뢰 + 경사 통나무 */
  { const b = new GB(); b.beam([0, -.6, 0], [0, 2.5, -.5], .15, .19, { round: 7, c: 0x3b3026, vary: .4 }); b.cyl(.17, .17, .1, 10, { at: [0, 2.55, -.52], rot: [.2, 0, 0], c: 0x2c2f2a });
    const L = []; for (let k = 0; k < 110; k++) { const X = rr(-215, 215), z = rr(-14, 62); L.push({ x: X, z, y: this.h(X, z), ry: rr(-.4, .4), rx: rr(-.1, .1), rz: rr(-.1, .1), s: rr(.85, 1.15) }); this.addBox(X, this.h(X, z) + 1, z, .16, 1.2, .16, 0, 1, true); if (z > 6) this.addCover({ x: X, z: z - .7, cap: 1, n: 0, kind: 'post' }); }
    scatter(scene, b.build(), vm, L);
    const r = new GB(); r.beam([0, .1, -2.4], [0, 2.1, 2], .17, .2, { round: 7, c: 0x40342a, vary: .4 }); r.beam([-.7, -.3, 1.9], [0, 2, 1.8], .13, .13, { round: 6, c: 0x352b22 }); r.beam([.7, -.3, 1.9], [0, 2, 1.8], .13, .13, { round: 6, c: 0x352b22 });
    const M = []; for (let k = 0; k < 34; k++) { const X = -205 + k * 12.4 + rr(-3, 3), z = rr(14, 34); M.push({ x: X, z, y: this.h(X, z), ry: rr(-.2, .2) }); this.addBox(X, this.h(X, z) + 1, z + 1.8, .3, 1, .3, 0, .9, true); this.addCover({ x: X, z: z + .8, cap: 2, n: 0, kind: 'ramp' }); }
    scatter(scene, r.build(), vm, M); }
  /* 자갈 */
  { const g = new THREE.DodecahedronGeometry(.13, 0), L = []; for (let k = 0; k < Q.pebbles; k++) { const X = rr(-190, 190), z = 140.6 + Math.pow(R(), .8) * 8; L.push({ x: X, z, y: this.h(X, z), ry: rr(0, 6), rx: rr(0, 6), sx: rr(.5, 1.5), sy: rr(.4, .9), sz: rr(.5, 1.4) }); }
    const m = scatter(scene, g, new THREE.MeshLambertMaterial({ color: 0xffffff }), L, false); const c = new THREE.Color(); for (let i = 0; i < L.length; i++) m.setColorAt(i, c.setHSL(.09, .06, rr(.12, .34))); }
  /* 철조망 */
  { const pts = [], n = 90; for (let i = 0; i <= n; i++) { const a = i / n * TAU * 7; pts.push(new THREE.Vector3(i / n * 5 - 2.5, .48 + Math.sin(a) * .45, Math.cos(a) * .45)); }
    const g = new GB(); g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, .011, 3), { c: 0x554a42 }); for (const x of [-2.4, 0]) { g.beam([x, -.2, 0], [x, 1.35, 0], .035, .035, { round: 5, c: 0x3a322b }); } for (const y of [.35, .8, 1.25]) g.beam([-2.5, y, .02], [2.5, y, -.02], .012, .012, { c: 0x5a4d44 });
    const L = []; for (let x = -217; x < 218; x += 5) for (const dz of [-1.3, 0, 1.3]) L.push({ x: x + rr(-.4, .4), z: Z.WIRE + dz + rr(-.15, .15), y: this.h(x, Z.WIRE + dz), ry: rr(-.05, .05), sy: rr(.9, 1.1) });
    this.wire = scatter(scene, g.build(), vm, L, false); this.wireL = L; }
  /* 모래주머니 진지 + 참호 난간 */
  { const g = new GB().add(new THREE.SphereGeometry(.5, 8, 5), { s: [.62, .24, .34], c: 0x8a7a5c, vary: .2 }).build(), L = [];
    for (const nx of NESTS) { const nz = this.crest(nx) - 5, fy = this.h(nx, nz); for (let k = 0; k <= 11; k++) { const a = Math.PI + k / 11 * Math.PI, X = nx + Math.cos(a) * 1.9, z = nz + Math.sin(a) * 1.7; const rows = k === 5 || k === 6 ? 3 : 5; for (let r = 0; r < rows; r++) L.push({ x: X + rr(-.05, .05), z: z + rr(-.05, .05), y: fy + .1 + r * .2, ry: -a + Math.PI / 2 + rr(-.1, .1) }); this.addBox(X, fy + rows * .1, z, .3, rows * .1 + .02, .2, a - Math.PI / 2, 1, true); } }
    this.posts = [];
    for (let x = -120; x < 145; x += 4.4) { const d = this.trenchD(x); if (d < 1.2 || CASES.some(c => Math.abs(x - c.door) < 3)) continue; const tz = this.trenchZ(x), lip = this.base(x, tz - 1.5); this.posts.push({ x, z: tz - .75, y: lip - 1.2, a: null });
      for (let k = -2; k <= 2; k++) if (k !== 0 || R() < .4) { const X = x + k * .56, z = this.trenchZ(X) - 1.6; L.push({ x: X, z, y: this.h(X, z) + .1, ry: rr(-.2, .2) }); if (k && R() < .7) L.push({ x: X + .2, z, y: this.h(X, z) + .3, ry: rr(-.2, .2) }); } for (const s of [-.95, .95]) this.addBox(x + s, lip + .15, this.trenchZ(x + s) - 1.6, .5, .22, .2, 0, 1, false); }
    scatter(scene, g, vm, L); }
  /* 참호 판자벽 */
  { const b = new GB(); for (let k = 0; k < 6; k++) b.box(1.6, .24, .05, { at: [0, .15 + k * .27, 0], rot: [0, 0, (k % 2 - .5) * .02], c: 0x4a3a28, vary: .35 }); b.box(.1, 1.8, .1, { at: [-.7, .8, .05], c: 0x33281c });
    const L = []; for (let x = -120; x < 146; x += 1.6) { if (this.trenchD(x) < 1.5 || CASES.some(c => Math.abs(x - c.door) < 2.6)) continue; const tz = this.trenchZ(x), a = Math.atan2(this.trenchZ(x + .8) - this.trenchZ(x - .8), 1.6), y = this.h(x, tz); L.push({ x, z: tz + 1.02, y, ry: -a }, { x, z: tz - 1.02, y, ry: Math.PI - a }); } scatter(scene, b.build(), vm, L); }
  /* 토치카 */
  { const b = new GB(), cc = 0x86857d;
    for (const c of CASES) {
      const F = c.floor, S = [[-2.4, 1.3, -2.75, 1.1, 1.3, .3], [2.4, 1.3, -2.75, 1.1, 1.3, .3], [0, .55, -2.75, 1.3, .57, .3], [0, 2.2, -2.75, 1.3, .42, .3], [-3.25, 1.3, 0, .28, 1.3, 3], [3.25, 1.3, 0, .28, 1.3, 3], [-1.3, 1.3, 2.75, 2.2, 1.3, .28], [2.8, 1.3, 2.75, .7, 1.3, .28], [1.5, 2.3, 2.75, .62, .32, .28], [0, 2.9, 0, 3.9, .32, 3.5]];
      for (const s of S) { b.box(s[3] * 2, s[4] * 2, s[5] * 2, { at: [c.x + s[0], F + s[1], c.z + s[2]], c: cc, vary: .16 }); this.addBox(c.x + s[0], F + s[1], c.z + s[2], s[3], s[4], s[5]); }
      b.box(3.4, .3, .9, { at: [c.x, F + 1, c.z - 3.2], rot: [.35, 0, 0], c: 0x74736b }); b.box(6, .06, 5, { at: [c.x, F + .02, c.z], c: 0x4c4b46 });
      for (let k = 0; k < 5; k++) b.box(.5, .32, .35, { at: [c.x - 2.4 + (k % 3) * .6, F + .17 + (k > 2 ? .33 : 0), c.z + 1.9], c: 0x4b4f38 });
      for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(.5, 6, 4), { at: [c.x - 3.6 + k * .9, F + 3.3, c.z - 3.2 + rr(-.1, .1)], s: [.9, .3, .6], c: 0x7b6d50 });
    }
    const m = new THREE.Mesh(b.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; m.material.onBeforeCompile = concrete; scene.add(m); }
  /* 폐허가 된 별장 */
  { const b = new GB(); for (const [hx, hz] of [[-88, 176], [18, 178], [118, 174], [-150, 180], [84, 181]]) { const y = this.h(hx, hz) - .3, wall = (x0, z0, x1, z1) => { const n = Math.round(hyp(x1 - x0, z1 - z0) / 1.1), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, H = Math.max(.35, 1.1 + noise2(i * .6 + hx, z0) * 3.6 - 1.2 + (i === 0 || i === n - 1 ? .8 : 0)), X = hx + lerp(x0, x1, t), zz = hz + lerp(z0, z1, t); if (i % 4 === 2 && R() < .5) continue; b.box(.36, H, 1.14, { at: [X, y + H / 2, zz], rot: [0, a, 0], c: i % 3 ? 0x9a8f7c : 0x7d6f60, vary: .3 }); this.addBox(X, y + H / 2, zz, .18, H / 2, .57, a); } };
      wall(-4, -3.2, 4, -3.2); wall(-4, 3.2, 4, 3.2); wall(-4, -3.2, -4, 3.2); wall(4, -3.2, 4, 3.2);
      for (let k = 0; k < 26; k++) { const X = hx + rr(-5.5, 5.5), z = hz + rr(-4.6, 4.6); b.box(rr(.2, .7), rr(.15, .4), rr(.2, .6), { at: [X, this.h(X, z) + .08, z], rot: [rr(-.4, .4), rr(0, 3), rr(-.4, .4)], c: 0x81766a, vary: .4 }); } }
    const m = new THREE.Mesh(b.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.material.onBeforeCompile = concrete; m.castShadow = m.receiveShadow = true; scene.add(m); }
  /* 지뢰와 경고판 */
  { const g = new GB().cyl(.16, .17, .07, 12, { c: 0x3a3b30 }).cyl(.05, .05, .05, 8, { at: [0, .05, 0], c: 0x57503f }).build(), L = [];
    for (let k = 0; k < 90; k++) { const X = rr(-150, 160), z = rr(166, 188); if (!clearOfPath(X, 7)) continue; const y = this.h(X, z); L.push({ x: X, z, y: y + .02 }); this.mines.push({ x: X, z, y, live: true, i: L.length - 1 }); } this.mineMesh = scatter(scene, g, vm, L, false);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const q = cv.getContext('2d'); q.fillStyle = '#b9b09a'; q.fillRect(0, 0, 128, 64); q.fillStyle = '#1c1a17'; q.font = 'bold 21px sans-serif'; q.textAlign = 'center'; q.fillText('ACHTUNG', 64, 28); q.fillText('MINEN', 64, 52);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const S = []; for (const gx of GULLY) for (const s of [-1, 1]) for (const z of [167, 184]) S.push({ x: gx + s * 7.5, z, y: this.h(gx + s * 7.5, z) + .75, rx: 0, ry: Math.PI, rz: rr(-.12, .12) }); scatter(scene, new THREE.BoxGeometry(.72, .36, .04), new THREE.MeshLambertMaterial({ map: t }), S);
    const pg = new GB().beam([0, -1.1, .04], [0, .1, .04], .06, .06, { c: 0x4a3b2a }).build(); scatter(scene, pg, vm, S); }
  /* 풀 · 관목 · 나무 */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); q.scale(2, 2); for (let k = 0; k < 62; k++) { const x = rr(8, 56); q.strokeStyle = `hsl(${rr(46, 66)},${rr(20, 34)}%,${rr(17, 34)}%)`; q.lineWidth = rr(.6, 1.5); q.beginPath(); q.moveTo(x, 64); q.quadraticCurveTo(x + rr(-4, 4), 34, x + rr(-13, 13), rr(2, 30)); q.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uTime = TIME; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 w=instanceMatrix*vec4(0.,0.,0.,1.); transformed.x+=sin(uTime*2.+w.x*.4+w.z*.3)*.09*max(position.y,0.); }').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
    const g = new GB(), a = new THREE.PlaneGeometry(1.15, .55).translate(0, .25, 0); g.add(a).add(a.clone().rotateY(Math.PI / 2)); const geo = g.build(), uv = []; for (let k = 0; k < 2; k++) uv.push(...a.attributes.uv.array); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.deleteAttribute('color');
    const L = []; for (let k = 0; k < Q.grass; k++) { const X = rr(-200, 200), z = rr(153, 314); if (noise2(X * .08, z * .08) < .34) continue; const tz = this.trenchZ(X); if (Math.abs(z - tz) < 2.6 || CASES.some(c => Math.abs(X - c.x) < 5 && Math.abs(z - c.z) < 5)) continue; L.push({ x: X, z, y: this.h(X, z) - .03, ry: rr(0, 3), s: rr(.6, 1.35) }); } scatter(scene, geo, m, L, false);
    const bu = new GB(); for (let k = 0; k < 7; k++) bu.add(new THREE.IcosahedronGeometry(rr(.5, 1), 1), { at: [rr(-.9, .9), rr(.4, 1.4), rr(-.6, .6)], c: [0x2c3218, 0x353a1d, 0x262b15][k % 3], vary: .7 });
    const Bs = []; for (let x = -236; x < 237; x += 2.1) if (noise2(x * .06, 77) > .3) Bs.push({ x, z: Z.HEDGE + (noise2(x * .03, 1) - .5) * 6 + rr(-.6, .6), y: this.base(x, Z.HEDGE) - .1, ry: rr(0, 6), s: rr(.8, 1.35) }); for (let k = 0; k < 70; k++) { const X = rr(-220, 220), z = rr(168, 236); if (clearOfPath(X, 12) && !CASES.some(c => Math.abs(X - c.x) < 10)) Bs.push({ x: X, z, y: this.h(X, z) - .3, ry: rr(0, 6), s: rr(.5, 1.1) }); } scatter(scene, bu.build(), vm, Bs);
    const tr = new GB(); tr.beam([0, -.3, 0], [.2, 4, .1], .16, .28, { round: 6, c: 0x33291f }); for (let k = 0; k < 9; k++) { const a = k * 2.4, h = 2.4 + k * .35; tr.beam([.1, h, 0], [Math.cos(a) * 1.7, h + 1.5, Math.sin(a) * 1.7], .04, .08, { round: 4, c: 0x2e251c }); if (k > 1) tr.add(new THREE.IcosahedronGeometry(rr(.8, 1.4), 1), { at: [Math.cos(a) * 1.5, h + 1.5, Math.sin(a) * 1.5], c: 0x2b3018, vary: .7 }); }
    const T = []; for (let k = 0; k < 60; k++) { const X = rr(-235, 235), z = rr(322, 358); T.push({ x: X, z, y: this.h(X, z) - .1, ry: rr(0, 6), s: rr(.9, 1.7) }); } scatter(scene, tr.build(), vm, T); }
  /* 파괴된 차량 */
  { this.tankGeo = tankGeometry(); const wr = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x55504a }), L = [[-58, 66, .5], [34, 88, -.4], [104, 52, 2.6], [-124, 98, .2]];
    for (const [x, z, a] of L) { const y = this.h(x, z) - .35; for (const g of [this.tankGeo.hull, this.tankGeo.turret]) { const m = new THREE.Mesh(g, wr); m.position.set(x, y, z); m.rotation.set(.04, a + (g === this.tankGeo.turret ? .7 : 0), .05); m.castShadow = true; scene.add(m); } this.addBox(x, y + 1.3, z, 1.35, 1.3, 2.9, a); this.addCover({ x: x - 1, z: z - 3.6, cap: 7, n: 0, kind: 'tank' }); this.addCover({ x: x + 1.5, z: z - 3.4, cap: 5, n: 0, kind: 'tank' }); }
    this.wrecks = L; }
  /* 함대와 방공 기구 */
  { const b = new GB(), c = 0x5f6b70, ship = (x, z, L, d, s) => { const o = (w, h, l, dx, dy, dz) => { b.box(l, h, w, { at: [x + dx * d, dy, z + dz], c, vary: .05 }); }; o(L * .1, L * .055, L, 0, L * .02, 0); o(L * .07, L * .04, L * .5, -L * .05, L * .065, 0); o(L * .06, L * .05, L * .13, L * .12, L * .1, 0); o(L * .03, L * .16, L * .012, L * .06, L * .15, 0); if (s) { for (const k of [.3, .38, -.3, -.38]) { o(L * .045, L * .025, L * .05, L * k, L * .06, 0); } o(L * .03, L * .07, L * .04, -L * .02, L * .11, 0); o(L * .03, L * .06, L * .035, -L * .13, L * .1, 0); } };
    [[-420, -560, 110, 1, 1], [-180, -640, 120, -1, 1], [120, -540, 105, 1, 1], [380, -600, 115, -1, 1], [-620, -820, 170, 1, 0], [-320, -860, 180, -1, 0], [0, -840, 200, 1, 1], [260, -880, 170, 1, 0], [560, -830, 185, -1, 0], [-60, -420, 60, 1, 0], [230, -400, 56, -1, 0], [-300, -410, 58, 1, 0]].forEach(a => ship(...a));
    scene.add(new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))); this.shipGuns = [[-420, 8, -560], [-180, 8, -640], [120, 8, -540], [380, 8, -600], [0, 12, -840]];
    const bg = new GB().add(new THREE.SphereGeometry(1, 14, 10), { s: [2.2, 2.2, 5], c: 0x767d7f, vary: .03 }); for (const a of [0, 2.1, 4.2]) bg.box(.2, 2.2, 2, { at: [Math.sin(a) * 2.2, Math.cos(a) * 2.2, -4], rot: [0, 0, -a], c: 0x6d7476 }); bg.beam([0, -2, 0], [3, -70, 3], .035, .035, { c: 0x5c6264 });
    scatter(scene, bg.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), Array.from({ length: 13 }, (_, i) => ({ x: -330 + i * 54 + rr(-15, 15), y: rr(66, 92), z: rr(-230, -90), ry: .6 + rr(-.2, .2), s: rr(.9, 1.2) })), false); }
};
function concrete(s) {
  s.uniforms.uNoise = { value: NOISE };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uNoise;').replace('#include <color_fragment>', `#include <color_fragment>
   { vec2 q=vec2(vWP.x+vWP.z*.7,vWP.y+vWP.z*.45); vec4 a=texture2D(uNoise,q*.09), b=texture2D(uNoise,q*vec2(.5,.7)); float st=texture2D(uNoise,vec2(q.x*.35,q.y*.02)).g; diffuseColor.rgb*=(.6+.6*a.r)*(.75+.5*b.g)*(.7+.5*st); diffuseColor.rgb*=1.-.55*smoothstep(.74,.8,b.r); }`);
}
function tankGeometry() {
  const c = 0x4a4d33, d = 0x2b2a25, h = new GB(), t = new GB();
  h.box(2.0, .95, 5.2, { at: [0, 1.15, 0], c }); h.box(2.6, .5, 4.6, { at: [0, 1.75, -.25], c }); h.box(2.55, .9, .3, { at: [0, 1.55, 2.25], rot: [-.85, 0, 0], c }); h.cyl(.55, .55, 1.9, 10, { at: [0, .95, 2.55], rot: [0, 0, Math.PI / 2], c });
  for (const s of [-1, 1]) { h.box(.44, .13, 5, { at: [s * 1.15, 1.42, 0], c: d }); h.box(.44, .13, 3.8, { at: [s * 1.15, .1, 0], c: d }); for (const [z, y, r] of [[2.35, .85, .38], [-2.35, .85, .34]]) h.cyl(r, r, .4, 12, { at: [s * 1.15, y, z], rot: [0, 0, Math.PI / 2], c: d }); for (let k = 0; k < 6; k++) h.cyl(.27, .27, .36, 10, { at: [s * 1.15, .42, -1.75 + k * .7], rot: [0, 0, Math.PI / 2], c: 0x3c3e2b }); h.box(.42, .12, 1.4, { at: [s * 1.15, .48, 2.2], rot: [-.85, 0, 0], c: d }); h.box(.42, .12, 1.4, { at: [s * 1.15, .48, -2.2], rot: [.85, 0, 0], c: d }); }
  t.lathe([[.01, 2.95], [.55, 2.92], [.92, 2.75], [1.08, 2.4], [1.02, 2.0], [.01, 1.98]], 14, { c }); t.box(.9, .55, .5, { at: [0, 2.42, 1], c }); t.beam([0, 2.45, 1], [0, 2.45, 3.3], .065, .09, { round: 8, c }); t.cyl(.32, .34, .16, 10, { at: [.35, 2.98, -.2], c }); t.beam([.35, 3.35, -.6], [.35, 3.35, .8], .05, .07, { c: d });
  for (const s of [-1, 1]) t.add(new THREE.CircleGeometry(.28, 5), { at: [s * 1.09, 2.35, -.1], rot: [0, s * Math.PI / 2, 0], c: 0xc9c7b8 });
  return { hull: h.build(), turret: t.build() };
}
World.removeWire = function (x, w) { // 뱅갈로르로 뚫린 구간의 철조망 제거
  this.gaps.push({ x, w }); const M = new THREE.Matrix4().makeScale(0, 0, 0);
  this.wireL.forEach((o, i) => { if (Math.abs(o.x - x) < w + 1.6) this.wire.setMatrixAt(i, M); }); this.wire.instanceMatrix.needsUpdate = true;
};
