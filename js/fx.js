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
      uniforms: { uT: { value: TEX.atlas }, uNoise: { value: NOISE }, uFogC: { value: FOG.color }, uFogD: { value: FOG.density } },
      vertexShader: `attribute vec4 i1,i2,i3; varying vec2 vU; varying vec4 vC,vE; varying float vD;
       void main(){ float c=cos(i3.x),s=sin(i3.x); vec2 q=position.xy; q.y*=i3.w; vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*i1.w; vec4 v=viewMatrix*vec4(i1.xyz,1.); v.xy+=r; vD=-v.z; vU=position.xy*.5+.5; vC=i2; vE=vec4(floor(i3.y+.001),fract(i3.y+.001),i3.z,i1.x*.13+i1.z*.07); gl_Position=projectionMatrix*v; }`,
      /* vE = 그림 번호, 나이(0~1), 가산 여부, 난수 */
      fragmentShader: `uniform sampler2D uT,uNoise; uniform vec3 uFogC; uniform float uFogD; varying vec2 vU; varying vec4 vC,vE; varying float vD;
       void main(){ vec2 g=vec2(mod(vE.x,4.),floor(vE.x/4.)); vec4 t=texture2D(uT,(vU*.97+.015+g)*vec2(.25,.5)); float a=t.a; bool gl=abs(vE.x-5.)<.5; if(!gl){ float n=texture2D(uNoise,vU*.5+vE.w).r; a*=smoothstep(vE.y*.62-.1,vE.y*.62+.42,n+a*.42); }
        a*=vC.a*clamp((vD-.3)*1.3,0.,1.); if(a<.004) discard; float f=1.-exp(-uFogD*uFogD*vD*vD); vec3 c=vC.rgb*(gl?1.:t.r*1.75+.06); if(vE.x>6.5) c=vC.rgb*mix(vec3(.55,.16,.05),vec3(1.5,1.25,.8),t.r); c=vE.z>.5?c*(1.-f*.7):mix(c,uFogC,f); gl_FragColor=vec4(c*a,a*(1.-vE.z)); }` });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    /* 예광탄 */
    const T = this.TM = 260, tg = this.tg = new THREE.InstancedBufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); tg.setIndex([0, 1, 2, 0, 2, 3]);
    this.ta = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3); this.tb = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3); this.tc = new THREE.InstancedBufferAttribute(new Float32Array(T * 4), 4); tg.setAttribute('a', this.ta); tg.setAttribute('b', this.tb); tg.setAttribute('c', this.tc);
    const tm = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 a,b; attribute vec4 c; varying vec4 vC; varying vec2 u; void main(){ vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.); if(A.z>-.1){ A=mix(A,B,clamp((A.z+.1)/(A.z-B.z),0.,1.)); } if(B.z>-.1){ B=mix(B,A,clamp((B.z+.1)/(B.z-A.z),0.,1.)); } vec4 p=mix(A,B,position.x); vec2 d=B.xy/-B.z-A.xy/-A.z; d=length(d)<1e-5?vec2(1.,0.):normalize(d); float w=max(.014,-p.z*.0007); p.xy+=vec2(-d.y,d.x)*position.y*w; vC=c; u=position.xy; gl_Position=projectionMatrix*p; }`, fragmentShader: 'varying vec4 vC; varying vec2 u; void main(){ gl_FragColor=vec4(vC.rgb,vC.a*max(0.,1.-u.y*u.y)*smoothstep(0.,.5,u.x)); }' })); tm.frustumCulled = false; tm.renderOrder = 6; scene.add(tm);
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffb060, 0, 60, 1.6); scene.add(l); return { l, t: 0, m: 1, i: 0 }; });
  },
  /* x,y,z, vx,vy,vz, 수명, 크기0→1, 색, 투명도, 텍스처, 옵션 */
  add1(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, tex, o) {
    let i; if (this.n < this.MAX) i = this.n++; else i = Math.random() * this.MAX | 0;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz; this.life[i] = this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1;
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.col[i * 4 + 3] = a; if (tex === 0) tex = o && o.add ? 7 : Math.random() * 4 | 0; else tex += 3; this.tex[i] = tex; const up = tex < 4 || tex > 5; this.add[i] = o && o.add || 0; this.drag[i] = o && o.drag || 0; this.grav[i] = o && o.grav || 0; this.asp[i] = o && o.asp || 1; this.rot[i] = tex === 6 ? 0 : up ? (Math.random() - .5) * 1.1 : Math.random() * TAU; this.rv[i] = tex === 6 ? 0 : (Math.random() - .5) * (o && o.spin || (up ? .22 : .8));
  },
  near(x, z, d) { const dx = x - this.ex, dz = z - this.ez; return dx * dx + dz * dz < d * d; },
  impact(x, y, z, kind) {
    const far = !this.near(x, z, 90); if (far && chance(.45)) return;
    if (kind === 'water') { this.add1(x, World.wave(x, z, TIME.value) + (far ? .7 : .5), z, 0, 0, 0, .42, .16, .34, .7, .72, .7, .8, 3, { asp: 2.4 }); if (!far) this.add1(x, .1, z, 0, .5, 0, .5, .15, .6, .6, .63, .62, .35, 0); return; }
    if (kind === 'flesh') { for (let k = 0; k < 3; k++) this.add1(x, y, z, rand(-1, 1), rand(0, 1.4), rand(-1, 1), .4, .08, .34, .17, .02, .015, .75, k ? 1 : 0, { grav: 3 }); return; }
    if (kind === 'metal') { for (let k = 0; k < 4; k++) this.add1(x, y, z, rand(-4, 4), rand(0, 5), rand(-4, 4), .22, .035, .01, 3, 1.9, .8, 1, 2, { add: 1, grav: 9 }); return; }
    const c = kind === 'stone' ? [.5, .48, .44] : z > 152 ? [.22, .17, .11] : [.42, .36, .27];
    this.add1(x, y + .12, z, rand(-.4, .4), rand(1, 2.2), rand(-.5, .1), rand(.35, .6), .1, rand(.4, .8), c[0], c[1], c[2], .8, 3, { drag: 2, asp: 1.8 }); this.add1(x, y + .1, z, rand(-.5, .5), rand(2, 4), rand(-.8, .2), .38, .08, .3, c[0] * .7, c[1] * .7, c[2] * .7, .9, 1, { grav: 9 });
  },
  explode(x, y, z, size, kind = 'sand') {
    const s = size, k = this.scale, w = kind === 'water', dk = z > 152, c = w ? [.66, .69, .67] : dk ? [.17, .13, .09] : [.33, .275, .2], n = q => Math.max(1, Math.round(q * k));
    this.add1(x, y + s * .35, z, 0, 0, 0, .1, s * .9, s * 1.5, 5, 3, 1.4, w ? .35 : .9, 2, { add: 1 });
    if (!w) for (let i = 0; i < n(kind === 'fire' ? 9 : 5); i++) this.add1(x + rand(-.35, .35) * s, y + rand(.1, .8) * s, z + rand(-.35, .35) * s, rand(-2, 2), rand(2, 6), rand(-2, 2), rand(.18, kind === 'fire' ? .7 : .38), s * .35, s * .85, 3.4, 1.9, .8, .9, 0, { add: 1 });
    for (let i = 0; i < n(5); i++) this.add1(x + rand(-.22, .22) * s, y + s * rand(.75, 1.15), z + rand(-.22, .22) * s, rand(-.7, .7), rand(3.5, 8) * Math.sqrt(s) * .55, rand(-.7, .7), rand(.8, 1.5), s * .45, s * rand(.85, 1.2), c[0], c[1], c[2], .96, 3, { asp: rand(1.4, 1.9), grav: 7, drag: .5 });
    for (let i = 0; i < n(6); i++) { const a = rand(TAU), q = rand(.3, 1); this.add1(x + Math.cos(a) * s * .2, y + s * rand(.3, .8), z + Math.sin(a) * s * .2, Math.cos(a) * s * 1.5 * q, rand(2, 5) * s * .7, Math.sin(a) * s * 1.5 * q, rand(.6, 1.2), s * .4, s * rand(.9, 1.4), c[0] * .85, c[1] * .85, c[2] * .85, .95, 1, { grav: 8, drag: .9 }); }
    if (!w) for (let i = 0; i < n(15); i++) { const a = rand(TAU), v = rand(3, 11); this.add1(x, y + .4, z, Math.cos(a) * v, rand(6, 17), Math.sin(a) * v, rand(1.2, 2.6), rand(.07, .26), .06, c[0] * .5, c[1] * .5, c[2] * .5, 1, 1, { grav: 14, spin: 9 }); }
    for (let i = 0; i < n(9); i++) { const a = i / 9 * TAU + rand(.6); this.add1(x + Math.cos(a) * s * .4, y + .35, z + Math.sin(a) * s * .4, Math.cos(a) * s * 2.4, rand(.3, 1), Math.sin(a) * s * 2.4, rand(1.2, 2.6), s * .32, s * rand(.8, 1.3), c[0] * 1.1, c[1] * 1.1, c[2] * 1.1, w ? .45 : .55, 0, { drag: 2.6 }); }
    for (let i = 0; i < n(8); i++) { const g = w ? .6 : dk ? .2 : .27; this.add1(x + rand(-.4, .4) * s, y + rand(.5, 1.7) * s, z + rand(-.4, .4) * s, rand(-.4, 1.1), rand(.8, 2.3), rand(-.4, .5), rand(2.6, 6), s * .6, s * rand(1.5, 2.5), g, g * .96, g * .9, w ? .28 : .6, 0, { drag: .6 }); }
    const d = Math.sqrt((x - this.ex) ** 2 + (z - this.ez) ** 2); this.shake = Math.max(this.shake, clamp(s * .42 / (1 + d * .11), 0, 1.6)); if (!w && d < s * 3.4) this.dirt = Math.max(this.dirt || 0, 1 - d / (s * 3.6));
    if (d < 90) { const L = this.lights[0]; L.l.position.set(x, y + 1.5, z); L.t = L.m = .24; L.i = s * 130; }
  },
  /* 전장을 떠도는 낮은 포연과 재 */
  haze(dt) {
    if (G.state === 'pause') return; this.hzT = (this.hzT || 0) + dt * 2.1 * this.scale; while (this.hzT > 1) { this.hzT--; const a = Math.random() * TAU, d = rand(16, 105), x = this.ex + Math.sin(a) * d, z = clamp(this.ez + Math.cos(a) * d, -30, 300), g = rand(.40, .54); this.add1(x, Math.max(World.h(x, z), 0) + rand(1, 3.4), z, rand(.5, 1.5), rand(0, .16), rand(-.2, .4), rand(7, 12), rand(3.5, 6), rand(8, 14), g, g, g * .98, rand(.09, .2), 0, { spin: .08 }); }
    this.asT = (this.asT || 0) + dt * 9 * this.scale; while (this.asT > 1) { this.asT--; this.add1(this.ex + rand(-9, 9), G.cam.position.y + rand(-1.5, 3.5), this.ez + rand(-9, 9), rand(.4, 1.6), rand(-.5, .3), rand(-.5, .5), rand(1.5, 3.5), .012, .008, .05, .05, .05, .8, 1, { spin: 5 }); }
  },
  muzzle(x, y, z, dx, dy, dz, big) {
    if (!this.near(x, z, big ? 330 : 130)) return; const s = big ? .55 : .26;
    this.add1(x + dx * .2, y + dy * .2, z + dz * .2, 0, 0, 0, .05, s, s * 1.4, 4, 2.6, 1.1, 1, 2, { add: 1 }); this.add1(x + dx * .3, y + dy * .3, z + dz * .3, 0, 0, 0, .06, s * .5, s * .8, 5, 3.4, 1.8, 1, 0, { add: 1 });
    if (chance(big ? .35 : .5)) this.add1(x + dx * .5, y, z + dz * .5, dx * 2, .5, dz * 2, rand(.5, 1), .12, .6, .5, .5, .48, .22, 0, { drag: 2 });
  },
  tracer(x, y, z, dx, dy, dz, dist, enemy, speed = 420) { if (this.tr.length < this.TM) this.tr.push({ x, y, z, dx, dy, dz, d: dist, t: 0, sp: speed, e: enemy }); },
  smoke(x, y, z) { this.smokes.push({ x, y, z, r: .5, t: 22 }); },
  blocked(ax, ay, az, bx, by, bz) { // 연막이 시야를 가리는가
    for (const s of this.smokes) { if (s.r < 2) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((s.x - ax) * dx + (s.y + 1.5 - ay) * dy + (s.z - az) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6), 0, 1), ex = ax + dx * t - s.x, ey = ay + dy * t - s.y - 1.5, ez = az + dz * t - s.z; if (ex * ex + ey * ey + ez * ez < s.r * s.r) return true; } return false;
  },
  update(dt, cam) {
    this.ex = cam.position.x; this.ez = cam.position.z; this.haze(dt); this.dirt = Math.max(0, (this.dirt || 0) - dt * .28); this.shake = Math.max(0, this.shake - dt * 1.9);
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
      const u = 1 - this.life[i] / this.max[i], q = i * 4, fade = u < .1 ? u * 10 : 1 - (u - .1) / .9; A[q] = p[k]; A[q + 1] = p[k + 1]; A[q + 2] = p[k + 2]; A[q + 3] = lerp(this.s0[i], this.s1[i], 1 - (1 - u) * (1 - u)); B[q] = this.col[q]; B[q + 1] = this.col[q + 1]; B[q + 2] = this.col[q + 2]; B[q + 3] = this.col[q + 3] * (this.max[i] < .2 ? 1 - u * .5 : fade); C[q] = this.rot[i]; C[q + 1] = this.tex[i] + u * .97; C[q + 2] = this.add[i]; C[q + 3] = this.asp[i];
    }
    this.geo.instanceCount = this.n; for (const a of [a1, a2, a3]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
    let m = 0; const ta = this.ta.array, tb = this.tb.array, tc = this.tc.array;
    this.tr = this.tr.filter(r => { r.t += dt; const h = r.t * r.sp, tl = Math.max(0, h - 8); if (tl > r.d) return false; const hd = Math.min(h, r.d); ta[m * 3] = r.x + r.dx * tl; ta[m * 3 + 1] = r.y + r.dy * tl; ta[m * 3 + 2] = r.z + r.dz * tl; tb[m * 3] = r.x + r.dx * hd; tb[m * 3 + 1] = r.y + r.dy * hd; tb[m * 3 + 2] = r.z + r.dz * hd; const c = m * 4; if (r.e) { tc[c] = 2.6; tc[c + 1] = 2.2; tc[c + 2] = 1.1; } else { tc[c] = 2.8; tc[c + 1] = .9; tc[c + 2] = .45; } tc[c + 3] = .95; m++; return true; });
    this.tg.instanceCount = m; this.ta.needsUpdate = this.tb.needsUpdate = this.tc.needsUpdate = true;
  },
};
