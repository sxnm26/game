'use strict';
/* 입자, 예광탄, 폭발, 연기 */
const FX = {
  MAX: 3600, n: 0, tr: [], emit: [], smokes: [], q: [], shake: 0,
  init(scene, scale) {
    this.scale = scale; const M = this.MAX, f = k => new Float32Array(M * k);
    this.p = f(3); this.v = f(3); this.life = f(1); this.max = f(1); this.s0 = f(1); this.s1 = f(1); this.rot = f(1); this.rv = f(1); this.col = f(4); this.tex = f(1); this.add = f(1); this.drag = f(1); this.grav = f(1); this.asp = f(1);
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.a1 = at('i1'); this.a2 = at('i2'); this.a3 = at('i3');
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { uT: { value: this.atlas() }, uNoise: { value: NOISE }, uFogC: { value: FOG.color }, uFogD: { value: FOG.density } },
      vertexShader: `attribute vec4 i1,i2,i3; varying vec2 vU; varying vec4 vC; varying vec4 vE; varying float vD;
       void main(){ float c=cos(i3.x),s=sin(i3.x); vec2 q=position.xy; q.y*=i3.w; vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*i1.w; vec4 v=viewMatrix*vec4(i1.xyz,1.); v.xy+=r; vD=-v.z; vU=position.xy*.5+.5; vC=i2; vE=vec4(i3.yz,i1.x*.13+i1.z*.07,0.); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D uT,uNoise; uniform vec3 uFogC; uniform float uFogD; varying vec2 vU; varying vec4 vC; varying vec4 vE; varying float vD;
       void main(){ float a=texture2D(uT,vec2((vU.x*.96+.02+vE.x)*.25,vU.y)).r; if(vE.x<.5){ float n=texture2D(uNoise,vU*.55+vE.z).r; a*=smoothstep(.22,.62,n+a*.35); } a*=vC.a*clamp((vD-.25)*1.4,0.,1.); if(a<.004) discard;
        float f=1.-exp(-uFogD*uFogD*vD*vD); vec3 c=vE.x<.5&&vE.y<.5?vC.rgb*(.72+.45*vU.y):vC.rgb; c=vE.y>.5?c*(1.-f*.75):mix(c,uFogC,f); gl_FragColor=vec4(c*a,a*(1.-vE.y)); }` });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    /* 예광탄 */
    const T = this.TM = 260, tg = this.tg = new THREE.InstancedBufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); tg.setIndex([0, 1, 2, 0, 2, 3]);
    this.ta = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3); this.tb = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3); this.tc = new THREE.InstancedBufferAttribute(new Float32Array(T * 4), 4); tg.setAttribute('a', this.ta); tg.setAttribute('b', this.tb); tg.setAttribute('c', this.tc);
    const tm = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 a,b; attribute vec4 c; varying vec4 vC; varying vec2 u; void main(){ vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.); if(A.z>-.1){ A=mix(A,B,clamp((A.z+.1)/(A.z-B.z),0.,1.)); } if(B.z>-.1){ B=mix(B,A,clamp((B.z+.1)/(B.z-A.z),0.,1.)); } vec4 p=mix(A,B,position.x); vec2 d=B.xy/-B.z-A.xy/-A.z; d=length(d)<1e-5?vec2(1.,0.):normalize(d); float w=max(.014,-p.z*.0007); p.xy+=vec2(-d.y,d.x)*position.y*w; vC=c; u=position.xy; gl_Position=projectionMatrix*p; }`, fragmentShader: 'varying vec4 vC; varying vec2 u; void main(){ gl_FragColor=vec4(vC.rgb,vC.a*max(0.,1.-u.y*u.y)*smoothstep(0.,.5,u.x)); }' })); tm.frustumCulled = false; tm.renderOrder = 6; scene.add(tm);
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffb060, 0, 60, 1.6); scene.add(l); return { l, t: 0, m: 1, i: 0 }; });
  },
  atlas() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 512, 128); const R = mulberry(5);
    const blob = (x, y, r, a) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, 2 * r, 2 * r); };
    blob(64, 64, 62, .75); for (let k = 0; k < 26; k++) { const a = R() * TAU, d = R() * 30; blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 10 + R() * 18, .28); }
    q.save(); q.beginPath(); q.rect(128, 0, 128, 128); q.clip(); for (let k = 0; k < 95; k++) { const a = R() * TAU, d = Math.pow(R(), .7) * 58; q.fillStyle = `rgba(255,255,255,${.5 + R() * .5})`; q.beginPath(); q.ellipse(192 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + R() * 4.5, 1 + R() * 3, a, 0, TAU); q.fill(); } blob(192, 64, 36, .7); q.restore();
    blob(320, 64, 62, 1); blob(320, 64, 26, 1);
    q.save(); q.beginPath(); q.rect(384, 0, 128, 128); q.clip(); for (let k = 0; k < 60; k++) { const x = 448 + (R() - .5) * 60, h = 30 + R() * 90 * (1 - Math.abs(x - 448) / 46); const g = q.createLinearGradient(0, 128, 0, 128 - h); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(x - 5, 128); q.lineTo(x + (x - 448) * .5, 128 - h); q.lineTo(x + 5, 128); q.fill(); } q.restore();
    const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  },
  /* x,y,z, vx,vy,vz, 수명, 크기0→1, 색, 투명도, 텍스처, 옵션 */
  add1(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, tex, o) {
    let i; if (this.n < this.MAX) i = this.n++; else i = Math.random() * this.MAX | 0;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz; this.life[i] = this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1;
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.col[i * 4 + 3] = a; this.tex[i] = tex; this.add[i] = o && o.add || 0; this.drag[i] = o && o.drag || 0; this.grav[i] = o && o.grav || 0; this.asp[i] = o && o.asp || 1; this.rot[i] = tex === 3 ? 0 : Math.random() * TAU; this.rv[i] = tex === 3 ? 0 : (Math.random() - .5) * (o && o.spin || .6);
  },
  near(x, z, d) { const dx = x - this.ex, dz = z - this.ez; return dx * dx + dz * dz < d * d; },
  impact(x, y, z, kind) {
    const far = !this.near(x, z, 90); if (far && chance(.45)) return;
    if (kind === 'water') { this.add1(x, World.wave(x, z, TIME.value) + (far ? .7 : .5), z, 0, 0, 0, .42, .16, .34, .7, .72, .7, .8, 3, { asp: 2.4 }); if (!far) this.add1(x, .1, z, 0, .5, 0, .5, .15, .6, .6, .63, .62, .35, 0); return; }
    if (kind === 'flesh') { for (let k = 0; k < 3; k++) this.add1(x, y, z, rand(-1, 1), rand(0, 1.4), rand(-1, 1), .4, .08, .34, .17, .02, .015, .75, k ? 1 : 0, { grav: 3 }); return; }
    if (kind === 'metal') { for (let k = 0; k < 4; k++) this.add1(x, y, z, rand(-4, 4), rand(0, 5), rand(-4, 4), .22, .035, .01, 3, 1.9, .8, 1, 2, { add: 1, grav: 9 }); return; }
    const c = kind === 'stone' ? [.4, .39, .36] : z > 152 ? [.16, .13, .09] : [.33, .285, .21];
    this.add1(x, y + .12, z, rand(-.4, .4), rand(1, 2.2), rand(-.5, .1), rand(.35, .6), .1, rand(.35, .6), c[0], c[1], c[2], .75, 0, { drag: 2 }); this.add1(x, y + .1, z, rand(-.5, .5), rand(2, 4), rand(-.8, .2), .38, .08, .3, c[0] * .7, c[1] * .7, c[2] * .7, .9, 1, { grav: 9 });
  },
  explode(x, y, z, size, kind = 'sand') {
    const s = size, k = this.scale, w = kind === 'water', c = w ? [.62, .66, .65] : z > 152 ? [.115, .09, .065] : [.2, .17, .125];
    this.add1(x, y + s * .3, z, 0, 0, 0, .13, s * .55, s * .95, 3.2, 1.9, .8, w ? .3 : .85, 2, { add: 1 });
    if (w) { for (let i = 0; i < 6 * k; i++) this.add1(x + rand(-1, 1) * s * .3, y + s * 1.3, z + rand(-1, 1) * s * .3, 0, rand(2, 6), 0, rand(1, 1.6), s * .7, s * 1.2, ...c, .85, 3, { asp: 2.1, grav: 7 }); }
    for (let i = 0; i < 12 * k; i++) { const a = rand(TAU), q = rand(.2, 1); this.add1(x + Math.cos(a) * s * .25, y + rand(.2, 1) * s * .4, z + Math.sin(a) * s * .25, Math.cos(a) * s * 1.1 * q, rand(1.2, 4.2) * s * .8, Math.sin(a) * s * 1.1 * q, rand(.9, 2), s * .3, s * rand(.7, 1.3), c[0], c[1], c[2], .92, w ? 0 : i % 3 ? 0 : 1, { drag: 1.6, grav: 5 }); }
    if (!w) for (let i = 0; i < 9 * k; i++) { const a = rand(TAU); this.add1(x, y + .4, z, Math.cos(a) * rand(3, 9), rand(6, 15), Math.sin(a) * rand(3, 9), rand(1.2, 2.2), rand(.1, .3), .12, c[0] * .55, c[1] * .55, c[2] * .55, 1, 1, { grav: 14, spin: 6 }); }
    for (let i = 0; i < 7 * k; i++) this.add1(x + rand(-1, 1) * s * .4, y + rand(.5, 1.4) * s, z + rand(-1, 1) * s * .4, rand(-.5, 1), rand(.8, 2), rand(-.5, .5), rand(2.4, 5), s * .6, s * rand(1.4, 2.3), w ? .5 : .13, w ? .52 : .125, w ? .52 : .12, w ? .3 : .6, 0, { drag: .7 });
    if (kind === 'fire' || kind === 'sand') for (let i = 0; i < 5; i++) this.add1(x + rand(-.4, .4) * s, y + rand(.2, .9) * s, z + rand(-.4, .4) * s, rand(-2, 2), rand(2, 5), rand(-2, 2), rand(.2, .4), s * .3, s * .7, 3, 1.25, .3, .8, 0, { add: 1 });
    const d = Math.sqrt((x - this.ex) ** 2 + (z - this.ez) ** 2); this.shake = Math.max(this.shake, clamp(s * .42 / (1 + d * .11), 0, 1.6));
    if (d < 90) { const L = this.lights[0].t < this.lights[1].t ? this.lights[0] : this.lights[1]; L.l.position.set(x, y + 1.5, z); L.t = L.m = .22; L.i = s * 90; }
  },
  muzzle(x, y, z, dx, dy, dz, big) {
    if (!this.near(x, z, big ? 330 : 130)) return; const s = big ? .55 : .26;
    this.add1(x + dx * .2, y + dy * .2, z + dz * .2, 0, 0, 0, .05, s, s * 1.4, 4, 2.6, 1.1, 1, 2, { add: 1 });
    if (chance(big ? .35 : .5)) this.add1(x + dx * .5, y, z + dz * .5, dx * 2, .5, dz * 2, rand(.5, 1), .12, .6, .5, .5, .48, .22, 0, { drag: 2 });
  },
  tracer(x, y, z, dx, dy, dz, dist, enemy, speed = 420) { if (this.tr.length < this.TM) this.tr.push({ x, y, z, dx, dy, dz, d: dist, t: 0, sp: speed, e: enemy }); },
  smoke(x, y, z) { this.smokes.push({ x, y, z, r: .5, t: 22 }); },
  blocked(ax, ay, az, bx, by, bz) { // 연막이 시야를 가리는가
    for (const s of this.smokes) { if (s.r < 2) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((s.x - ax) * dx + (s.y + 1.5 - ay) * dy + (s.z - az) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6), 0, 1), ex = ax + dx * t - s.x, ey = ay + dy * t - s.y - 1.5, ez = az + dz * t - s.z; if (ex * ex + ey * ey + ez * ez < s.r * s.r) return true; } return false;
  },
  update(dt, cam) {
    this.ex = cam.position.x; this.ez = cam.position.z; this.shake = Math.max(0, this.shake - dt * 1.9);
    for (const L of this.lights) { L.t = Math.max(0, L.t - dt); L.l.intensity = L.i * L.t / L.m; }
    for (const e of this.emit) { e.a = (e.a || 0) + dt * e.rate * this.scale; if (e.life !== undefined && (e.life -= dt) < 0) { e.dead = 1; continue; } while (e.a > 1) { e.a--; if (!this.near(e.x, e.z, 420)) continue; const s = e.size; if (e.fire && chance(.55)) this.add1(e.x + rand(-1, 1) * s * .35, e.y + rand(0, .5), e.z + rand(-1, 1) * s * .35, 0, rand(1.5, 3), 0, rand(.4, .8), s * .32, s * .12, 2.6, 1, .22, .75, 0, { add: 1 }); this.add1(e.x + rand(-1, 1) * s * .4, e.y + (e.fire ? s * .6 : .2), e.z + rand(-1, 1) * s * .4, rand(.6, 1.6), rand(1.2, 2.4) * (e.up || 1), rand(.1, .7), rand(5, 9), s * .5, s * rand(1.8, 3), e.c, e.c, e.c * 1.02, e.al || .5, 0, { drag: .06 }); } }
    this.emit = this.emit.filter(e => !e.dead);
    for (const s of this.smokes) { s.t -= dt; s.r = s.t > 3 ? Math.min(5.6, s.r + dt * 1.7) : Math.max(0, s.r - dt * 1.8); s.a = (s.a || 0) + dt * 13; while (s.a > 1 && s.t > 2) { s.a--; this.add1(s.x + gauss() * s.r * .8, s.y + rand(.3, 2.4), s.z + gauss() * s.r * .8, rand(-.2, .5), rand(.1, .5), rand(-.2, .3), rand(2.5, 4), 1, rand(2.4, 3.4), .62, .64, .63, .55, 0); } }
    if (this.smokes.length && this.smokes[0].t < 0) this.smokes.shift();
    for (let i = 0; i < this.q.length; i++) if ((this.q[i].t -= dt) <= 0) { const o = this.q[i]; this.q[i] = this.q[this.q.length - 1]; this.q.pop(); i--; o.f(); }
    const { p, v, a1, a2, a3 } = this, A = a1.array, B = a2.array, C = a3.array;
    for (let i = 0; i < this.n; i++) {
      if ((this.life[i] -= dt) <= 0) { const j = --this.n; if (i !== j) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = p[j * 3 + k]; v[i * 3 + k] = v[j * 3 + k]; } for (let k = 0; k < 4; k++) this.col[i * 4 + k] = this.col[j * 4 + k]; for (const a of [this.life, this.max, this.s0, this.s1, this.rot, this.rv, this.tex, this.add, this.drag, this.grav, this.asp]) a[i] = a[j]; } i--; continue; }
      const k = i * 3, dr = this.drag[i] ? Math.exp(-this.drag[i] * dt) : 1; v[k] *= dr; v[k + 1] = v[k + 1] * dr - this.grav[i] * dt; v[k + 2] *= dr; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; this.rot[i] += this.rv[i] * dt;
      const u = 1 - this.life[i] / this.max[i], q = i * 4, fade = u < .1 ? u * 10 : 1 - (u - .1) / .9; A[q] = p[k]; A[q + 1] = p[k + 1]; A[q + 2] = p[k + 2]; A[q + 3] = lerp(this.s0[i], this.s1[i], 1 - (1 - u) * (1 - u)); B[q] = this.col[q]; B[q + 1] = this.col[q + 1]; B[q + 2] = this.col[q + 2]; B[q + 3] = this.col[q + 3] * (this.max[i] < .2 ? 1 - u * .5 : fade); C[q] = this.rot[i]; C[q + 1] = this.tex[i]; C[q + 2] = this.add[i]; C[q + 3] = this.asp[i];
    }
    this.geo.instanceCount = this.n; for (const a of [a1, a2, a3]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
    let m = 0; const ta = this.ta.array, tb = this.tb.array, tc = this.tc.array;
    this.tr = this.tr.filter(r => { r.t += dt; const h = r.t * r.sp, tl = Math.max(0, h - 8); if (tl > r.d) return false; const hd = Math.min(h, r.d); ta[m * 3] = r.x + r.dx * tl; ta[m * 3 + 1] = r.y + r.dy * tl; ta[m * 3 + 2] = r.z + r.dz * tl; tb[m * 3] = r.x + r.dx * hd; tb[m * 3 + 1] = r.y + r.dy * hd; tb[m * 3 + 2] = r.z + r.dz * hd; const c = m * 4; if (r.e) { tc[c] = 2.6; tc[c + 1] = 2.2; tc[c + 2] = 1.1; } else { tc[c] = 2.8; tc[c + 1] = .9; tc[c + 2] = .45; } tc[c + 3] = .95; m++; return true; });
    this.tg.instanceCount = m; this.ta.needsUpdate = this.tb.needsUpdate = this.tc.needsUpdate = true;
  },
};
