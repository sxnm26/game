'use strict';
/* 길 안내: 지금 할 일 하나만 골라 3D 화살표 · 빛기둥 · 바닥 갈매기표 · 화면 가장자리 화살표로 보여 준다 */
const GUIDE = {
  goal: null, path: [], N: 18, cov: null, ci: -1,
  COL: { go: 0xffc62e, flee: 0xff4a2e, enemy: 0xff4a2e },
  init(scene) {
    const B = o => new THREE.MeshBasicMaterial({ color: 0xffc62e, transparent: true, depthWrite: false, fog: false, ...o });
    /* 아래를 가리키는 입체 화살표 */
    const g = new GB(); g.set({ mt: MT.PLAIN, vary: 0 }); g.add(new THREE.ConeGeometry(.42, .62, 4, 1).rotateY(Math.PI / 4), { rot: [Math.PI, 0, 0], at: [0, .31, 0], s: [1, 1, .55] }).box(.3, .55, .2, { at: [0, .88, 0] }); const ag = g.build();
    this.arrow = new THREE.Group(); this.aM = [B({ opacity: .28, depthTest: false }), B({ opacity: 1 })]; this.aM.forEach((m, i) => { const q = new THREE.Mesh(ag, m); q.renderOrder = 8 + i; this.arrow.add(q); }); this.arrow.visible = false; scene.add(this.arrow);
    const V = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    this.col = { value: new THREE.Color(0xffc62e) }; this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 1, 20, 1, true).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: this.col, uTime: TIME }, vertexShader: V, fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float uTime; void main(){ float a=pow(1.-u.y,1.6)*(.34+.08*sin(u.y*40.-uTime*5.)); gl_FragColor=vec4(c*a,a); }' }));
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { c: this.col, uTime: TIME }, vertexShader: V, fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float uTime; void main(){ float r=length(u*2.-1.),p=fract(uTime*.7); float a=smoothstep(.07,.0,abs(r-.9))*.9+smoothstep(.16,.0,abs(r-p*.9))*(1.-p)*.7+smoothstep(1.,.2,r)*.10; if(r>1.) discard; gl_FragColor=vec4(c,a); }' }));
    for (const m of [this.beam, this.ring]) { m.visible = false; m.renderOrder = 7; m.frustumCulled = false; scene.add(m); }
    /* 바닥 갈매기표 */
    const s = new THREE.Shape([[-.42, -.30], [0, .16], [.42, -.30], [.42, -.02], [0, .44], [-.42, -.02]].map(p => new THREE.Vector2(p[0], -p[1]))), cg = new THREE.InstancedBufferGeometry().copy(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2)); this.cA = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.cB = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); cg.setAttribute('a', this.cA); cg.setAttribute('b', this.cB);
    this.chev = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: { c: this.col }, vertexShader: 'attribute vec4 a,b; varying float al; varying vec2 q; void main(){ al=b.w; q=position.xz; vec3 f=normalize(b.xyz),r=normalize(cross(vec3(0.,1.,0.),f)),n=cross(f,r); gl_Position=projectionMatrix*viewMatrix*vec4(a.xyz+(r*position.x+f*position.z+n*.03)*a.w,1.); }', fragmentShader: 'varying float al; varying vec2 q; uniform vec3 c; void main(){ gl_FragColor=vec4(c,al); }' })); this.chev.frustumCulled = false; this.chev.renderOrder = 7; cg.instanceCount = 0; scene.add(this.chev);
    /* 설치할 자리에 겹쳐 보이는 뱅갈로르 */
    this.ghM = B({ opacity: .4 }); this.ghost = new THREE.Mesh(new GB().cyl(.05, .05, 4.4, 12, { rot: rotZ, mt: MT.PLAIN }).build(), this.ghM); this.ghost.visible = false; scene.add(this.ghost);
  },
  reset() { this.goal = null; this.path = []; this.cov = null; this.ci = -1; },
  /* 지금 가야 할 곳 {x,y,z,t,k} */
  pick() {
    const p = G.phase, W = World, o = (x, z, t, k = 'go', h = 0) => ({ x, z, y: W.h(x, z) + h, t, k });
    if (P.boat) return P.boat.st === 'in' ? null : o(P.boat.x, P.boat.z + 11, '앞으로 뛰어내려라', 'go', .8);
    if (p <= PH.BEACH) return o(Math.abs(P.x - GULLY[0]) < Math.abs(P.x - GULLY[1]) ? GULLY[0] : GULLY[1], 141.2, '자갈 둑');
    if (p === PH.BREACH) {
      if (G.bs === 'get') { const b = G.bun.filter(b => b.on).sort((a, c) => hyp(a.x - P.x, a.z - P.z) - hyp(c.x - P.x, c.z - P.z))[0]; return b && { ...o(b.x, b.z, '폭약통을 가진 공병', 'go', .5), r: 1.5 }; }
      if (G.bs === 'put') return o(G.bx, 156.2, '여기에 폭약통 설치');
      return P.z > 144.5 ? o(P.x, 141.4, '둑 아래로 대피', 'flee') : null;
    }
    if (p === PH.BLUFF) return o(G.bx, W.crest(G.bx) - 3, '절벽 위 참호');
    if (p === PH.BUNKER) {
      const c0 = CASES[this.ci]; if (c0 && c0.fuse && !G.cases[this.ci]) { const s = Math.abs(P.x - c0.door) > .5 ? Math.sign(P.x - c0.door) : 1, x = c0.door + s * 14; return hyp(P.x - c0.x, P.z - c0.z) < 13 ? o(x, W.trenchZ(x), '터진다! 대피', 'flee') : null; }
      if (this.ci < 0 || G.cases[this.ci]) { this.ci = -1; let b = 1e9; CASES.forEach((c, i) => { const d = Math.abs(c.x - P.x); if (!G.cases[i] && d < b) { b = d; this.ci = i; } }); } if (this.ci < 0) return null;
      const c = CASES[this.ci]; return { x: c.door, z: c.z + 3.3, y: c.floor + .3, t: `${c.name} 입구`, k: 'go' };
    }
    if (p === PH.COUNTER) {
      if (!P.mg && !G.usedMg) { const g = Battle.mgs.filter(g => g.usable).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; if (g) return { ...o(g.x, g.z - .8, 'MG42 잡기', 'go', .4) }; }
      if (!P.mg && hyp(P.x - G.cp.x, P.z - G.cp.z) > 24) return o(G.cp.x, G.cp.z, '진지로 돌아가라');
      if ((this.eT = (this.eT || 0) - 1) < 0) { this.eT = 6; let b = null, d = 1e9; for (const a of Battle.ag) if (a.on && a.st === ST.CHARGE) { const q = hyp(a.x - P.x, a.z - P.z); if (q < d) { d = q; b = a; } } this.en = b; } const e = this.en; return e && e.on && e.st === ST.CHARGE ? { x: e.x, z: e.z, y: e.y + 1.6, t: '돌격하는 적', k: 'enemy' } : null;
    }
    return null;
  },
  /* 목표까지 실제로 걸어갈 수 있는 경유지 */
  route(g) {
    const L = [], W = World, add = (x, z) => L.push([x, z]); if (!g || g.k === 'enemy') return L; const p = G.phase;
    if (P.boat) { add(P.boat.x, P.boat.z + 11); return L; }
    if (p <= PH.BEACH && P.z < 122) { // 다음 엄폐물을 거쳐 간다
      const c = this.cov; if (!c || P.z > c.z - 1.2 || c.z - P.z > 40 || Math.abs(c.x - P.x) > 26) { let b = null, bs = 1e9; for (const q of W.covers) { const dz = q.z - P.z; if (dz < 8 || dz > 34 || q.kind === 'post') continue; const s = Math.abs(q.x - lerp(P.x, g.x, dz / Math.max(20, g.z - P.z))) * 1.3 + Math.abs(dz - 17) * .5; if (s < bs) { bs = s; b = q; } } this.cov = b; } if (this.cov) add(this.cov.x, this.cov.z);
    } else this.cov = null;
    if (p === PH.BLUFF) { const q = W.gaps.reduce((a, b) => Math.abs(b.x - P.x) < Math.abs(a.x - P.x) ? b : a, W.gaps[0]); if (P.z < 162.5 && q) { if (P.z < 154) add(q.x, 155.5); add(q.x, 163.5); } for (const z of [172, 184, 196, 208, 220]) if (z > P.z + 2 && z < g.z - 4) add(G.bx, z); }
    if (p === PH.BUNKER) { const c = CASES[this.ci], tz = W.trenchZ; if (g.k === 'flee') { if (P.z < tz.call(W, c.door) - 1.2) add(c.door, tz.call(W, c.door)); } else if (!(Math.abs(P.x - c.door) < 1.8 && P.z < tz.call(W, c.door) + .6 && P.z > c.z - 3)) { const s = Math.sign(c.door - P.x); if (Math.abs(c.door - P.x) > 5) for (let x = P.x + s * 3; (c.door - x) * s > 3; x += s * 5) add(x, tz.call(W, x)); add(c.door, tz.call(W, c.door)); } }
    add(g.x, g.z); return L;
  },
  update(dt) {
    const on = G.state === 'play' && P.alive, g = this.goal = on ? this.pick() : null, L = this.path = this.route(g), t = TIME.value, C = this.chev.geometry; if (g) { this.col.value.setHex(this.COL[g.k]); for (const m of this.aM) m.color.copy(this.col.value); }
    const d = g ? hyp(g.x - P.x, g.z - P.z) : 0; this.d = d; this.arrow.visible = !!g && (d > 1.2 || g.k === 'enemy'); this.beam.visible = !!g && g.k !== 'enemy' && d > 5; this.ring.visible = !!g && g.k !== 'enemy';
    if (g) { const s = clamp(.24 + d * .034, .3, 5.5) * (g.k === 'enemy' ? .8 : 1), up = this.up = g.k === 'enemy' ? .5 : clamp(.55 + d * .075, .55, 1.75); this.arrow.position.set(g.x, g.y + up + Math.sin(t * 3.4) * .14 * s, g.z); this.arrow.scale.setScalar(s); this.arrow.rotation.y = t * 1.6; this.beam.position.set(g.x, g.y - .3, g.z); this.beam.scale.set(1 + d * .012, 26, 1 + d * .012); const r = g.r || 1.15; this.ring.position.set(g.x, World.groundAt(g.x, g.z, g.y + .8) + (g.z > 152 ? .16 : .07), g.z); this.ring.scale.set(r, 1, r); }
    /* 갈매기표를 경로를 따라 흘려보낸다 */
    let n = 0; if (L.length && g.k !== 'enemy' && !P.boat) { const A = this.cA.array, B = this.cB.array, S = 1.9; let x = P.x, z = P.z, s = 1.5 + (t * 1.5 % S), acc = 0, i = 0; while (i < L.length && n < this.N) { const [tx, tz] = L[i], l = hyp(tx - x, tz - z); if (l < .01) { i++; continue; } while (s <= acc + l && n < this.N) { const k = (s - acc) / l, X = lerp(x, tx, k), Z2 = lerp(z, tz, k), fx = (tx - x) / l, fz = (tz - z) / l, up = Z2 > 153 && Z2 < 232 ? .2 : .07, y = World.h(X, Z2); A[n * 4] = X; A[n * 4 + 1] = y + up; A[n * 4 + 2] = Z2; A[n * 4 + 3] = .9; B[n * 4] = fx; B[n * 4 + 1] = clamp(World.h(X + fx * .4, Z2 + fz * .4) - World.h(X - fx * .4, Z2 - fz * .4), -1, 1) / .8; B[n * 4 + 2] = fz; B[n * 4 + 3] = .85 * sstep(1.4, 3, s) * (1 - sstep(this.N * S * .55, this.N * S, s)); n++; s += S; } acc += l; x = tx; z = tz; i++; } }
    C.instanceCount = n; this.chev.visible = n > 0; if (n) { this.cA.needsUpdate = this.cB.needsUpdate = true; }
    const gh = on && G.phase === PH.BREACH && G.bs === 'put'; this.ghost.visible = gh; if (gh) { this.ghost.position.set(G.bx, World.h(G.bx, 158.4) + .28, 158.6); this.ghM.opacity = .35 + .25 * Math.sin(t * 5); }
  },
  /* 화면 표시: 목표 위 이름표, 화면 밖이면 가장자리 화살표, 위쪽 나침반 */
  hud(cam) {
    const g = this.goal, m = $('mk'), c = $('cmp'); if (!g) { m.style.display = 'none'; c.classList.add('none'); return; }
    cam.updateMatrixWorld(); const v = this._v || (this._v = new THREE.Vector3()), s = clamp(.24 + this.d * .034, .3, 5.5); v.set(g.x, g.y + (this.up || 0) + 1.25 * s, g.z).applyMatrix4(cam.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(cam.projectionMatrix); let X = v.x, Y = v.y; if (back) { X = -X; Y = -Y; } const off = back || Math.abs(X) > .9 || Y > .8 || Y < -.62; let r = 0; if (off) { const a = Math.atan2(X, back ? -Math.abs(Y) - .2 : Y), ex = In.touch ? .62 : .8, k = 1 / Math.max(Math.abs(Math.sin(a)) / ex, Math.abs(Math.cos(a)) / .5); r = Math.atan2(Math.sin(a) * k * cam.aspect, Math.cos(a) * k); X = Math.sin(a) * k; Y = Math.max(Math.cos(a) * k, In.touch ? -.3 : -.5); }
    m.style.display = off && this.d < 3 ? 'none' : 'block'; m.className = g.k + (off ? ' off' : ''); m.style.transform = `translate(${((X * .5 + .5) * innerWidth).toFixed(1)}px,${((-Y * .5 + .5) * innerHeight).toFixed(1)}px)`; m.firstElementChild.style.transform = `translate(-50%,-50%) rotate(${r.toFixed(3)}rad)`; const tx = this.d < 3 ? g.t : `${g.t} ${Math.round(this.d)}m`; if (m._t !== tx) m.lastElementChild.textContent = m._t = tx;
    const w = this.path[0] || [g.x, g.z], q = this.path.find(p => hyp(p[0] - P.x, p[1] - P.z) > 2) || w; c.classList.remove('none'); c.style.setProperty('--c', g.k === 'go' ? 'var(--hot)' : '#ff6a4e'); c.firstElementChild.style.transform = `rotate(${angDiff(P.yaw, Math.atan2(q[0] - P.x, q[1] - P.z)).toFixed(3)}rad)`;
  },
};
