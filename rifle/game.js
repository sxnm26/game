/* =====================================================================
   한 자루 — 주요 수치 모음
   거리 = m, 시간 = 초, 속도 = m/s, 각도 = 도(°)
   여기 숫자만 바꿔도 난이도와 손맛을 조절할 수 있습니다.
   ===================================================================== */
const CONFIG = {
  // 이동 구역
  field: {
    width: 80, depth: 40,        // 가로 × 세로
    outsideGrace: 0.6,           // 경계를 넘고 화살이 쏟아지기까지
    outsideDamage: 6, outsideTick: 0.35, // 바깥에서 맞는 피해와 간격
    flagGap: 8,                  // 깃발 간격
  },

  // 플레이어
  player: {
    hp: 100, walk: 5, run: 8.6,
    dodgeSpeed: 15, dodgeTime: 0.38, dodgeCooldown: 1.1, // 회피 중에는 피해를 받지 않음
    shoveRadius: 5.5, shovePush: 13, shoveStun: 1.1, shoveCooldown: 5,
  },

  // 소총
  rifle: {
    switchTime: 0.5, reloadTime: 2, range: 240,
    auto: {
      name: '자동', mag: 50, rate: 10, penetration: 2,
      strongRange: 30, farPenetration: 1,   // 30m 안쪽은 관통력 2, 그 밖은 1
      spreadMin: 0.35, spreadMax: 3.2, spreadPerShot: 0.24, spreadRecover: 7,
      recoil: 0.24, shake: 0.13, holdMouse: true, holdTouch: true,
    },
    semi: {
      name: '반자동', mag: 30, rate: 3, penetration: 4,
      strongRange: Infinity, farPenetration: 4,
      spreadMin: 0.04, spreadMax: 0.5, spreadPerShot: 0.12, spreadRecover: 3,
      recoil: 1.0, shake: 0.32, holdMouse: false, holdTouch: true, // 마우스는 한 번 클릭에 한 발
    },
  },

  // 적 (cost = 관통 소모량)
  enemies: {
    peasant: { name: '농민병', cost: 1, speed: 5.6, damage: 5, reach: 1.7, windup: 0.45, recover: 1.0, radius: 0.46, height: 1.85 },
    shield:  { name: '방패병', cost: 2, speed: 3.0, damage: 7, reach: 2.1, windup: 0.55, recover: 1.1, radius: 0.55, height: 1.95 },
    archer:  { name: '궁수',   cost: 1, speed: 4.2, damage: 3, reach: 1.6, windup: 0.5,  recover: 1.2, radius: 0.46, height: 1.85 },
    cavalry: { name: '기병',   cost: 3, speed: 12,  damage: 16, reach: 1.9, windup: 0,   recover: 0,   radius: 0.95, height: 2.7 },
  },
  maxAttackers: 7,               // 동시에 무기를 휘두르는 근접병 수
  marchDistance: 80, marchBoost: 1.75, // 이 거리보다 멀면 빠르게 행군
  coverBreak: 34,                // 방패 뒤 농민병이 뛰쳐나오는 거리
  passRatio: 0.3,                // 플레이어를 지나쳐 옆·뒤로 도는 농민병 비율

  // 화살비
  volley: {
    interval: 4.2, minInterval: 2.0, // 궁수가 많을수록 간격이 짧아짐
    warn: 1.9, radius: 3.4,      // 바닥 표시 후 떨어지기까지, 표시 반지름
    baseDamage: 7, damagePerArcher: 0.8, maxDamage: 16, maxArchers: 12,
    holdNear: 58, holdFar: 78,   // 궁수가 멈춰 서는 거리
  },

  // 웨이브
  waves: {
    totals: [50, 150, 400, 1000], growth: 1.35, // 5웨이브부터 직전 인원 × growth
    maxAlive: 250, rest: 5, firstDelay: 2.5,
    spawnDistance: 128,          // 적이 나타나는 정면 지평선까지의 거리
    // 웨이브별 병력 비율 (마지막 줄은 이후 웨이브에도 사용)
    mix: [
      { peasant: 1 },
      { peasant: 0.8, shield: 0.2 },
      { peasant: 0.7, shield: 0.18, archer: 0.12 },
      { peasant: 0.63, shield: 0.16, archer: 0.09, cavalry: 0.12 },
    ],
    archerMax: 36, cavalryMax: 24,           // 동시에 나와 있을 수 있는 수
    cavalryStart: 0.3, cavalryGap: 7,        // 웨이브의 30%가 나온 뒤부터, 돌격대 간격
  },

  // 쓰러진 뒤
  corpse: { fall: 0.5, lie: 2.4, sink: 1.8 },

  // 카메라와 조준
  camera: {
    distance: 6.8, pivot: 2.2, rise: 1.6, shoulder: 0.95,
    fov: 58, fovPortrait: 74, fovRun: 5, pitchMin: -50, pitchMax: 12,
    mouse: 0.0022, touch: 0.0052,
  },

  fx: { shake: 1, dust: 1, maxPixelRatio: 2, maxPixelRatioTouch: 1.6, grass: 5200, grassTouch: 2600 },
};

/* ===================================================================== */

const THREE_URLS = [
  'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js',
  'https://unpkg.com/three@0.180.0/build/three.module.min.js',
];

(async () => {
  let THREE = null;
  for (const url of THREE_URLS) {
    try { THREE = await import(url); break; } catch (e) { console.warn('three.js 불러오기 실패:', url, e); }
  }
  const btn = document.getElementById('start');
  if (!THREE) { btn.textContent = '인터넷 연결을 확인하세요'; return; }
  try { startApp(THREE); } catch (e) {
    console.error(e);
    btn.textContent = '3D 화면을 켤 수 없습니다';
  }
})();

function startApp(THREE) {
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = a => a[Math.random() * a.length | 0];
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hanjaru.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('hanjaru.' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } },
  };

  const HALF_W = CONFIG.field.width / 2, HALF_D = CONFIG.field.depth / 2;
  const TYPES = Object.keys(CONFIG.enemies);
  const isTouchDevice = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (isTouchDevice) document.body.classList.add('touch');

  /* =========================== 렌더러와 셰이더 =========================== */
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0xcfc3a4);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.25, 700);
  const lin = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

  const U = {
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(-0.78, 0.5, 0.24).normalize() },
    uSunCol: { value: lin('#ffe2b0').multiplyScalar(1.05) },
    uSkyAmb: { value: lin('#b7cdd6').multiplyScalar(0.72) },
    uGndAmb: { value: lin('#9a8157').multiplyScalar(0.62) },
    uHaze: { value: lin('#dccfae') },
    uHazeSun: { value: lin('#ffe9bd') },
    uZenith: { value: lin('#6f9fb4') },
    uFogD: { value: 0.0088 },
    uFlash: { value: new THREE.Vector4(0, 0, 0, 0) },
    uHalf: { value: new THREE.Vector2(HALF_W, HALF_D) },
  };

  const GLSL_COMMON = `
    uniform float uTime, uFogD; uniform vec3 uSun, uSunCol, uSkyAmb, uGndAmb, uHaze, uHazeSun, uZenith; uniform vec4 uFlash; uniform vec2 uHalf;
    float fogF(float d){ float f=d*uFogD; return 1.-exp(-f*f); }
    vec3 hazeCol(vec3 v){ vec2 h=normalize(v.xz+1e-5), s=normalize(uSun.xz); return mix(uHaze,uHazeSun,pow(max(dot(h,s),0.),3.)*.9); }
    vec3 lit(vec3 n, vec3 w){
      vec3 l=mix(uGndAmb,uSkyAmb,n.y*.5+.5)+uSunCol*max(dot(n,uSun),0.);
      vec3 f=uFlash.xyz-w; float d=dot(f,f); l+=vec3(1.,.72,.36)*uFlash.w*max(dot(n,normalize(f))*.7+.3,0.)/(1.+d*.09);
      return l; }`;
  const GLSL_GROUND = `
    float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    vec3 groundCol(vec2 w){
      float a=vn(w*.035), b=vn(w*.13+9.), c=vn(w*.6+3.);
      vec3 straw=vec3(.50,.36,.115), olive=vec3(.235,.235,.062), dirt=vec3(.36,.225,.095);
      vec3 col=mix(olive,straw,smoothstep(.25,.75,a*.6+b*.4));
      col=mix(col,dirt,smoothstep(.62,.86,b*.65+c*.35)*.7);
      vec2 q=abs(w)-uHalf; float inside=1.-smoothstep(-2.,3.,max(q.x,q.y)+(b-.5)*3.);
      col=mix(col,mix(dirt,straw,.45),inside*.36);
      return col*(.86+.28*c); }`;

  /* 캐릭터 셰이더: 블록마다 '부위' 번호를 두고 GPU에서 팔다리를 움직인다.
     부위 0 몸 / 1·2 다리 / 3·4 팔 / 5 천 / 6~9 말 다리 / 10 꼬리·스카프 */
  const GLSL_POSE = `
    attribute vec3 aCol, aPivot; attribute vec4 aMeta;
    #ifdef USE_INSTANCING
      attribute vec4 iAnim, iLook; attribute vec3 iTint;
    #else
      const vec4 iAnim=vec4(0.), iLook=vec4(0.); const vec3 iTint=vec3(1.);
    #endif
    vec3 rx(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
    void pose(inout vec3 p, inout vec3 n){
      int k=int(aMeta.x+.5);
      if(aMeta.y>.5 && abs((aMeta.y<1.5?iLook.x:iLook.y)-aMeta.z)>.5){ p=vec3(0.,.5,0.); return; }
      float ph=iAnim.x, amp=iAnim.y, a=0.;
      if(k==1) a=sin(ph)*amp; else if(k==2) a=-sin(ph)*amp;
      else if(k==3) a=iAnim.w; else if(k==4) a=iAnim.z;
      else if(k==6) a=sin(ph)*amp; else if(k==7) a=sin(ph+.7)*amp;
      else if(k==8) a=sin(ph+2.7)*amp; else if(k==9) a=sin(ph+3.4)*amp;
      if(a!=0.){ p=aPivot+rx(p-aPivot,a); n=rx(n,a); }
      float q=uTime*6.5+ph*.3;
      if(k==5){ float w=abs(p.x-aPivot.x); p.z+=sin(q-w*4.)*w*.2; p.y-=w*w*.05; }
      if(k==10){ float w=length(p-aPivot); p.x+=sin(q-w*5.)*w*.22; }
      if(k!=1&&k!=2){ vec3 h=vec3(0.,.85,0.); p=h+rx(p-h,iLook.z); n=rx(n,iLook.z); }
      p.y+=abs(cos(ph))*amp*.07;
    }`;
  const charMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: GLSL_COMMON + GLSL_POSE + `
      varying vec3 vC, vW;
      void main(){
        vec3 p=position, n=normal; pose(p,n);
        #ifdef USE_INSTANCING
          mat4 m=modelMatrix*instanceMatrix;
        #else
          mat4 m=modelMatrix;
        #endif
        vec4 w=m*vec4(p,1.); n=normalize(mat3(m)*n);
        vec3 c=aCol*mix(vec3(1.),iTint,aMeta.w);
        c*=lit(n,w.xyz)*mix(.72,1.,smoothstep(0.,1.1,position.y));
        vec3 v=normalize(cameraPosition-w.xyz);
        c+=uSunCol*.10*pow(1.-max(dot(n,v),0.),3.);
        vC=mix(c,vec3(1.5,1.35,1.),iLook.w); vW=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: GLSL_COMMON + `
      varying vec3 vC, vW;
      void main(){ vec3 v=vW-cameraPosition; gl_FragColor=vec4(mix(vC,hazeCol(v),fogF(length(v))),1.);
        #include <colorspace_fragment>
      }`,
  });
  // 평평한 들판이므로 그림자는 같은 모양을 바닥에 눌러 그린다. 스텐실로 겹침을 막는다.
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementStencilOp,
    vertexShader: GLSL_COMMON + GLSL_POSE + `
      varying float vD;
      void main(){
        vec3 p=position, n=normal; pose(p,n);
        #ifdef USE_INSTANCING
          vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
        #else
          vec4 w=modelMatrix*vec4(p,1.);
        #endif
        w.y=max(w.y,0.); w.xz-=uSun.xz/uSun.y*w.y; w.y=.02; vD=distance(w.xyz,cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: GLSL_COMMON + `varying float vD; void main(){ gl_FragColor=vec4(.05,.045,.06,.46*(1.-fogF(vD))); }`,
  });

  /* 블록 모형 만들기 */
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const FACES = [[0, 1, 1], [0, 1, -1], [1, 2, 1], [1, 2, -1], [2, 0, 1], [2, 0, -1]];
  /** b: {s:[폭,높이,깊이], p:위치, c:색, r:회전, part:부위, piv:회전축, slot/id:변형, tint:개인색 비율, tp:[윗면 x,z 비율]} */
  function buildGeo(blocks) {
    const pos = [], nor = [], col = [], meta = [], piv = [], idx = [];
    for (const b of blocks) {
      const q = b.q || _q.setFromEuler(_e.set(...(b.r || [0, 0, 0]))).clone();
      const c = lin(b.c), tp = b.tp || [1, 1], P = b.piv || [0, 0, 0], h = [b.s[0] / 2, b.s[1] / 2, b.s[2] / 2];
      for (const [u, v, sg] of FACES) {
        const w = 3 - u - v, base = pos.length / 3, pts = [];
        for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const t = [0, 0, 0]; t[u] = a * h[u] * sg; t[v] = d * h[v]; t[w] = sg * h[w];
          if (t[1] > 0) { t[0] *= tp[0]; t[2] *= tp[1]; }
          pts.push(new THREE.Vector3(...t).applyQuaternion(q).add(_v.set(...b.p)));
        }
        const n = new THREE.Vector3().crossVectors(_v.subVectors(pts[1], pts[0]), _v2.subVectors(pts[2], pts[0]));
        if (n.lengthSq() < 1e-12) n.crossVectors(_v.subVectors(pts[2], pts[0]), _v2.subVectors(pts[3], pts[0]));
        n.normalize();
        for (const p of pts) {
          pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.x, c.y, c.z);
          meta.push(b.part || 0, b.slot || 0, b.id || 0, b.tint || 0); piv.push(...P);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('aCol', F(col, 3));
    g.setAttribute('aMeta', F(meta, 4)); g.setAttribute('aPivot', F(piv, 3)); g.setIndex(idx);
    return g;
  }
  const limb = (a, b, w, d, c, o = {}) => {
    _v.set(...a); _v2.set(...b); const l = _v.distanceTo(_v2);
    return { s: [w, l, d], p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q: new THREE.Quaternion().setFromUnitVectors(UP, _v2.sub(_v).normalize()), c, ...o };
  };

  /** 적 한 종류 = InstancedMesh 하나 + 같은 데이터를 쓰는 그림자 하나 */
  function crowdMesh(blocks, cap, shadow = true) {
    const geo = buildGeo(blocks), dyn = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const anim = dyn(4), look = dyn(4), tint = dyn(3);
    geo.setAttribute('iAnim', anim); geo.setAttribute('iLook', look); geo.setAttribute('iTint', tint);
    const mesh = new THREE.InstancedMesh(geo, charMat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
    let sh = null;
    if (shadow) { sh = new THREE.InstancedMesh(geo, shadowMat, cap); sh.instanceMatrix = mesh.instanceMatrix; sh.frustumCulled = false; sh.count = 0; sh.renderOrder = 1; scene.add(sh); }
    return {
      cap, n: 0,
      begin() { this.n = 0; },
      add(m, a, l, t) {
        const i = this.n; if (i >= cap) return; this.n++;
        m.toArray(mesh.instanceMatrix.array, i * 16); anim.array.set(a, i * 4); look.array.set(l, i * 4); tint.array.set(t, i * 3);
      },
      end() {
        mesh.count = this.n; if (sh) sh.count = this.n;
        for (const [at, k] of [[mesh.instanceMatrix, 16], [anim, 4], [look, 4], [tint, 3]]) { at.clearUpdateRanges(); at.addUpdateRange(0, this.n * k); at.needsUpdate = true; }
      },
    };
  }

  /* =========================== 모형 =========================== */
  const SKIN = '#c99a72', WOOD = '#6b4a2b', IRON = '#8f979a', DARK = '#33302b';
  const A_L = { part: 3, piv: [0.35, 1.38, 0] }, A_R = { part: 4, piv: [-0.35, 1.38, 0] };
  const L_L = { part: 1, piv: [0.13, 0.82, 0] }, L_R = { part: 2, piv: [-0.13, 0.82, 0] };
  function body(o) {
    const sl = o.sleeve || o.torso, t = o.tint ?? 1;
    return [
      { s: [0.2, 0.66, 0.23], p: [0.13, 0.5, 0], c: o.legs, ...L_L }, { s: [0.21, 0.2, 0.34], p: [0.13, 0.1, 0.05], c: o.boots, ...L_L },
      { s: [0.2, 0.66, 0.23], p: [-0.13, 0.5, 0], c: o.legs, ...L_R }, { s: [0.21, 0.2, 0.34], p: [-0.13, 0.1, 0.05], c: o.boots, ...L_R },
      { s: [0.6, 0.34, 0.4], p: [0, 0.76, 0], c: o.skirt || o.torso, tint: t, tp: [0.86, 0.8] },
      { s: [0.52, 0.54, 0.31], p: [0, 1.17, 0], c: o.torso, tint: t, tp: [1.08, 1] },
      { s: [0.55, 0.09, 0.35], p: [0, 0.94, 0], c: o.belt || '#4a3523' },
      { s: [0.27, 0.3, 0.27], p: [0, 1.62, 0.01], c: SKIN },
      { s: [0.17, 0.4, 0.19], p: [0.35, 1.22, 0], c: sl, tint: t, ...A_L }, { s: [0.13, 0.26, 0.14], p: [0.35, 0.91, 0], c: o.fore || SKIN, ...A_L },
      { s: [0.17, 0.4, 0.19], p: [-0.35, 1.22, 0], c: sl, tint: t, ...A_R }, { s: [0.13, 0.26, 0.14], p: [-0.35, 0.91, 0], c: o.fore || SKIN, ...A_R },
    ];
  }
  const W1 = { ...A_R, slot: 1, id: 1 }, W2 = { ...A_R, slot: 1, id: 2 }, W3 = { ...A_R, slot: 1, id: 3 }, B4 = { slot: 1, id: 4 };
  const cloth = (x, y, z, w, h, n, c, o = {}) => Array.from({ length: n }, (_, i) => ({ s: [w / n + 0.004, h, 0.03], p: [x + (i + 0.5) * w / n, y, z], c, part: 5, piv: [x, y, z], ...o }));

  const MODEL = {
    // 농민병: 쇠스랑·도끼·낫창·깃발(slot 1) × 밀짚모자·두건·맨머리(slot 2)
    peasant: [
      ...body({ legs: '#5d4c39', boots: '#3d3024', torso: '#e8dcc4' }),
      { s: [0.05, 0.05, 1.55], p: [-0.35, 0.8, 0.35], c: WOOD, ...W1 }, { s: [0.34, 0.05, 0.05], p: [-0.35, 0.8, 1.12], c: IRON, ...W1 },
      { s: [0.04, 0.04, 0.34], p: [-0.5, 0.8, 1.28], c: IRON, ...W1 }, { s: [0.04, 0.04, 0.34], p: [-0.35, 0.8, 1.28], c: IRON, ...W1 }, { s: [0.04, 0.04, 0.34], p: [-0.2, 0.8, 1.28], c: IRON, ...W1 },
      { s: [0.055, 0.055, 1.0], p: [-0.35, 0.8, 0.32], c: WOOD, ...W2 }, { s: [0.06, 0.32, 0.24], p: [-0.35, 0.68, 0.74], c: IRON, ...W2 },
      { s: [0.05, 0.05, 1.5], p: [-0.35, 0.8, 0.35], c: WOOD, ...W3 }, { s: [0.05, 0.52, 0.1], p: [-0.35, 0.6, 1.08], r: [0.35, 0, 0], c: IRON, ...W3 },
      { s: [0.06, 2.9, 0.06], p: [-0.42, 1.95, 0.12], c: WOOD, ...B4 }, ...cloth(-0.4, 2.88, 0.12, 1.15, 0.8, 4, '#f4ead2', { ...B4, tint: 1 }), ...cloth(-0.4, 2.88, 0.14, 1.15, 0.22, 4, '#8f2f24', B4),
      { s: [0.66, 0.06, 0.66], p: [0, 1.78, 0], c: '#c9a552', slot: 2, id: 1 }, { s: [0.36, 0.2, 0.36], p: [0, 1.88, 0], c: '#d6b566', slot: 2, id: 1, tp: [0.6, 0.6] },
      { s: [0.34, 0.36, 0.33], p: [0, 1.67, -0.04], c: '#cdbfa3', slot: 2, id: 2, tint: 1, tp: [0.75, 0.75] },
      { s: [0.29, 0.12, 0.29], p: [0, 1.78, -0.01], c: '#4b3222', slot: 2, id: 3 },
    ],
    // 방패병: 큰 방패와 창, 투구
    shield: [
      ...body({ legs: '#6e7478', boots: '#474d50', torso: '#a23a2c', skirt: '#a23a2c', sleeve: '#868e91', fore: '#6e7478', tint: 0.5 }),
      { s: [0.33, 0.26, 0.34], p: [0, 1.73, 0], c: '#9aa3a6', tp: [0.8, 0.8] }, { s: [0.24, 0.12, 0.24], p: [0, 1.91, 0], c: '#9aa3a6', tp: [0.25, 0.25] }, { s: [0.05, 0.2, 0.04], p: [0, 1.62, 0.17], c: '#9aa3a6' },
      { s: [0.24, 0.12, 0.3], p: [0.35, 1.44, 0], c: '#9aa3a6' }, { s: [0.24, 0.12, 0.3], p: [-0.35, 1.44, 0], c: '#9aa3a6' },
      { s: [0.88, 1.0, 0.07], p: [0.1, 1.06, 0.42], c: '#a8adab' }, { s: [0.8, 0.92, 0.05], p: [0.1, 1.06, 0.45], c: '#a23a2c', tint: 0.5 },
      { s: [0.5, 0.3, 0.07], p: [0.1, 0.42, 0.42], r: [0, 0, 0], c: '#a23a2c', tint: 0.5, tp: [1.6, 1] },
      { s: [0.14, 0.92, 0.04], p: [0.1, 1.06, 0.48], c: '#efe4cb' }, { s: [0.8, 0.14, 0.04], p: [0.1, 1.18, 0.48], c: '#efe4cb' },
      { s: [0.05, 0.05, 2.2], p: [-0.35, 0.8, 0.5], c: WOOD, ...A_R }, { s: [0.1, 0.04, 0.3], p: [-0.35, 0.8, 1.72], c: '#c3cacc', ...A_R },
    ],
    // 궁수: 두건과 활
    archer: [
      ...body({ legs: '#4d4a3a', boots: '#3a2d20', torso: '#4f6b4a', fore: '#5b4029', tint: 0.4 }),
      { s: [0.35, 0.38, 0.35], p: [0, 1.67, -0.03], c: '#3f5a3d', tint: 0.4, tp: [0.55, 0.6] }, { s: [0.62, 0.16, 0.42], p: [0, 1.42, -0.01], c: '#3f5a3d', tint: 0.4, tp: [0.6, 0.7] },
      { s: [0.16, 0.56, 0.14], p: [-0.12, 1.2, -0.24], r: [0, 0, 0.3], c: '#5b4029' }, { s: [0.12, 0.14, 0.1], p: [-0.21, 1.53, -0.24], r: [0, 0, 0.3], c: '#efe4cb' },
      { s: [0.05, 0.06, 0.5], p: [0.35, 0.76, 0], c: '#7a4d27', ...A_L }, { s: [0.05, 0.05, 0.5], p: [0.35, 0.86, 0.44], r: [-0.45, 0, 0], c: '#7a4d27', ...A_L }, { s: [0.05, 0.05, 0.5], p: [0.35, 0.86, -0.44], r: [0.45, 0, 0], c: '#7a4d27', ...A_L },
      { s: [0.015, 0.015, 1.3], p: [0.35, 0.97, 0], c: '#efe4cb', ...A_L },
    ],
    // 기병: 말 + 기수 + 긴 창
    cavalry: (() => {
      const H = '#5a3d28', leg = (x, z, part) => [{ s: [0.17, 0.62, 0.21], p: [x, 0.78, z], c: H, tint: 0.35, part, piv: [x, 1.1, z] }, { s: [0.13, 0.42, 0.14], p: [x, 0.3, z], c: '#3a281a', part, piv: [x, 1.1, z] }, { s: [0.17, 0.12, 0.2], p: [x, 0.06, z + 0.02], c: '#1f1814', part, piv: [x, 1.1, z] }];
      const lance = { part: 4, piv: [-0.42, 1.95, 0.05] };
      return [
        ...leg(0.2, 0.62, 6), ...leg(-0.2, 0.62, 7), ...leg(0.2, -0.66, 8), ...leg(-0.2, -0.66, 9),
        { s: [0.6, 0.68, 1.75], p: [0, 1.3, 0], c: H, tint: 0.35 },
        { s: [0.34, 0.95, 0.46], p: [0, 1.82, 0.95], r: [0.55, 0, 0], c: H, tint: 0.35, tp: [0.8, 0.75] }, { s: [0.1, 0.9, 0.16], p: [0, 1.98, 0.78], r: [0.55, 0, 0], c: '#241a12' },
        { s: [0.27, 0.3, 0.62], p: [0, 2.2, 1.36], r: [0.35, 0, 0], c: H, tint: 0.35 }, { s: [0.29, 0.2, 0.3], p: [0, 2.28, 1.28], r: [0.35, 0, 0], c: '#9aa3a6' },
        { s: [0.07, 0.16, 0.07], p: [0.09, 2.42, 1.12], c: H }, { s: [0.07, 0.16, 0.07], p: [-0.09, 2.42, 1.12], c: H },
        { s: [0.12, 0.75, 0.14], p: [0, 1.15, -1.0], r: [0.25, 0, 0], c: '#241a12', part: 10, piv: [0, 1.5, -0.9] },
        { s: [0.7, 0.62, 0.72], p: [0, 1.16, 0.56], c: '#2f4d6e', tint: 0.5, tp: [0.92, 1] }, { s: [0.7, 0.62, 0.72], p: [0, 1.16, -0.56], c: '#2f4d6e', tint: 0.5, tp: [0.92, 1] },
        { s: [0.72, 0.1, 0.74], p: [0, 0.9, 0.56], c: '#e2b95a' }, { s: [0.72, 0.1, 0.74], p: [0, 0.9, -0.56], c: '#e2b95a' },
        { s: [0.4, 0.16, 0.5], p: [0, 1.7, -0.08], c: '#4a2f1c' },
        { s: [0.2, 0.62, 0.24], p: [0.38, 1.42, 0.04], r: [-0.3, 0, 0], c: '#6e7478' }, { s: [0.2, 0.62, 0.24], p: [-0.38, 1.42, 0.04], r: [-0.3, 0, 0], c: '#6e7478' },
        { s: [0.5, 0.6, 0.32], p: [0, 2.05, -0.08], c: '#2f4d6e', tint: 0.5 }, { s: [0.24, 0.16, 0.32], p: [0.34, 2.28, -0.08], c: '#9aa3a6' }, { s: [0.24, 0.16, 0.32], p: [-0.34, 2.28, -0.08], c: '#9aa3a6' },
        { s: [0.32, 0.38, 0.34], p: [0, 2.54, -0.06], c: '#aab2b4', tp: [0.8, 0.8] }, { s: [0.26, 0.05, 0.04], p: [0, 2.55, 0.12], c: '#1d1f1f' }, { s: [0.07, 0.24, 0.3], p: [0, 2.8, -0.12], c: '#c23a28' },
        { s: [0.15, 0.5, 0.17], p: [0.36, 2.0, 0.1], r: [-0.7, 0, 0], c: '#868e91' }, { s: [0.15, 0.46, 0.17], p: [-0.38, 2.04, 0], r: [-0.4, 0, 0], c: '#868e91' },
        { s: [0.07, 0.07, 3.2], p: [-0.42, 1.92, 1.0], c: '#e9dcc0', ...lance }, { s: [0.09, 0.09, 0.4], p: [-0.42, 1.92, 2.72], c: '#c3cacc', ...lance }, { s: [0.2, 0.2, 0.12], p: [-0.42, 1.92, 0.42], c: '#c23a28', ...lance },
        { s: [0.03, 0.3, 0.6], p: [-0.42, 1.78, 2.2], c: '#c23a28', ...lance },
      ];
    })(),
  };
  const TINTS = {
    peasant: ['#b98d5e', '#8f7a52', '#d9c9a4', '#7c8a5a', '#a5653f', '#6f7f8c', '#c2a878', '#8a5b46'],
    shield: ['#ffffff', '#ffd0b0', '#d8b8b0'], archer: ['#ffffff', '#ffe0b0', '#c0ffd0'], cavalry: ['#ffffff', '#ffe2c0', '#c8b090', '#a09080'],
  };
  for (const k in TINTS) TINTS[k] = TINTS[k].map(h => lin(h).toArray());
  const crowds = { peasant: crowdMesh(MODEL.peasant, 480), shield: crowdMesh(MODEL.shield, 340), archer: crowdMesh(MODEL.archer, 220), cavalry: crowdMesh(MODEL.cavalry, 160) };

  /* =========================== 들판 =========================== */
  {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
      uniforms: U, side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
      fragmentShader: GLSL_COMMON + GLSL_GROUND + `varying vec3 vP;
        float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+5.)*.27+vn(p*4.3+1.)*.15+vn(p*9.)*.08; }
        void main(){ vec3 v=normalize(vP); float y=max(v.y,0.);
          vec3 c=mix(hazeCol(v),uZenith,1.-exp(-y*4.2));
          vec2 q=v.xz/(y+.16); float n=fbm(q*1.5+uTime*.006), k=smoothstep(.46,.78,n)*smoothstep(.02,.2,y);
          float lightSide=clamp((n-fbm(q*1.5+uTime*.006+normalize(uSun.xz)*.12))*4.+.6,0.,1.);
          c=mix(c,mix(vec3(.50,.56,.60),vec3(1.,.93,.80),lightSide),k*.72);
          float s=max(dot(v,uSun),0.); c+=vec3(1.,.8,.5)*(pow(s,900.)*3.+pow(s,24.)*.28);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);

    const gGeo = new THREE.PlaneGeometry(1200, 1200); gGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(gGeo, new THREE.ShaderMaterial({
      uniforms: U, vertexShader: `varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_COMMON + GLSL_GROUND + `varying vec3 vW;
        void main(){ vec3 v=vW-cameraPosition; float d=length(v); vec3 c=groundCol(vW.xz);
          float fine=vn(vW.xz*vec2(5.,2.4)); c*=mix(1.,.8+.4*fine,exp(-d*.035));
          c*=1.+.16*(vn(vW.xz*vec2(.05,.09)+vec2(-uTime*.35,uTime*.12))-.5);
          vec2 q=abs(vW.xz)-uHalf; float e=abs(max(q.x,q.y));
          c=mix(c,vec3(.78,.68,.47),(1.-smoothstep(.10,.10+.012*d,e))*.75*exp(-d*.012));
          c*=lit(vec3(0.,1.,0.),vW);
          gl_FragColor=vec4(mix(c,hazeCol(v),fogF(d)),1.);
          #include <colorspace_fragment>
        }`,
    }));
    ground.frustumCulled = false; ground.renderOrder = -1; scene.add(ground);

    // 풀
    const n = isTouchDevice ? CONFIG.fx.grassTouch : CONFIG.fx.grass, gp = [], gi = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, r = 0.05 + i * 0.035, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.26 + (i * 7 % 5) * 0.05, b = gp.length / 3;
      gp.push(x - 0.028, 0, z, x + 0.028, 0, z, x + Math.cos(a) * 0.1, h, z + Math.sin(a) * 0.1); gi.push(b, b + 1, b + 2);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setIndex(gi);
    const off = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const far = i % 3 === 0; off[i * 4] = rand(-1, 1) * (far ? 85 : 52); off[i * 4 + 1] = far ? rand(-95, 40) : rand(-34, 34); off[i * 4 + 2] = rand(TAU); off[i * 4 + 3] = rand(0.7, 1.7);
    }
    g.setAttribute('iOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = n;
    const grass = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: U, side: THREE.DoubleSide,
      vertexShader: GLSL_COMMON + GLSL_GROUND + `attribute vec4 iOff; varying vec3 vC,vW;
        void main(){ float c=cos(iOff.z),s=sin(iOff.z); vec3 p=position*iOff.w; p.xz=mat2(c,s,-s,c)*p.xz;
          float t=position.y/.4; p.x+=(sin(uTime*2.2+iOff.x*.3+iOff.y*.2)*.07+.05)*t*t*iOff.w; p.xz+=iOff.xy; vW=p;
          vC=groundCol(iOff.xy)*mix(.72,1.65,t)*lit(vec3(0.,1.,0.),p); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: GLSL_COMMON + `varying vec3 vC,vW; void main(){ vec3 v=vW-cameraPosition; gl_FragColor=vec4(mix(vC,hazeCol(v),fogF(length(v))),1.);
        #include <colorspace_fragment>
      }`,
    }));
    grass.frustumCulled = false; scene.add(grass);

    // 경계 깃발
    const spots = [], gap = CONFIG.field.flagGap, nx = Math.round(CONFIG.field.width / gap), nz = Math.round(CONFIG.field.depth / gap);
    for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) spots.push([-HALF_W + i * CONFIG.field.width / nx, s * HALF_D]);
    for (let i = 1; i < nz; i++) for (const s of [-1, 1]) spots.push([s * HALF_W, -HALF_D + i * CONFIG.field.depth / nz]);
    const flags = crowdMesh([
      { s: [0.08, 2.7, 0.08], p: [0, 1.35, 0], c: '#4a3a28' }, { s: [0.14, 0.14, 0.14], p: [0, 2.74, 0], c: '#e2b95a' },
      ...[0.62, 0.5, 0.38, 0.26, 0.14].map((h, i) => ({ s: [0.244, h, 0.03], p: [0.16 + i * 0.24, 2.3, 0], c: '#d8412a', part: 5, piv: [0.04, 2.3, 0] })),
    ], spots.length);
    flags.begin();
    for (const [x, z] of spots) flags.add(_m.makeRotationY(-0.35).setPosition(x, 0, z), [rand(TAU), 0, 0, 0], [0, 0, 0, 0], [1, 1, 1]);
    flags.end();
  }

  /* =========================== 플레이어 모형 =========================== */
  const hero = (() => {
    const root = new THREE.Group(), roll = new THREE.Group(), hips = new THREE.Group(), upper = new THREE.Group(), head = new THREE.Group(), aim = new THREE.Group(), left = new THREE.Group(), mag = new THREE.Group();
    const add = (parent, blocks) => {
      const g = buildGeo(blocks), m = new THREE.Mesh(g, charMat), s = new THREE.Mesh(g, shadowMat);
      m.frustumCulled = s.frustumCulled = false; s.renderOrder = 1; parent.add(m, s); return m;
    };
    const CL = '#39434a', CL2 = '#2b3338', VEST = '#1f2528', STRAP = '#4c5659', GUN = '#17191b', GUN2 = '#2c3033', TAN = '#8c7a57';
    scene.add(root); root.add(roll); roll.position.y = 0.9; roll.add(hips, upper); hips.position.y = 0.05; upper.position.y = 0.05;
    add(hips, [{ s: [0.42, 0.24, 0.28], p: [0, 0, 0], c: CL2 }, { s: [0.45, 0.08, 0.31], p: [0, 0.1, 0], c: '#14181a' }, { s: [0.1, 0.18, 0.16], p: [-0.25, -0.04, 0], c: STRAP }]);
    const legs = [1, -1].map(sd => {
      const th = new THREE.Group(), sh = new THREE.Group(); th.position.set(sd * 0.13, -0.06, 0); sh.position.y = -0.44; th.add(sh); hips.add(th);
      add(th, [{ s: [0.2, 0.48, 0.24], p: [0, -0.2, 0], c: CL, tp: [1.08, 1.08] }, { s: [0.06, 0.2, 0.18], p: [sd * 0.12, -0.18, 0], c: CL2 }]);
      add(sh, [{ s: [0.165, 0.36, 0.19], p: [0, -0.16, 0], c: CL }, { s: [0.18, 0.15, 0.07], p: [0, 0, 0.11], c: VEST }, { s: [0.19, 0.17, 0.33], p: [0, -0.36, 0.05], c: '#191a18' }]);
      return { th, sh };
    });
    add(upper, [
      { s: [0.46, 0.56, 0.28], p: [0, 0.34, 0], c: CL, tp: [1.1, 1] }, { s: [0.5, 0.44, 0.37], p: [0, 0.38, 0], c: VEST, tp: [0.95, 0.95] },
      { s: [0.12, 0.17, 0.07], p: [0.15, 0.24, 0.21], c: STRAP }, { s: [0.12, 0.17, 0.07], p: [0, 0.24, 0.21], c: STRAP }, { s: [0.12, 0.17, 0.07], p: [-0.15, 0.24, 0.21], c: STRAP },
      { s: [0.38, 0.46, 0.2], p: [0, 0.4, -0.27], c: '#3f4a3c' }, { s: [0.3, 0.17, 0.09], p: [0, 0.29, -0.4], c: '#4c5847' }, { s: [0.42, 0.1, 0.12], p: [0, 0.67, -0.27], c: TAN }, { s: [0.03, 0.44, 0.03], p: [0.16, 0.82, -0.3], c: '#111' },
      { s: [0.36, 0.13, 0.33], p: [0, 0.65, 0.01], c: '#d8412a', tp: [0.8, 0.8] },
      ...[0, 1, 2, 3].map(i => ({ s: [0.13 - i * 0.012, 0.03, 0.17], p: [-0.12, 0.62 - i * 0.045, -0.36 - i * 0.15], r: [-0.3, 0, 0], c: '#d8412a', part: 10, piv: [-0.12, 0.64, -0.26] })),
    ]);
    upper.add(head); head.position.set(0, 0.72, 0.01);
    add(head, [
      { s: [0.23, 0.26, 0.24], p: [0, 0.12, 0.01], c: SKIN }, { s: [0.31, 0.2, 0.35], p: [0, 0.27, -0.01], c: CL2, tp: [0.82, 0.8] }, { s: [0.3, 0.12, 0.12], p: [0, 0.14, -0.12], c: CL2 },
      { s: [0.06, 0.13, 0.13], p: [0.15, 0.13, 0.01], c: '#15181a' }, { s: [0.06, 0.13, 0.13], p: [-0.15, 0.13, 0.01], c: '#15181a' }, { s: [0.25, 0.08, 0.05], p: [0, 0.16, 0.14], c: '#d59a3c' },
      { s: [0.1, 0.06, 0.1], p: [0, 0.31, -0.18], c: STRAP },
    ]);
    upper.add(aim); aim.position.set(0, 0.5, 0);
    const X = -0.13;
    const rif = add(aim, [
      { s: [0.075, 0.13, 0.38], p: [X, 0, 0.36], c: GUN2 }, { s: [0.07, 0.09, 0.42], p: [X, 0.02, 0.74], c: TAN }, { s: [0.035, 0.035, 0.36], p: [X, 0.02, 1.1], c: GUN }, { s: [0.055, 0.055, 0.12], p: [X, 0.02, 1.3], c: GUN },
      { s: [0.055, 0.06, 0.2], p: [X, 0, 0.09], c: GUN }, { s: [0.065, 0.17, 0.12], p: [X, -0.03, -0.03], c: TAN }, { s: [0.05, 0.15, 0.07], p: [X, -0.13, 0.27], r: [0.3, 0, 0], c: GUN },
      { s: [0.03, 0.02, 0.66], p: [X, 0.08, 0.6], c: GUN }, { s: [0.06, 0.075, 0.2], p: [X, 0.135, 0.42], c: GUN }, { s: [0.07, 0.085, 0.05], p: [X, 0.135, 0.53], c: GUN2 }, { s: [0.03, 0.1, 0.03], p: [X, -0.07, 0.86], c: GUN },
      limb([-0.29, 0.02, 0.0], [-0.36, -0.24, 0.12], 0.17, 0.17, CL), limb([-0.36, -0.24, 0.12], [-0.15, -0.14, 0.29], 0.13, 0.13, CL), { s: [0.11, 0.11, 0.12], p: [-0.14, -0.13, 0.29], c: '#15181a' },
    ]);
    aim.add(left); left.position.set(0.29, 0.02, 0);
    add(left, [limb([0, 0, 0], [0.0, -0.25, 0.24], 0.17, 0.17, CL), limb([0, -0.25, 0.24], [-0.4, -0.06, 0.62], 0.13, 0.13, CL), { s: [0.12, 0.11, 0.13], p: [-0.41, -0.05, 0.66], c: '#15181a' }]);
    aim.add(mag); mag.position.set(X, -0.07, 0.44);
    add(mag, [{ s: [0.05, 0.24, 0.1], p: [0, -0.1, 0.02], r: [-0.16, 0, 0], c: '#101214' }]);
    // 총구 불빛
    const fg = new THREE.BufferGeometry(), fp = [], fc = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a), L = i % 2 ? 0.34 : 0.5; fp.push(-s * 0.07, c * 0.07, 0, s * 0.07, -c * 0.07, 0, c * L, s * L, 0.05); fc.push(1, 1, 0); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI, c = Math.cos(a), s = Math.sin(a); fp.push(-c * 0.11, -s * 0.11, 0, c * 0.11, s * 0.11, 0, 0, 0, 0.95); fc.push(1, 1, 0); }
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aH', new THREE.Float32BufferAttribute(fc, 1));
    const flash = new THREE.Mesh(fg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute float aH; varying float h; void main(){ h=aH; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying float h; void main(){ gl_FragColor=vec4(mix(vec3(1.,.38,.06),vec3(1.,.93,.7),h)*1.4,.35+h*.65);
        #include <colorspace_fragment>
      }`,
    }));
    flash.position.set(X, 0.02, 1.38); flash.visible = false; flash.frustumCulled = false; flash.renderOrder = 5; aim.add(flash);
    const muzzle = new THREE.Object3D(); muzzle.position.copy(flash.position); aim.add(muzzle);
    const port = new THREE.Object3D(); port.position.set(X - 0.06, 0.03, 0.4); aim.add(port);
    return { root, roll, hips, upper, head, aim, left, mag, legs, flash, muzzle, port, rif };
  })();

  /* =========================== 먼지 · 탄 궤적 · 파편 · 화살 =========================== */
  const dust = (() => {
    const N = 1100, P = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N), D = Array.from({ length: N }, () => ({ life: 0 }));
    const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(P, 3), aC = new THREE.BufferAttribute(C, 4), aS = new THREE.BufferAttribute(S, 1);
    for (const a of [aP, aC, aS]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', aP); g.setAttribute('aC', aC); g.setAttribute('aS', aS);
    const uScale = { value: 500 };
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uScale }, transparent: true, depthWrite: false,
      vertexShader: GLSL_COMMON + `uniform float uScale; attribute vec4 aC; attribute float aS; varying vec4 vC; varying float vR;
        void main(){ vec4 m=viewMatrix*vec4(position,1.); float d=length(m.xyz); vR=fract(position.x*7.3+aS*.01);
          vC=vec4(mix(aC.rgb,hazeCol(position-cameraPosition),fogF(d)),aC.a*smoothstep(.6,3.,d));
          gl_Position=projectionMatrix*m; gl_PointSize=min(aS*uScale/max(-m.z,.1),420.); }`,
      fragmentShader: `varying vec4 vC; varying float vR; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p), a=atan(p.y,p.x);
          float e=r+.13*sin(a*3.+vR*40.)+.08*sin(a*7.+vR*90.); float k=1.-smoothstep(.35,.95,e); if(k<.01) discard;
          gl_FragColor=vec4(vC.rgb*(1.05-.22*p.y*-1.),vC.a*k);
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    let cur = 0;
    const col = { tan: lin('#d9bf8d'), pale: lin('#efe2c4'), smoke: lin('#d8d6cf'), spark: lin('#ffd27a').multiplyScalar(2) };
    return {
      uScale, scale: 1,
      add(k, x, y, z, vx, vy, vz, life, s0, s1, a, grav = 0) {
        const d = D[cur]; cur = (cur + 1) % N; const c = col[k];
        Object.assign(d, { life, max: life, x, y, z, vx, vy, vz, s0, s1, a, grav, r: c.x, g: c.y, b: c.z });
      },
      burst(k, x, y, z, n, spd, s0, s1, life, a, dx = 0, dz = 0) {
        n = Math.ceil(n * CONFIG.fx.dust * this.scale);
        for (let i = 0; i < n; i++) { const t = rand(TAU), v = rand(0.3, 1) * spd; this.add(k, x + rand(-0.25, 0.25), y + rand(-0.2, 0.2), z + rand(-0.25, 0.25), Math.cos(t) * v + dx, rand(0.2, 1) * spd * 0.6, Math.sin(t) * v + dz, life * rand(0.7, 1.2), s0, s1 * rand(0.7, 1.2), a, 0); }
      },
      sparks(x, y, z, n) { for (let i = 0; i < n; i++) this.add('spark', x, y, z, rand(-5, 5), rand(1, 6), rand(-2, 6), rand(0.15, 0.35), 0.13, 0.04, 1, 16); },
      update(dt) {
        const dr = Math.exp(-dt * 2.2);
        for (let i = 0; i < N; i++) {
          const d = D[i]; if (d.life <= 0) { S[i] = 0; C[i * 4 + 3] = 0; P[i * 3 + 1] = -50; continue; }
          d.life -= dt; d.vx *= dr; d.vz *= dr; d.vy = d.vy * dr - d.grav * dt; d.x += d.vx * dt; d.y = Math.max(0.03, d.y + d.vy * dt); d.z += d.vz * dt;
          const t = 1 - Math.max(d.life, 0) / d.max; P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z;
          C[i * 4] = d.r; C[i * 4 + 1] = d.g; C[i * 4 + 2] = d.b; C[i * 4 + 3] = d.a * (1 - t) * Math.min(1, t * 12 + 0.3); S[i] = lerp(d.s0, d.s1, 1 - (1 - t) * (1 - t));
        }
        aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true;
      },
      clear() { for (const d of D) d.life = 0; },
    };
  })();

  const tracers = (() => {
    const N = 40, g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; m.renderOrder = 4; m.count = 0; scene.add(m);
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    const L = [], c = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1);
    return {
      add(from, to, semi) { if (L.length >= N) L.shift(); const d = to.clone().sub(from), len = d.length(); L.push({ from: from.clone(), dir: d.normalize(), len, semi, t: 0, life: semi ? 0.24 : Math.min(0.2, len / 420 + 0.045) }); },
      update(dt) {
        let n = 0;
        for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > L[i].life) L.splice(i, 1);
        for (const b of L) {
          const k = b.t / b.life; let a, e, w, br;
          if (b.semi) { a = 0; e = b.len; w = 0.045 * (1 - k); br = (1 - k) * 0.95; } else { e = Math.min(b.len, b.t * 420 + 9); a = Math.min(Math.max(0, e - 13), b.len - 0.5); w = 0.05; br = 1 - k * 0.4; }
          if (e <= a) continue;
          _v.copy(b.from).addScaledVector(b.dir, a); const cd = _v2.copy(b.from).addScaledVector(b.dir, (a + e) / 2).distanceTo(camera.position); w = Math.max(w, cd * 0.0016 * (b.semi ? 1 - k : 1));
          _m.compose(_v, _q.setFromUnitVectors(Z, b.dir), _v3.set(w, w, e - a)); m.setMatrixAt(n, _m);
          m.setColorAt(n, b.semi ? c.setRGB(br, br * 0.86, br * 0.62) : c.setRGB(br, br * 0.66, br * 0.24)); n++;
        }
        m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
      },
      clear() { L.length = 0; },
    };
  })();

  const chips = (() => {   // 탄피와 방패 조각
    const N = 90, crowd = crowdMesh([{ s: [1, 1, 1], p: [0, 0, 0], c: '#ffffff', tint: 1 }], N, false), L = [];
    const col = { brass: lin('#e0a93c').multiplyScalar(1.4).toArray(), red: lin('#a23a2c').toArray(), wood: lin('#8a6238').toArray() };
    return {
      add(kind, x, y, z, vx, vy, vz, sx, sy, sz, life = 1.4) { if (L.length >= N) L.shift(); L.push({ c: col[kind], x, y, z, vx, vy, vz, sx, sy, sz, a: rand(TAU), w: rand(-18, 18), life, t: 0 }); },
      update(dt) {
        crowd.begin();
        for (let i = L.length - 1; i >= 0; i--) {
          const b = L[i]; if ((b.t += dt) > b.life) { L.splice(i, 1); continue; }
          b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt;
          if (b.y < 0.03) { b.y = 0.03; b.vy *= -0.35; b.vx *= 0.5; b.vz *= 0.5; b.w *= 0.4; }
          _m.compose(_v.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.a, b.a * 0.7, b.a * 1.3)), _v2.set(b.sx, b.sy, b.sz).multiplyScalar(Math.min(1, (b.life - b.t) * 5)));
          crowd.add(_m, [0, 0, 0, 0], [0, 0, 0, 0], b.c);
        }
        crowd.end();
      },
      clear() { L.length = 0; },
    };
  })();

  const arrows = (() => {
    const N = 420, crowd = crowdMesh([
      { s: [0.045, 0.045, 1.0], p: [0, 0, -0.5], c: '#5a3f26' }, { s: [0.09, 0.09, 0.16], p: [0, 0, 0.02], c: '#555c5f' },
      { s: [0.16, 0.02, 0.24], p: [0, 0, -0.9], c: '#efe4cb' }, { s: [0.02, 0.16, 0.24], p: [0, 0, -0.9], c: '#efe4cb' },
    ], N), L = [], Z = new THREE.Vector3(0, 0, 1);
    return {
      list: L,
      add(sx, sy, sz, ex, ez, T, H, delay = 0) { if (L.length >= N) L.shift(); L.push({ sx, sy, sz, ex, ez, T, H, t: -delay, stay: rand(1.4, 2.6) }); },
      update(dt) {
        crowd.begin();
        for (let i = L.length - 1; i >= 0; i--) {
          const a = L[i], was = a.t; a.t += dt; if (a.t < 0) continue;
          if (a.t > a.T + a.stay) { L.splice(i, 1); continue; }
          const s = Math.min(1, a.t / a.T);
          if (was < a.T && a.t >= a.T && Math.random() < 0.6 * dust.scale) dust.add('tan', a.ex, 0.1, a.ez, rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6), 0.6, 0.2, 0.9, 0.45);
          const y = a.sy * (1 - s) + 4 * a.H * s * (1 - s), sink = Math.max(0, a.t - a.T - a.stay + 0.5);
          _v.set(a.ex - a.sx, -a.sy + 4 * a.H * (1 - 2 * s), a.ez - a.sz).normalize();
          _m.compose(_v2.set(lerp(a.sx, a.ex, s), y - sink * 1.8, lerp(a.sz, a.ez, s)), _q.setFromUnitVectors(Z, _v), _s);
          crowd.add(_m, [0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1]);
        }
        crowd.end();
      },
      clear() { L.length = 0; },
    };
  })();

  // 화살이 떨어질 곳 표시
  const marks = Array.from({ length: 8 }, () => {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const u = { uK: { value: 0 }, uA: { value: 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, ...u }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: `varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK,uA,uTime; varying vec2 q; void main(){ float r=length(q); if(r>1.) discard;
          float ring=smoothstep(.88,.91,r)*(1.-smoothstep(.97,1.,r)), fill=1.-smoothstep(uK-.03,uK,r);
          float edge=smoothstep(uK-.07,uK-.02,r)*fill; float hatch=step(.5,fract((q.x+q.y)*4.));
          float a=max(max(ring,edge*.85),.22+fill*(.24+.12*hatch)); gl_FragColor=vec4(mix(vec3(.75,.06,.02),vec3(1.,.32,.12),ring+edge),a*uA);
          #include <colorspace_fragment>
        }`,
    }));
    m.position.y = 0.04; m.renderOrder = 2; m.visible = false; m.frustumCulled = false; scene.add(m); return { m, u, on: false };
  });
  // 밀쳐내기 충격파
  const wave = (() => {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const u = { uK: { value: 1 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK; varying vec2 q; void main(){ float r=length(q), e=smoothstep(uK-.22,uK,r)*(1.-smoothstep(uK,uK+.02,r)); gl_FragColor=vec4(1.,.95,.82,e*(1.-uK)*.9); }` }));
    m.position.y = 0.06; m.renderOrder = 2; m.visible = false; scene.add(m); let t = 1;
    return { fire(x, z) { t = 0; m.position.set(x, 0.06, z); m.scale.setScalar(CONFIG.player.shoveRadius * 1.15); m.visible = true; }, update(dt) { if (t < 1) { t += dt / 0.4; u.uK.value = Math.min(1, 1 - (1 - t) ** 2); m.visible = t < 1; } } };
  })();

  /* =========================== 소리 (모두 코드로 합성) =========================== */
  const snd = (() => {
    let ac = null, out, noise, crowdG, hoofG, muted = store.get('mute', false), last = {};
    const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const nz = (t, dur, type, f, q, peak, a = 0.001, f2) => {
      const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q;
      env(g, t, a, peak, dur); s.connect(b).connect(g).connect(out); s.start(t, rand(1.5)); s.stop(t + a + dur + 0.05);
    };
    const tone = (t, dur, type, f, f2, peak, a = 0.002) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); env(g, t, a, peak, dur); o.connect(g).connect(out); o.start(t); o.stop(t + a + dur + 0.05);
    };
    const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
    const loop = (f, q, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return g; };
    const F = {
      auto(t) { nz(t, 0.09, 'lowpass', 5200, 0.6, 0.62, 0.001, 700); tone(t, 0.09, 'sine', 190, 52, 0.62); nz(t, 0.03, 'highpass', 3000, 0.5, 0.24); nz(t + 0.02, 0.3, 'lowpass', 900, 0.4, 0.12, 0.01, 240); },
      semi(t) { nz(t, 0.16, 'lowpass', 7000, 0.6, 0.95, 0.001, 420); tone(t, 0.18, 'sine', 170, 36, 0.95); nz(t, 0.04, 'highpass', 3600, 0.5, 0.36); nz(t + 0.03, 0.75, 'lowpass', 1100, 0.4, 0.25, 0.02, 180); },
      dry(t) { nz(t, 0.03, 'bandpass', 2600, 3, 0.25); },
      out(t) { nz(t, 0.05, 'bandpass', 1500, 3, 0.3); tone(t, 0.05, 'square', 300, 180, 0.05); }, in(t) { nz(t, 0.05, 'bandpass', 2100, 3, 0.4); tone(t, 0.06, 'square', 220, 140, 0.08); }, bolt(t) { nz(t, 0.05, 'bandpass', 3000, 2, 0.34); nz(t + 0.09, 0.05, 'bandpass', 2200, 2, 0.4); },
      mode(t) { nz(t, 0.025, 'bandpass', 3400, 5, 0.4); },
      thud(t) { if (gate('thud', 45)) { tone(t, 0.1, 'sine', 120, 55, 0.24); nz(t, 0.07, 'lowpass', 700, 0.5, 0.2); } },
      clang(t) { if (gate('clang', 60)) { const f = rand(900, 1300); tone(t, 0.18, 'triangle', f, f * 0.97, 0.12); tone(t, 0.12, 'triangle', f * 2.41, 0, 0.06); nz(t, 0.05, 'bandpass', 3200, 2, 0.2); } },
      hurt(t) { tone(t, 0.18, 'sine', 130, 48, 0.75); nz(t, 0.12, 'lowpass', 900, 0.6, 0.45); },
      shove(t) { nz(t, 0.35, 'lowpass', 1400, 0.7, 0.75, 0.01, 160); tone(t, 0.3, 'sine', 110, 38, 0.7); },
      dodge(t) { nz(t, 0.28, 'bandpass', 700, 0.8, 0.32, 0.06, 300); },
      volley(t) { nz(t, 1.5, 'bandpass', 1900, 2.5, 0.13, 0.35, 700); }, hits(t) { for (let i = 0; i < 6; i++) nz(t + rand(0.2), 0.05, 'lowpass', rand(700, 1600), 1, 0.2); },
      horn(t) { for (const [f, d] of [[146.8, 0], [220, 0.05], [147.6, 0]]) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t + d); o.frequency.linearRampToValueAtTime(f, t + d + 0.18); b.type = 'lowpass'; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(1100, t + 0.5); b.frequency.linearRampToValueAtTime(340, t + 2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.25); g.gain.setValueAtTime(0.1, t + 1.3); g.gain.linearRampToValueAtTime(0.0001, t + 2.1); o.connect(b).connect(g).connect(out); o.start(t); o.stop(t + 2.2); } },
      roar(t) { for (const f of [430, 720, 1150]) nz(t, 2.2, 'bandpass', f, 4, 0.2, 0.7, f * 0.8); },
      clear(t) { [293.7, 370, 440].forEach((f, i) => tone(t + i * 0.12, 0.6, 'triangle', f, 0, 0.12, 0.01)); },
      over(t) { [220, 174.6, 146.8].forEach((f, i) => tone(t + i * 0.28, 1.1, 'triangle', f, 0, 0.16, 0.02)); },
    };
    return {
      get muted() { return muted; },
      start() {
        if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        try { ac = new AC(); } catch { return; }
        out = ac.createGain(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; out.connect(comp).connect(ac.destination); out.gain.value = muted ? 0 : 0.8;
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        crowdG = loop(330, 0.7); hoofG = loop(95, 1.2); if (ac.state !== 'running') ac.resume().catch(() => {});
      },
      play(k) { if (ac && !muted && ac.state === 'running') F[k](ac.currentTime); },
      ambience(crowd, hoof, time) {
        if (!ac) return; const t = ac.currentTime;
        crowdG.gain.setTargetAtTime(crowd * 0.13 * (0.85 + 0.15 * Math.sin(time * 2.1)), t, 0.25); hoofG.gain.setTargetAtTime(hoof * 0.8 * (0.55 + 0.45 * Math.abs(Math.sin(time * 14))), t, 0.03);
      },
      toggle() { muted = !muted; store.set('mute', muted); if (ac) out.gain.setTargetAtTime(muted ? 0 : 0.8, ac.currentTime, 0.02); return muted; },
    };
  })();

  /* =========================== 게임 상태 =========================== */
  const G = { state: 'menu', paused: false, time: 0, kills: 0, best: store.get('best', 0), slow: 1, overT: 0, hitT: 0, hitKill: 0, trauma: 0, hurtT: 0, sens: store.get('sens', 1) };
  const P = {
    x: 0, z: 6, vx: 0, vz: 0, hp: 100, yaw: Math.PI, pitch: -0.12, legYaw: Math.PI, phase: 0, moving: 0, running: false,
    mode: 'auto', mags: { auto: 0, semi: 0 }, fireCd: 0, spread: 0, kick: 0, reload: 0, reloadStage: 0, sw: 0, dodge: 0, dodgeCd: 0, ddx: 0, ddz: 0, shoveCd: 0, shoveAnim: 0, outT: 0, tickT: 0, deadT: 0, kx: 0, kz: 0,
  };
  const W = { n: 0, phase: 'rest', t: 0, pool: {}, total: 0, spawned: 0, spawnT: 0, cavT: 0, side: 1, volleyT: 0 };
  const foes = [], alive = { peasant: 0, shield: 0, archer: 0, cavalry: 0, all: 0 }, volleys = [], damageMarks = [];
  const input = { keys: new Set(), dx: 0, dy: 0, fire: false, queued: 0, jx: 0, jz: 0, jrun: false };
  const fwd = a => [Math.sin(a), Math.cos(a)];

  /* ---------- 관통 규칙 ---------- */
  /** 총알 하나가 적 하나를 만났을 때. 뚫으면 소모량만큼 줄고, 모자라면 남은 관통력이 피해로 쌓인다. */
  function pierce(pen, cost, acc) {
    if (pen >= cost) return { kill: true, pen: pen - cost, acc: cost };
    acc += pen; return { kill: acc >= cost, pen: 0, acc };
  }

  /* ---------- 적 ---------- */
  function spawnFoe(type, x, z, o = {}) {
    const d = CONFIG.enemies[type], s = rand(0.94, 1.08), archerHold = rand(CONFIG.volley.holdNear, CONFIG.volley.holdFar);
    const e = {
      type, d, x, z, vx: 0, vz: 0, yaw: 0, acc: 0, alive: true, phase: rand(TAU), amp: 0, lean: 0, armR: -1.1, armL: 0, flash: 0, scale: s, speed: d.speed * rand(0.88, 1.12), t: 0, stun: 0, px: 0, pz: 0,
      atk: false, atkT: 0, struck: false, lane: x, offset: rand(0.45, 0.95), pass: type === 'peasant' && Math.random() < CONFIG.passRatio, passed: false, passDepth: rand(1.5, 8), follow: type === 'peasant' && Math.random() < 0.6,
      hold: archerHold, cool: rand(1, 4), draw: 0, holding: false, side: 1, run: 'ride', runT: 0, hitRun: false, wpx: rand(44, 56), wpz: rand(-12, 8),
      weapon: 0, hat: 0, tint: pick(TINTS[type]), fx: 0, fz: -1, spin: 0, landed: false, y: 0, ...o,
    };
    if (type === 'peasant') { e.weapon = Math.random() < 0.05 ? 4 : 1 + (Math.random() * 3 | 0); e.hat = 1 + (Math.random() * 3 | 0); if (e.weapon === 4) e.tint = pick(TINTS.peasant); }
    foes.push(e); alive[type]++; alive.all++; return e;
  }
  const poolSum = () => TYPES.reduce((s, t) => s + (W.pool[t] || 0), 0);
  const take = (t, n) => { n = Math.max(0, Math.min(n | 0, W.pool[t] || 0)); W.pool[t] -= n; W.spawned += n; return n; };
  const waveTotal = n => { const T = CONFIG.waves.totals; return n <= T.length ? T[n - 1] : Math.round(T[T.length - 1] * CONFIG.waves.growth ** (n - T.length) / 10) * 10; };

  function startWave() {
    W.n++; W.phase = 'fight'; W.total = waveTotal(W.n); W.spawned = 0; W.spawnT = 1; W.cavT = 3; W.volleyT = 2;
    const mix = CONFIG.waves.mix[Math.min(W.n, CONFIG.waves.mix.length) - 1]; let rest = W.total; W.pool = {};
    for (const t of TYPES) if (t !== 'peasant') { W.pool[t] = Math.round(W.total * (mix[t] || 0)); rest -= W.pool[t]; }
    W.pool.peasant = rest;
    formation(Math.min(CONFIG.waves.maxAlive, W.total));
    banner(`웨이브 ${W.n}`, `중세 대군 ${W.total.toLocaleString('ko-KR')}명`, 2.6); snd.play('horn'); setTimeout(() => G.state === 'play' && snd.play('roar'), 900);
  }
  /** 웨이브 첫 대열: 앞줄 방패병, 가운데 넓게 퍼진 농민병, 맨 뒤 궁수 */
  function formation(n) {
    const z0 = -CONFIG.waves.spawnDistance, w = Math.min(108, 44 + n * 0.27), depth = 12 + n * 0.13;
    const sh = take('shield', Math.min(n * 0.26, 56)), ar = take('archer', Math.min(n * 0.14, CONFIG.waves.archerMax)), pe = take('peasant', n - sh - ar);
    const perRow = Math.max(1, Math.min(28, Math.ceil(sh / 2)));
    for (let i = 0; i < sh; i++) spawnFoe('shield', ((i % perRow + 0.5) / perRow - 0.5) * w * 0.86 + rand(-0.3, 0.3), z0 + 3 - (i / perRow | 0) * 2.4);
    for (let i = 0; i < pe; i++) spawnFoe('peasant', rand(-0.5, 0.5) * w, z0 - 2 - rand(depth));
    for (let i = 0; i < ar; i++) spawnFoe('archer', ((i + 0.5) / ar - 0.5) * w * 0.8, z0 - depth - rand(3, 9));
  }
  /** 쓰러진 만큼 지평선에서 보충 */
  function refill(dt) {
    W.cavT -= dt; W.spawnT -= dt; if (W.spawnT > 0) return; W.spawnT = 0.35;
    const left = poolSum(), room = Math.min(CONFIG.waves.maxAlive - alive.all, left); if (room <= 0) return;
    const C = CONFIG.waves, z0 = -C.spawnDistance - rand(4, 14), cx = clamp(P.x * 0.5 + rand(-46, 46), -54, 54), onlyCav = !W.pool.peasant && !W.pool.shield && !W.pool.archer;
    if (W.pool.cavalry > 0 && alive.cavalry < C.cavalryMax && ((W.spawned / W.total >= C.cavalryStart && W.cavT <= 0) || (onlyCav && W.cavT <= 0))) {
      const n = take('cavalry', Math.min(8, room, C.cavalryMax - alive.cavalry)); W.side *= -1; W.cavT = C.cavalryGap;
      for (let i = 0; i < n; i++) spawnFoe('cavalry', W.side * (14 + i % 4 * 3.2), z0 - (i / 4 | 0) * 5, { side: W.side });
      return;
    }
    if (W.pool.archer > 0 && alive.archer < C.archerMax * 0.7) { const n = take('archer', Math.min(8, room, C.archerMax - alive.archer)); for (let i = 0; i < n; i++) spawnFoe('archer', cx + (i - n / 2) * 2, z0 - 6 - rand(3)); return; }
    if (!W.pool.peasant && !W.pool.shield) { if (W.pool.archer > 0) { const n = take('archer', Math.min(8, room, C.archerMax - alive.archer)); for (let i = 0; i < n; i++) spawnFoe('archer', cx + (i - n / 2) * 2, z0 - 6); } return; }
    if (room < 6 && left > room) return;
    const share = W.pool.shield / Math.max(1, W.pool.shield + W.pool.peasant), m = Math.min(16, room), sh = take('shield', Math.round(m * share)), pe = take('peasant', m - sh);
    for (let i = 0; i < sh; i++) spawnFoe('shield', cx + (i - sh / 2) * 1.8, z0 + 3);
    for (let i = 0; i < pe; i++) spawnFoe('peasant', cx + rand(-11, 11), z0 - rand(7));
  }

  function killFoe(e, dx, dz, force) {
    e.alive = false; alive[e.type]--; alive.all--; e.t = 0; e.atk = false; e.fx = dx; e.fz = dz; e.landed = false; e.spin = rand(-0.5, 0.5); e.fallMax = rand(1.42, 1.56);
    e.px = dx * force; e.pz = dz * force; e.armR = rand(-2.8, -1.6); e.armL = rand(-2.8, -1.2); e.lieT = CONFIG.corpse.lie * rand(0.8, 1.25);
    if (e.type === 'cavalry') { const [sx, sz] = fwd(e.yaw); e.roll = Math.sign(dx * sz - dz * sx) || 1; e.px = e.vx * 0.75; e.pz = e.vz * 0.75; }
    G.kills++; G.killPop = 1; snd.play('thud');
    dust.burst('tan', e.x, e.type === 'cavalry' ? 1.4 : 1.1, e.z, e.type === 'cavalry' ? 9 : 5, 2.2, 0.35, 1.5, 0.6, 0.62, dx * 3, dz * 3);
  }

  let shieldFront = new Float32Array(14);
  const secOf = x => clamp((x + 70) / 10 | 0, 0, 13);
  function stepFoes(dt) {
    shieldFront.fill(-1e3); let attackers = 0;
    for (const e of foes) { if (!e.alive) continue; if (e.type === 'shield') { const s = secOf(e.x); if (e.z > shieldFront[s]) shieldFront[s] = e.z; } if (e.atk) attackers++; }
    const few = poolSum() + alive.all - alive.archer < 10, playing = G.state === 'play';
    for (let i = foes.length - 1; i >= 0; i--) {
      const e = foes[i];
      if (!e.alive) {   // 넘어지고 → 누워 있다가 → 땅속으로
        const C = CONFIG.corpse; e.t += dt; const dr = Math.exp(-dt * 5); e.x += e.px * dt; e.z += e.pz * dt; e.px *= dr; e.pz *= dr; e.flash = Math.max(0, e.flash - dt * 9);
        if (!e.landed && e.t > C.fall * 0.72) { e.landed = true; dust.burst('tan', e.x + e.fx * 0.9, 0.2, e.z + e.fz * 0.9, e.type === 'cavalry' ? 12 : 5, 2.4, 0.5, 2.1, 0.9, 0.5); }
        if (e.t > C.fall + e.lieT + C.sink) { foes[i] = foes[foes.length - 1]; foes.pop(); }
        continue;
      }
      const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 0.01; e.flash = Math.max(0, e.flash - dt * 9);
      let wx = 0, wz = 0, speed = e.speed * (d > CONFIG.marchDistance && e.type !== 'cavalry' ? CONFIG.marchBoost : 1), face = null, acc = 7;
      if (!playing) speed *= 0;   // 플레이어가 쓰러진 뒤에는 멈춰 서서 환호
      if (e.stun > 0) { e.stun -= dt; e.atk = false; e.draw = 0; const dr = Math.exp(-dt * 3.4); e.x += e.px * dt; e.z += e.pz * dt; e.px *= dr; e.pz *= dr; speed = 0; e.vx = e.vz = 0; }
      else if (!playing) { face = [dx, dz]; }
      else if (e.type === 'cavalry') {
        acc = 2.6; e.runT += dt;
        if (e.run === 'ride') {          // 좌우로 크게 돌아 옆으로
          const tx = P.x * 0.4 + e.side * e.wpx, tz = P.z + e.wpz - (Math.abs(e.x - P.x) < 26 && e.z < P.z - 30 ? 40 : 0), ex = tx - e.x, ez = tz - e.z, l = Math.hypot(ex, ez) || 1;
          wx = ex / l; wz = ez / l; if (l < 9 || (Math.abs(ez) < 5 && Math.abs(dx) > 24)) { e.run = 'charge'; e.runT = 0; e.hitRun = false; }
        } else if (e.run === 'charge') { // 측면 돌진
          const ld = Math.min(0.5, d / 26), ex = dx + P.vx * ld, ez = dz + P.vz * ld, l = Math.hypot(ex, ez) || 1; wx = ex / l; wz = ez / l; speed *= 1.2; acc = 1.9;
          if (d < e.d.reach && !e.hitRun) { e.hitRun = true; if (hurt(e.d.damage, e.x, e.z)) { P.kx += e.vx * 0.7; P.kz += e.vz * 0.7; } }
          if (e.hitRun || e.runT > 7 || (d < 8 && e.vx * dx + e.vz * dz < 0)) { e.run = 'over'; e.runT = 0; const l2 = Math.hypot(e.vx, e.vz) || 1; e.ox = e.vx / l2; e.oz = e.vz / l2; }
        } else { wx = e.ox; wz = e.oz; if (e.runT > 2.1) { e.run = 'ride'; e.side = Math.sign(e.x - P.x) || 1; e.wpx = rand(30, 44); e.wpz = rand(-12, 10); } }
      } else {
        let tx = P.x, tz = P.z, stop = e.d.reach * 0.82;
        if (e.type === 'peasant') {
          if (e.pass && !e.passed) { // 옆으로 지나쳐 달린 뒤 되돌아온다
            const side = Math.sign(e.lane - P.x) || 1; tx = Math.abs(e.lane - P.x) < 6 ? P.x + side * 6 : lerp(P.x + side * 6, e.lane, 0.55); tz = P.z + e.passDepth + 4; stop = 0;
            if (dz < -e.passDepth || d < 3) e.passed = true;
          } else tx += clamp(e.lane - P.x, -40, 40) * e.offset * clamp((d - 9) / 42, 0, 1);
          if (e.follow && d > CONFIG.coverBreak) { const sz = shieldFront[secOf(e.x)]; if (sz > -900 && e.z > sz - 2.2) speed = Math.min(speed, CONFIG.enemies.shield.speed * 0.8 * (d > CONFIG.marchDistance ? CONFIG.marchBoost : 1)); }
        } else if (e.type === 'shield') tx += clamp(e.lane - P.x, -36, 36) * 0.85 * clamp((d - 10) / 26, 0, 1);
        else {                     // 궁수: 뒤에서 멈춰 활을 쏜다
          const hold = few ? 26 : e.hold; tx = clamp(e.lane, P.x - 46, P.x + 46); tz = P.z - hold; e.holding = Math.abs(dz) < hold + 3 && dz > 0; if (e.holding) { tx = e.x; tz = e.z; }
          if (d < 9) { tx = P.x; tz = P.z; e.holding = false; }
          e.cool -= dt; if (e.draw > 0) e.draw -= dt; if (e.holding) face = [dx, dz];
        }
        const ex = tx - e.x, ez = tz - e.z, l = Math.hypot(ex, ez);
        if (e.atk) {
          e.atkT += dt; speed = 0; face = [dx, dz];
          if (!e.struck && e.atkT >= e.d.windup) { e.struck = true; if (d < e.d.reach + 0.45) hurt(e.d.damage, e.x, e.z); }
          if (e.atkT > e.d.windup + e.d.recover) e.atk = false;
        } else if (d < e.d.reach) { speed = 0; face = [dx, dz]; if (attackers < CONFIG.maxAttackers) { e.atk = true; e.atkT = 0; e.struck = false; attackers++; } }
        else if (l > Math.max(stop, 0.3)) { wx = ex / l; wz = ez / l; } else speed = 0;
      }
      const k = Math.min(1, acc * dt); e.vx += (wx * speed - e.vx) * k; e.vz += (wz * speed - e.vz) * k; e.x += e.vx * dt; e.z += e.vz * dt;
      const v = Math.hypot(e.vx, e.vz), want = face ? Math.atan2(face[0], face[1]) : v > 0.4 ? Math.atan2(e.vx, e.vz) : e.yaw;
      e.yaw += angDiff(want, e.yaw) * Math.min(1, dt * 9);
      e.phase += dt * (e.type === 'cavalry' ? v * 0.95 + 0.6 : v * 2.0); e.amp += (Math.min(e.type === 'cavalry' ? 0.8 : 0.85, v * 0.17) - e.amp) * Math.min(1, dt * 8);
      e.lean += ((e.type === 'cavalry' ? Math.sin(e.phase) * 0.05 * Math.min(1, v / 5) : Math.min(0.26, v * 0.036)) - e.lean) * Math.min(1, dt * 10);
      // 팔 동작
      const sw = Math.sin(e.phase) * e.amp; let r = -1.05 + sw * 0.35, l = sw * 0.9;
      if (!playing) { r = -2.6 + Math.sin(G.time * 7 + e.lane) * 0.35; e.phase += dt * 6; }
      else if (e.type === 'shield') { r = -0.5 + sw * 0.1; l = -0.75; if (e.atk) r = e.atkT < e.d.windup ? lerp(-0.5, 0.15, e.atkT / e.d.windup) : lerp(-1.5, -0.5, clamp((e.atkT - e.d.windup) / 0.5, 0, 1)); }
      else if (e.type === 'archer') { l = e.holding ? (e.draw > 0 ? -2.15 : -1.0) : sw * 0.6 - 0.3; r = e.draw > 0 ? -1.9 : e.holding ? -0.5 : -sw; if (e.atk) r = e.atkT < e.d.windup ? -2.4 : -0.6; }
      else if (e.type === 'cavalry') r = e.run === 'charge' ? 0.05 : -1.0;
      else if (e.atk) { const a = e.atkT, w = e.d.windup; r = a < w ? lerp(-1.05, -2.85, 1 - (1 - a / w) ** 2) : a < w + 0.12 ? lerp(-2.85, -0.25, (a - w) / 0.12) : lerp(-0.25, -1.05, clamp((a - w - 0.12) / 0.5, 0, 1)); }
      const kk = Math.min(1, dt * (e.atk ? 40 : 9)); e.armR += (r - e.armR) * kk; e.armL += (l - e.armL) * kk;
      if (v > 3 && Math.random() < dt * (e.type === 'cavalry' ? 9 : 0.5) * dust.scale) dust.add('tan', e.x, 0.15, e.z, rand(-0.5, 0.5), rand(0.3, 0.9), rand(-0.5, 0.5), rand(0.9, 1.7), 0.5, e.type === 'cavalry' ? 2.6 : 2.0, 0.3);
    }
    // 서로 겹치지 않게 밀어내기
    const L = foes, n = L.length;
    for (let i = 0; i < n; i++) {
      const a = L[i]; if (!a.alive) continue; const ra = a.d.radius;
      for (let j = i + 1; j < n; j++) {
        const b = L[j]; if (!b.alive) continue; const r = ra + b.d.radius + 0.08, dx = b.x - a.x; if (dx > r || dx < -r) continue; const dz = b.z - a.z; if (dz > r || dz < -r) continue;
        const q = dx * dx + dz * dz; if (q >= r * r || q < 1e-6) continue; const d = Math.sqrt(q), o = (r - d) / d * 0.5, wa = a.type === 'cavalry' && b.type !== 'cavalry' ? 0.1 : b.type === 'cavalry' && a.type !== 'cavalry' ? 0.9 : 0.5, f = Math.min(1, dt * 14) * 2 * o;
        a.x -= dx * f * wa; a.z -= dz * f * wa; b.x += dx * f * (1 - wa); b.z += dz * f * (1 - wa);
      }
      if (G.state === 'play' && P.dodge <= 0 && a.type !== 'cavalry') { const dx = a.x - P.x, dz = a.z - P.z, r = a.d.radius + 0.5, q = dx * dx + dz * dz; if (q < r * r && q > 1e-6) { const d = Math.sqrt(q), o = (r - d) / d; a.x += dx * o * 0.7; a.z += dz * o * 0.7; P.x -= dx * o * 0.3; P.z -= dz * o * 0.3; } }
    }
  }

  /* ---------- 화살비 ---------- */
  function stepVolleys(dt) {
    const V = CONFIG.volley; W.volleyT -= dt;
    if (G.state === 'play' && W.volleyT <= 0 && alive.archer > 0) {
      const ready = foes.filter(e => e.alive && e.type === 'archer' && e.holding && e.cool <= 0 && !e.atk && e.stun <= 0).slice(0, V.maxArchers), mark = marks.find(m => !m.on);
      if (ready.length && mark) {
        const lead = rand(0, V.warn * 0.55), x = P.x + P.vx * lead + rand(-2, 2), z = P.z + P.vz * lead + rand(-1.5, 1.5);
        W.volleyT = Math.max(V.minInterval, V.interval - alive.archer * 0.07);
        mark.on = true; mark.m.visible = true; mark.m.position.set(x, 0.04, z); mark.m.scale.setScalar(V.radius); volleys.push({ x, z, t: 0, mark, dmg: Math.min(V.maxDamage, V.baseDamage + ready.length * V.damagePerArcher), done: false });
        for (const e of ready) { e.cool = rand(4, 6.5); e.draw = 0.7; const dist = Math.hypot(x - e.x, z - e.z); for (let i = 0; i < 3; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * V.radius; arrows.add(e.x + rand(-0.4, 0.4), 1.7, e.z, x + Math.cos(a) * r, z + Math.sin(a) * r, V.warn - 0.35, dist * 0.26, 0.35 + rand(-0.08, 0.12)); } }
        snd.play('volley');
      } else W.volleyT = 0.4;
    }
    for (let i = volleys.length - 1; i >= 0; i--) {
      const v = volleys[i]; v.t += dt; const k = v.t / V.warn; v.mark.u.uK.value = Math.min(1, k); v.mark.u.uA.value = k < 1 ? 1 : Math.max(0, 1 - (v.t - V.warn) * 3);
      if (k >= 1 && !v.done) { v.done = true; snd.play('hits'); if (Math.hypot(P.x - v.x, P.z - v.z) < V.radius) hurt(v.dmg, v.x, v.z - 6); }
      if (v.t > V.warn + 0.35) { v.mark.on = v.mark.m.visible = false; volleys.splice(i, 1); }
    }
  }

  /* ---------- 플레이어 ---------- */
  function hurt(dmg, sx, sz, force = false) {
    if (G.state !== 'play' || (P.dodge > 0 && !force)) return false;
    P.hp = Math.max(0, P.hp - dmg); G.hurtT = 1; shake(0.22 + dmg * 0.018); snd.play('hurt'); damageMarks.push({ x: sx, z: sz, t: 0 }); if (damageMarks.length > 6) damageMarks.shift();
    dust.burst('pale', P.x, 1.1, P.z, 4, 1.8, 0.25, 0.9, 0.45, 0.6);
    if (P.hp <= 0) { G.state = 'dead'; G.overT = 0; P.deadT = 0; input.fire = false; snd.play('over'); }
    return true;
  }
  const shake = a => { G.trauma = Math.min(1, G.trauma + a * CONFIG.fx.shake * (calm ? 0.25 : 1)); };
  const canAct = () => G.state === 'play' && !G.paused;
  function doReload() { const M = CONFIG.rifle[P.mode].mag; if (!canAct() || P.reload > 0 || P.sw > 0 || P.mags[P.mode] >= M) return; P.reload = CONFIG.rifle.reloadTime; P.reloadStage = 0; snd.play('out'); }
  function doMode() { if (!canAct() || P.sw > 0) return; P.reload = 0; P.mode = P.mode === 'auto' ? 'semi' : 'auto'; P.sw = CONFIG.rifle.switchTime; P.spread = 0; input.queued = 0; snd.play('mode'); }
  function moveInput() {
    const K = input.keys; let x = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) + input.jx, z = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) + input.jz;
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const [fx, fz] = fwd(P.yaw); return [fx * z - fz * x, fz * z + fx * x, Math.min(1, l)];
  }
  function doDodge() {
    if (!canAct() || P.dodge > 0 || P.dodgeCd > 0) return; let [x, z, l] = moveInput(); if (l < 0.15) { const f = fwd(P.yaw); x = -f[0]; z = -f[1]; l = 1; } const n = Math.hypot(x, z) || 1;
    P.ddx = x / n; P.ddz = z / n; P.dodge = CONFIG.player.dodgeTime; P.dodgeCd = CONFIG.player.dodgeCooldown; snd.play('dodge'); dust.burst('tan', P.x, 0.2, P.z, 6, 1.6, 0.4, 1.5, 0.6, 0.5);
  }
  function doShove() {
    if (!canAct() || P.shoveCd > 0 || P.dodge > 0) return; const C = CONFIG.player; P.shoveCd = C.shoveCooldown; P.shoveAnim = 0.35; snd.play('shove'); shake(0.35); wave.fire(P.x, P.z);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; dust.add('tan', P.x + Math.cos(a), 0.3, P.z + Math.sin(a), Math.cos(a) * 9, rand(0.4, 1.4), Math.sin(a) * 9, 0.7, 0.5, 1.9, 0.5); }
    for (const e of foes) { if (!e.alive) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 0.1; if (d > C.shoveRadius) continue; const f = C.shovePush * (1.25 - 0.55 * d / C.shoveRadius) * (e.type === 'cavalry' ? 0.6 : 1); e.px = dx / d * f; e.pz = dz / d * f; e.stun = C.shoveStun; e.atk = false; e.flash = 0.6; if (e.type === 'cavalry') { e.run = 'over'; e.runT = 0; e.ox = dx / d; e.oz = dz / d; } }
  }

  const cam = { pos: new THREE.Vector3(), dir: new THREE.Vector3() };
  function camPose() {
    const C = CONFIG.camera, y = P.yaw, p = P.pitch, cp = Math.cos(p), port = camera.aspect < 0.9 ? 1.25 : 1;
    cam.dir.set(Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp);
    cam.pos.set(P.x - Math.cos(y) * C.shoulder / port, C.pivot + C.rise, P.z + Math.sin(y) * C.shoulder / port).addScaledVector(cam.dir, -C.distance * port); cam.pos.y = Math.max(0.6, cam.pos.y);
    return cam;
  }
  /** 직선과 적(세로 원기둥)의 만나는 거리. 없으면 -1 */
  function rayFoe(o, d, e, grow = 0) {
    const r = e.d.radius + grow, a = d.x * d.x + d.z * d.z, ox = o.x - e.x, oz = o.z - e.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, D = b * b - a * c; if (D < 0 || a < 1e-9) return -1;
    const q = Math.sqrt(D); let t = (-b - q) / a; const t1 = (-b + q) / a; if (t1 < 0) return -1; t = Math.max(t, 0); const y = o.y + d.y * t; if (y < -0.1) return -1; if (y > e.d.height) { if (d.y >= 0) return -1; const ty = (e.d.height - o.y) / d.y; if (ty > t1) return -1; t = ty; } return t;
  }
  const _aim = new THREE.Vector3();
  /** 조준점이 가리키는 곳. 총알이 무리를 가로로 훑도록 바닥을 겨눠도 가슴 높이로 맞춘다. */
  function aimPoint() {
    camPose(); const [fx, fz] = fwd(P.yaw); let best = CONFIG.rifle.range, foe = null; if (cam.dir.y < -0.001) best = Math.min(best, cam.pos.y / -cam.dir.y);
    for (const e of foes) { if (!e.alive || (e.x - P.x) * fx + (e.z - P.z) * fz < 0.4) continue; const t = rayFoe(cam.pos, cam.dir, e); if (t > 0 && t < best) { best = t; foe = e; } }
    _aim.copy(cam.pos).addScaledVector(cam.dir, best); if (_aim.y < 1.05) _aim.y = 1.05; if ((_aim.x - P.x) * fx + (_aim.z - P.z) * fz < 2.5) _aim.set(P.x + fx * 6, 1.05, P.z + fz * 6);
    return foe;
  }
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _mz = new THREE.Vector3();
  function shoot() {
    const R = CONFIG.rifle[P.mode], semi = P.mode === 'semi'; P.mags[P.mode]--; P.fireCd += 1 / R.rate; aimPoint();
    _o.set(P.x, 1.42, P.z); _d.subVectors(_aim, _o).normalize();
    const sp = P.spread * DEG * Math.sqrt(Math.random()), th = rand(TAU), yw = Math.atan2(_d.x, _d.z) + Math.cos(th) * sp, pt = Math.asin(_d.y) + Math.sin(th) * sp * 0.45; _d.set(Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt));
    let end = CONFIG.rifle.range; if (_d.y < -1e-4) end = Math.min(end, _o.y / -_d.y);
    const hits = []; for (const e of foes) if (e.alive) { const t = rayFoe(_o, _d, e, 0.04); if (t >= 0 && t < end) hits.push([t, e]); } hits.sort((a, b) => a[0] - b[0]);
    let pen = R.penetration, killed = 0, hit = 0; const hl = Math.hypot(_d.x, _d.z), hx = _d.x / hl, hz = _d.z / hl;
    for (const [t, e] of hits) {
      if (t > R.strongRange) pen = Math.min(pen, R.farPenetration); const r = pierce(pen, e.d.cost, e.acc); pen = r.pen; e.acc = r.acc; hit++; e.flash = r.kill ? 0.35 : 0.9;
      const x = _o.x + _d.x * t, y = _o.y + _d.y * t, z = _o.z + _d.z * t;
      if (e.type === 'shield') { dust.sparks(x, y, z, 6); snd.play('clang'); if (r.kill) for (let i = 0; i < 4; i++) chips.add('red', x, y, z, rand(-3, 3), rand(2, 5), rand(-3, 3), 0.2, 0.26, 0.05); }
      if (r.kill) { killFoe(e, hx, hz, rand(4.5, 7) * (semi ? 1.35 : 1)); killed++; } else { e.x += hx * 0.35; e.z += hz * 0.35; if (e.type !== 'cavalry') { e.vx *= 0.3; e.vz *= 0.3; } dust.burst('pale', x, y, z, 3, 1.6, 0.2, 0.8, 0.4, 0.6); }
      if (pen <= 0) { end = t; break; }
    }
    if (pen > 0 && _o.y + _d.y * end < 0.1 && end < 140) dust.burst('tan', _o.x + _d.x * end, 0.15, _o.z + _d.z * end, 3, 1.6, 0.3, 1.3, 0.7, 0.5);
    if (hit) { G.hitT = 1; G.hitKill = killed; }
    // 연출
    hero.aim.updateWorldMatrix(true, true); hero.muzzle.getWorldPosition(_mz); tracers.add(_mz, _v3.copy(_o).addScaledVector(_d, Math.max(end, 2)), semi);
    hero.flash.visible = true; hero.flash.rotation.z = rand(TAU); hero.flash.scale.setScalar(rand(0.8, 1.15) * (semi ? 1.5 : 1)); G.flashT = 0.045; U.uFlash.value.set(_mz.x, _mz.y, _mz.z, semi ? 1.9 : 0.95);
    if (Math.random() < 0.6) dust.add('smoke', _mz.x, _mz.y, _mz.z, hx * 2 + rand(-0.4, 0.4), 0.6, hz * 2 + rand(-0.4, 0.4), 0.5, 0.15, 0.8, 0.28);
    hero.port.getWorldPosition(_v); const f = fwd(P.yaw); chips.add('brass', _v.x, _v.y, _v.z, -f[1] * rand(2, 3.4) + P.vx, rand(2, 3.2), f[0] * rand(2, 3.4) + P.vz, 0.025, 0.025, 0.07, 0.9);
    P.kick = 1; P.pitch = clamp(P.pitch + R.recoil * DEG, CONFIG.camera.pitchMin * DEG, CONFIG.camera.pitchMax * DEG); P.recoil = (P.recoil || 0) + R.recoil * DEG; P.yaw += rand(-0.5, 0.5) * R.recoil * DEG; P.spread = Math.min(R.spreadMax, P.spread + R.spreadPerShot); shake(R.shake * (G.trauma > 0.35 ? 0.3 : 1)); snd.play(P.mode);
    if (P.mags[P.mode] <= 0) setTimeout(() => P.mags[P.mode] <= 0 && doReload(), 180);
  }

  function stepPlayer(dt) {
    const C = CONFIG.player, R = CONFIG.rifle[P.mode], touch = document.body.classList.contains('touch');
    P.dodgeCd = Math.max(0, P.dodgeCd - dt); P.shoveCd = Math.max(0, P.shoveCd - dt); P.shoveAnim = Math.max(0, P.shoveAnim - dt); P.sw = Math.max(0, P.sw - dt); P.fireCd -= dt; input.queued = Math.max(0, input.queued - dt);
    if (P.reload > 0) { P.reload -= dt; const k = 1 - P.reload / CONFIG.rifle.reloadTime; if (P.reloadStage < 1 && k > 0.62) { P.reloadStage = 1; snd.play('in'); } if (P.reloadStage < 2 && k > 0.84) { P.reloadStage = 2; snd.play('bolt'); } if (P.reload <= 0) { P.reload = 0; P.mags[P.mode] = R.mag; } }
    // 사격
    const wantFire = (input.fire && (touch ? R.holdTouch : R.holdMouse)) || input.queued > 0, busy = P.reload > 0 || P.sw > 0 || P.dodge > 0;
    if (wantFire && !busy) {
      if (P.mags[P.mode] <= 0) { input.queued = 0; doReload(); } else if (P.fireCd <= 0) { if (P.fireCd < -dt) P.fireCd = 0; input.queued = 0; shoot(); P.lastFire = 0; }
    }
    P.lastFire = (P.lastFire ?? 9) + dt; const firing = P.lastFire < 0.22;
    P.spread = Math.max(R.spreadMin * (P.moving > 0.3 ? 1.5 : 1), P.spread - (P.lastFire > 0.14 ? R.spreadRecover : R.spreadRecover * 0.12) * dt);
    if (P.recoil > 0 && P.lastFire > 0.07) { const r = Math.min(P.recoil, dt * 5 * DEG + P.recoil * dt * 7); P.recoil -= r; P.pitch -= r * 0.85; }
    // 이동
    const [mx, mz, ml] = moveInput(); P.running = ml > 0.1 && !firing && (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.jrun); const sp = (P.running ? C.run : C.walk) * 1;
    if (P.dodge > 0) { P.dodge -= dt; P.vx = P.ddx * C.dodgeSpeed; P.vz = P.ddz * C.dodgeSpeed; if (P.dodge <= 0) { P.vx *= 0.4; P.vz *= 0.4; } }
    else { const k = Math.min(1, dt * 12); P.vx += (mx * sp - P.vx) * k; P.vz += (mz * sp - P.vz) * k; }
    P.x += (P.vx + P.kx) * dt; P.z += (P.vz + P.kz) * dt; const dr = Math.exp(-dt * 6); P.kx *= dr; P.kz *= dr;
    P.moving = Math.hypot(P.vx, P.vz); P.phase += P.moving * dt * 1.55;
    if (P.running && Math.random() < dt * 9) dust.add('tan', P.x, 0.1, P.z, rand(-0.4, 0.4), 0.5, rand(-0.4, 0.4), 0.7, 0.3, 1.1, 0.32);
    // 구역 이탈: 화살이 쏟아진다 (회피로도 막을 수 없음)
    const out = Math.abs(P.x) > HALF_W || Math.abs(P.z) > HALF_D; G.outside = out;
    if (out) {
      P.outT += dt; P.rainT = (P.rainT || 0) - dt;
      if (P.rainT <= 0) { P.rainT = 0.05; for (let i = 0; i < 2; i++) { const x = P.x + P.vx * 0.4 + rand(-3, 3), z = P.z + P.vz * 0.4 + rand(-3, 3); arrows.add(x + rand(-3, 3), 26, z - 9, x, z, 0.5, 0); } if (Math.random() < 0.12) snd.play('hits'); }
      if (P.outT > CONFIG.field.outsideGrace) { P.tickT -= dt; if (P.tickT <= 0) { P.tickT = CONFIG.field.outsideTick; hurt(CONFIG.field.outsideDamage, P.x, P.z - 5, true); } }
    } else { P.outT = 0; P.tickT = 0; }
  }

  function step(dt) {
    G.time += dt;
    if (G.state === 'play') {
      stepPlayer(dt);
      if (W.phase === 'rest') { W.t -= dt; if (W.t <= 0) startWave(); }
      else { refill(dt); if (alive.all === 0 && poolSum() === 0) { W.phase = 'rest'; W.t = CONFIG.waves.rest; banner(`웨이브 ${W.n} 돌파`, '', CONFIG.waves.rest - 0.4, true); snd.play('clear'); } }
    } else if (G.state === 'dead') { G.overT += dt; P.deadT += dt; P.vx = P.vz = 0; P.moving = 0; if (P.deadT > 1.1) gameOver(); }
    if (G.state !== 'menu') { stepFoes(dt); stepVolleys(dt); }
  }

  /* =========================== 흐름 =========================== */
  function clearAll() { foes.length = 0; for (const k in alive) alive[k] = 0; for (const v of volleys) v.mark.on = v.mark.m.visible = false; volleys.length = 0; arrows.clear(); dust.clear(); tracers.clear(); chips.clear(); damageMarks.length = 0; }
  function menuArmy() { // 시작 화면: 지평선을 채운 대군
    clearAll(); const add = (t, x, z) => { const e = spawnFoe(t, x, z); e.armR = t === 'shield' ? -0.5 : t === 'cavalry' ? -1 : rand(-1.4, -0.9); e.armL = t === 'shield' ? -0.75 : 0; };
    for (let i = 0; i < 44; i++) add('shield', (i % 22 - 10.5) * 2.5 + rand(-0.2, 0.2), -24 - (i / 22 | 0) * 2.4); for (let i = 0; i < 160; i++) add('peasant', rand(-46, 46), -31 - rand(40)); for (let i = 0; i < 30; i++) add('archer', (i - 14.5) * 2.6, -76 - rand(6)); for (let i = 0; i < 14; i++) add('cavalry', (i % 2 ? 1 : -1) * (34 + (i / 2 | 0) * 2.6), -26 - rand(5));
  }
  function begin() {
    clearAll(); const M = CONFIG.rifle;
    Object.assign(P, { x: 0, z: 8, vx: 0, vz: 0, kx: 0, kz: 0, hp: CONFIG.player.hp, yaw: Math.PI, pitch: -0.1, legYaw: Math.PI, mode: 'auto', mags: { auto: M.auto.mag, semi: M.semi.mag }, fireCd: 0, spread: 0, recoil: 0, kick: 0, reload: 0, sw: 0, dodge: 0, dodgeCd: 0, shoveCd: 0, shoveAnim: 0, outT: 0, tickT: 0, deadT: 0, lastFire: 9, moving: 0, running: false });
    Object.assign(W, { n: 0, phase: 'rest', t: CONFIG.waves.firstDelay, pool: {}, total: 0, spawned: 0, side: 1 });
    Object.assign(G, { state: 'play', paused: false, kills: 0, trauma: 0, hurtT: 0, hitT: 0, outside: false, startBest: G.best }); releaseInput();
    $('menu').hidden = $('over').hidden = $('pause').hidden = true; $('hud').hidden = false; document.body.classList.add('playing'); document.activeElement?.blur?.(); snd.start(); lockMouse(); banner('적이 몰려옵니다', '정면 지평선을 주시하세요', 2);
    if (/Android/.test(navigator.userAgent)) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  }
  function gameOver() {
    G.state = 'over'; document.body.classList.remove('playing'); if (document.pointerLockElement) document.exitPointerLock(); $('hud').hidden = true; $('over').hidden = false;
    const isNew = G.kills > G.startBest; if (G.kills > G.best) G.best = G.kills; store.set('best', G.best);
    $('newBest').hidden = !isNew; $('rKill').textContent = G.kills.toLocaleString('ko-KR'); $('rBest').textContent = G.best.toLocaleString('ko-KR'); $('rWave').textContent = Math.max(1, W.n);
  }
  function pause() { if (G.state !== 'play' || G.paused) return; G.paused = true; G.pausedAt = performance.now(); releaseInput(); document.body.classList.remove('playing'); $('pause').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); snd.ambience(0, 0, 0); }
  function resume() { if (!G.paused) return; G.paused = false; $('pause').hidden = true; document.body.classList.add('playing'); document.activeElement?.blur?.(); snd.start(); lockMouse(); }
  let bannerT = 0, bannerRest = false;
  function banner(a, b, t, rest = false) { const el = $('banner'); el.children[0].textContent = a; el.children[1].textContent = b; el.children[1].hidden = !b && !rest; el.classList.add('on'); bannerT = t; bannerRest = rest; }

  /* =========================== 입력 =========================== */
  let wasLocked = false, lockT = 0;
  function lockMouse() { lockT = performance.now(); if (document.body.classList.contains('touch') || document.pointerLockElement) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* 잠금이 막힌 환경에서는 마우스 움직임만 사용 */ } }
  function releaseInput() { input.keys.clear(); input.fire = false; input.queued = 0; input.jx = input.jz = 0; input.jrun = false; input.dx = input.dy = 0; touches.clear(); joyReset(); document.querySelectorAll('.tb.down').forEach(b => b.classList.remove('down')); }
  document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (!l && wasLocked && G.state === 'play') pause(); wasLocked = l; });
  const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyB', 'KeyR', 'KeyF', 'KeyM', 'Escape']);
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat) { muteUi(snd.toggle()); return; }
    if (G.state !== 'play') return; if (e.code === 'Escape') { // 잠금 해제로 이미 멈춘 직후에 같은 Esc 입력이 또 오면 무시한다
      if (e.repeat) return; if (!G.paused) pause(); else if (performance.now() - G.pausedAt > 400) resume(); return; } if (G.paused || !GAME_KEYS.has(e.code)) return;
    e.preventDefault(); input.keys.add(e.code); if (e.repeat) return;
    if (e.code === 'Space') doDodge(); else if (e.code === 'KeyR') doReload(); else if (e.code === 'KeyB') doMode(); else if (e.code === 'KeyF') doShove();
  });
  addEventListener('keyup', e => input.keys.delete(e.code));
  addEventListener('blur', () => { releaseInput(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  const stage = $('stage');
  stage.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (canAct() && !document.body.classList.contains('touch') && performance.now() - lockT > 120) { input.dx += clamp(e.movementX || 0, -300, 300); input.dy += clamp(e.movementY || 0, -300, 300); } });
  stage.addEventListener('mousedown', e => { if (e.button !== 0 || !canAct() || document.body.classList.contains('touch')) return; e.preventDefault(); if (!document.pointerLockElement) lockMouse(); input.fire = true; input.queued = 0.22; });
  addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; });

  // 터치: 왼쪽은 이동, 오른쪽은 조준. 사격 버튼은 누른 채 끌어도 조준된다.
  const touches = new Map(), joy = $('joy'), knob = joy.firstElementChild, JR = 52;
  function joyReset() { joy.style.left = joy.style.top = ''; knob.style.transform = ''; joy.classList.remove('run'); }
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { if (document.body.classList.contains('touch')) document.body.classList.remove('touch'); return; }
    if (!document.body.classList.contains('touch')) document.body.classList.add('touch');
    if (!canAct()) return; e.preventDefault(); const b = e.target.closest('[data-b]'), act = b?.dataset.b;
    if (act) { b.classList.add('down'); if (act === 'fire') { input.fire = true; input.queued = 0.22; touches.set(e.pointerId, { role: 'aim', fire: true, x: e.clientX, y: e.clientY, b }); } else { touches.set(e.pointerId, { role: 'btn', b }); ({ reload: doReload, mode: doMode, shove: doShove, dodge: doDodge, pause })[act](); } return; }
    if (e.clientX < innerWidth * 0.45) { if ([...touches.values()].some(t => t.role === 'joy')) return; touches.set(e.pointerId, { role: 'joy', x: e.clientX, y: e.clientY }); joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; } else touches.set(e.pointerId, { role: 'aim', x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId); if (!t) return;
    if (t.role === 'aim') { input.dx += (e.clientX - t.x) * CONFIG.camera.touch / CONFIG.camera.mouse; input.dy += (e.clientY - t.y) * CONFIG.camera.touch / CONFIG.camera.mouse; t.x = e.clientX; t.y = e.clientY; }
    else if (t.role === 'joy') { let x = e.clientX - t.x, y = e.clientY - t.y; const l = Math.hypot(x, y), m = Math.min(1, l / JR); if (l > JR) { x *= JR / l; y *= JR / l; } knob.style.transform = `translate(${x}px,${y}px)`; const live = m > 0.16; input.jx = live ? x / JR : 0; input.jz = live ? -y / JR : 0; input.jrun = m > 0.93; joy.classList.toggle('run', input.jrun); }
  });
  const endTouch = e => { const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); t.b?.classList.remove('down'); if (t.fire) input.fire = false; if (t.role === 'joy') { input.jx = input.jz = 0; input.jrun = false; joyReset(); } };
  addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
  for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
  stage.addEventListener('touchmove', e => { if (canAct()) e.preventDefault(); }, { passive: false });

  const muteUi = m => { $('mute').textContent = m ? '소리 켜기' : '소리 끄기'; }; muteUi(snd.muted);
  $('start').onclick = $('again').onclick = $('again2').onclick = begin; $('resume').onclick = resume; $('mute').onclick = () => { snd.start(); muteUi(snd.toggle()); };
  $('sens').value = G.sens; $('sens').oninput = e => { G.sens = +e.target.value; store.set('sens', G.sens); };

  /* =========================== 화면 표시 =========================== */
  const cache = {}, put = (id, v, f) => { if (cache[id] === v) return; cache[id] = v; f($(id), v); }, txt = (el, v) => { el.textContent = v; }, sx = (el, v) => { el.style.transform = `scaleX(${v})`; }, sy = (el, v) => { el.style.transform = `scaleY(${v})`; };
  const q2 = v => Math.round(v * 200) / 200;
  function hud(dt) {
    const M = CONFIG.rifle, mg = M[P.mode].mag, ammo = P.mags[P.mode], left = W.phase === 'fight' ? alive.all + poolSum() : 0;
    put('vWave', Math.max(1, W.n), txt); put('vLeft', W.phase === 'fight' ? `남은 적 ${left.toLocaleString('ko-KR')}` : `${Math.max(1, Math.ceil(W.t))}초 후 시작`, txt); put('bLeft', q2(W.phase === 'fight' ? left / W.total : 0), sx);
    put('vKill', G.kills, (e, v) => txt(e, v.toLocaleString('ko-KR'))); put('vBest', `최고 ${Math.max(G.best, G.kills).toLocaleString('ko-KR')}`, txt); G.killPop = Math.max(0, (G.killPop || 0) - dt * 7); put('kp', q2(G.killPop), () => { $('vKill').style.transform = `scale(${1 + G.killPop * 0.16})`; });
    put('vHp', Math.ceil(P.hp), txt); put('bHp', q2(P.hp / CONFIG.player.hp), sx); put('hHp', P.hp <= 30, (e, v) => e.classList.toggle('low', v));
    put('vAmmo', ammo, txt); put('vMag', `/ ${mg}`, txt); put('nAuto', P.mags.auto, txt); put('nSemi', P.mags.semi, txt); put('mAuto', P.mode === 'auto', (e, v) => e.classList.toggle('on', v)); put('mSemi', P.mode === 'semi', (e, v) => e.classList.toggle('on', v));
    const rk = P.reload > 0 ? 1 - P.reload / M.reloadTime : -1; put('gunState', P.sw > 0 ? '전환 중' : rk >= 0 ? `장전 중 ${P.reload.toFixed(1)}초` : ammo <= mg * 0.2 ? '장전 필요' : '', txt); put('bGun', q2(rk >= 0 ? rk : ammo / mg), sx); put('hGun', ammo <= mg * 0.2, (e, v) => e.classList.toggle('empty', v));
    const sc = P.shoveCd / CONFIG.player.shoveCooldown, dc = P.dodgeCd / CONFIG.player.dodgeCooldown;
    if (document.body.classList.contains('touch')) { put('tShove', q2(sc), (e, v) => sy(e.children[0], v)); put('tDodge', q2(dc), (e, v) => sy(e.children[0], v)); put('tReload', q2(rk >= 0 ? 1 - rk : 0), (e, v) => sy(e.children[0], v)); put('tMode', P.mode, e => txt(e.children[1], M[P.mode].name)); }
    else { put('sShove', q2(sc), (e, v) => { sx(e.children[0], v ? 1 - v : 0); e.classList.toggle('ok', !v); }); put('sDodge', q2(dc), (e, v) => { sx(e.children[0], v ? 1 - v : 0); e.classList.toggle('ok', !v); }); }
    put('outside', !G.outside, (e, v) => { e.hidden = v; }); G.hurtT = Math.max(0, G.hurtT - dt * 1.8); put('hurt', q2(Math.max(G.hurtT * 0.75, P.hp <= 30 && G.state === 'play' ? 0.28 + 0.1 * Math.sin(G.time * 5) : 0, G.outside ? 0.35 : 0)), (e, v) => { e.style.opacity = v; });
    if (bannerT > 0) { bannerT -= dt; if (bannerRest) put('bn', Math.max(1, Math.ceil(W.t)), (_, v) => { $('banner').children[1].textContent = `다음 웨이브까지 ${v}초`; }); if (bannerT <= 0) { $('banner').classList.remove('on'); cache.bn = null; } }
    reticle(dt);
  }
  const ret = $('ret'), rc = ret.getContext('2d'), RS = 320;
  function reticle(dt) {
    const pr = Math.min(2, devicePixelRatio || 1); if (ret.width !== RS * pr) ret.width = ret.height = RS * pr; rc.setTransform(pr, 0, 0, pr, 0, 0); rc.clearRect(0, 0, RS, RS); rc.translate(RS / 2, RS / 2); rc.lineCap = 'butt';
    const px = innerHeight / 2 / Math.tan(camera.fov * DEG / 2), gap = 5 + Math.tan(P.spread * DEG) * px, on = G.aimFoe ? '#ff6a50' : '#fff7e6';
    const line = (w, c, f) => { rc.lineWidth = w; rc.strokeStyle = c; rc.beginPath(); f(); rc.stroke(); }, both = (w, c, f) => { line(w + 2.5, 'rgba(20,22,20,.6)', f); line(w, c, f); };
    if (P.mode === 'auto') both(2.5, on, () => { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { rc.moveTo(x * gap, y * gap); rc.lineTo(x * (gap + 10), y * (gap + 10)); } });
    else both(2, on, () => { rc.arc(0, 0, 13 + gap - 5, 0, TAU); for (const [x, y] of [[1, 0], [-1, 0], [0, 1]]) { rc.moveTo(x * 8, y * 8); rc.lineTo(x * 20, y * 20); } });
    rc.fillStyle = on; rc.beginPath(); rc.arc(0, 0, 1.8, 0, TAU); rc.fill();
    if (P.reload > 0 || P.sw > 0) { const k = P.reload > 0 ? 1 - P.reload / CONFIG.rifle.reloadTime : 1 - P.sw / CONFIG.rifle.switchTime; line(7, 'rgba(20,22,20,.5)', () => rc.arc(0, 0, 44, 0, TAU)); line(4, '#e2b95a', () => rc.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + TAU * k)); }
    if (G.hitT > 0) { G.hitT -= dt * 5.5; const r = 11 + (1 - G.hitT) * 6; rc.globalAlpha = clamp(G.hitT * 1.6, 0, 1); both(G.hitKill ? 3 : 2, G.hitKill ? '#ff5a3c' : '#fff', () => { for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { rc.moveTo(x * r, y * r); rc.lineTo(x * (r + 8), y * (r + 8)); } }); if (G.hitKill > 1) { rc.font = "700 20px 'Barlow Condensed',sans-serif"; rc.textAlign = 'left'; rc.lineWidth = 4; rc.strokeStyle = 'rgba(20,22,20,.7)'; rc.strokeText(`${G.hitKill}명 관통`, 32, -22); rc.fillStyle = '#fff'; rc.fillText(`${G.hitKill}명 관통`, 32, -22); } rc.globalAlpha = 1; }
    const [fx, fz] = fwd(P.yaw), rel = (x, z) => Math.atan2((x - P.x) * -fz + (z - P.z) * fx, (x - P.x) * fx + (z - P.z) * fz);
    for (let i = damageMarks.length - 1; i >= 0; i--) { const m = damageMarks[i]; if ((m.t += dt) > 1) { damageMarks.splice(i, 1); continue; } const a = rel(m.x, m.z) - Math.PI / 2; rc.globalAlpha = 1 - m.t; line(9, '#d8412a', () => rc.arc(0, 0, 112, a - 0.35, a + 0.35)); } rc.globalAlpha = 1;
    // 화면 밖에서 다가오는 적 방향
    const bins = new Uint8Array(20); for (const e of foes) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d > (e.type === 'cavalry' && e.run === 'charge' ? 34 : 11)) continue; const a = rel(e.x, e.z); if (Math.abs(a) < 0.72) continue; const b = ((a + Math.PI) / TAU * 20 | 0) % 20; bins[b] = Math.max(bins[b], e.type === 'cavalry' ? 2 : 1); }
    for (let i = 0; i < 20; i++) if (bins[i]) { const a = (i + 0.5) / 20 * TAU - Math.PI - Math.PI / 2, r = 138; rc.save(); rc.rotate(a); rc.translate(r, 0); rc.fillStyle = bins[i] > 1 ? '#ff6a50' : '#e2b95a'; rc.strokeStyle = 'rgba(20,22,20,.65)'; rc.lineWidth = 2; rc.beginPath(); rc.moveTo(12, 0); rc.lineTo(-2, 9); rc.lineTo(-2, -9); rc.closePath(); rc.stroke(); rc.fill(); rc.restore(); }
  }

  /* =========================== 그리기 =========================== */
  const _qf = new THREE.Quaternion(), _ax = new THREE.Vector3(), aA = [0, 0, 0, 0], aL = [0, 0, 0, 0];
  function drawFoes() {
    for (const t of TYPES) crowds[t].begin(); const cx = camera.position.x, cz = camera.position.z; camera.getWorldDirection(_v); const dl = Math.hypot(_v.x, _v.z) || 1, dx = _v.x / dl, dz = _v.z / dl, C = CONFIG.corpse;
    for (const e of foes) {
      if ((e.x - cx) * dx + (e.z - cz) * dz < -3) continue; let y = 0, amp = e.amp, lean = e.lean; _q.setFromAxisAngle(UP, e.yaw);
      if (!e.alive) {
        const k = clamp(e.t / C.fall, 0, 1), over = e.t > C.fall ? Math.sin(Math.min(1, (e.t - C.fall) / 0.22) * Math.PI) * 0.07 : 0, a = e.fallMax * k * k * (1.6 - 0.6 * k) - over;
        if (e.type === 'cavalry') { const f = fwd(e.yaw); _ax.set(f[0] * -e.roll, 0, f[1] * -e.roll); y = 0.3 * Math.sin(a); } else { _ax.set(e.fz, 0, -e.fx); y = Math.sin(Math.min(1, e.t / (C.fall * 0.8)) * Math.PI) * 0.3 + 0.19 * Math.sin(a); }
        _q.premultiply(_qf.setFromAxisAngle(UP, e.spin * k)).premultiply(_qf.setFromAxisAngle(_ax, a)); const s = e.t - C.fall - e.lieT; if (s > 0) { const q = s / C.sink; y -= q * q * (e.type === 'cavalry' ? 1.5 : 1.0); } amp = 0.45; lean = 0;
      }
      _m.compose(_v.set(e.x, y, e.z), _q, _v2.setScalar(e.scale)); aA[0] = e.phase; aA[1] = amp; aA[2] = e.armR; aA[3] = e.armL; aL[0] = e.weapon; aL[1] = e.hat; aL[2] = lean; aL[3] = e.flash * 0.75; crowds[e.type].add(_m, aA, aL, e.tint);
    }
    for (const t of TYPES) crowds[t].end();
  }
  function drawHero(dt) {
    const H = hero, run = P.running ? 1 : 0; H.root.position.set(P.x, 0, P.z); H.root.visible = true;
    P.runK = lerp(P.runK || 0, run, Math.min(1, dt * 10)); P.kick = Math.max(0, P.kick - dt * 11);
    let ly = P.yaw, back = 1; if (P.moving > 0.6) { ly = Math.atan2(P.vx, P.vz); if (Math.abs(angDiff(ly, P.yaw)) > 1.75) { ly += Math.PI; back = -1; } } P.legYaw += angDiff(ly, P.legYaw) * Math.min(1, dt * 12);
    H.hips.rotation.y = P.legYaw; H.upper.rotation.set(0, P.yaw, 0); H.upper.rotation.order = 'YXZ'; const am = Math.min(1, P.moving / 5) * (P.running ? 1.05 : 0.72), s = Math.sin(P.phase * 1.35) * am * back;
    H.legs.forEach((l, i) => { const v = i ? -s : s; l.th.rotation.x = -v - 0.06; l.sh.rotation.x = Math.max(0, (i ? 1 : -1) * Math.cos(P.phase * 1.35) * am * back * 0.95) + 0.08 + (v < 0 ? -v * 0.5 : 0); });
    H.roll.rotation.set(0, 0, 0); H.roll.position.y = 0.9 - Math.abs(s) * 0.05; H.upper.rotation.x = 0.05 + P.runK * 0.2;
    H.aim.rotation.set(-P.pitch * 0.9 - 0.02 + P.runK * 0.42, P.runK * 0.55, 0); H.aim.position.z = -P.kick * 0.07; H.aim.rotation.x -= P.kick * 0.045; H.head.rotation.x = -P.pitch * 0.5;
    if (P.shoveAnim > 0) { const k = Math.sin(P.shoveAnim / 0.35 * Math.PI); H.aim.position.z += k * 0.32; H.aim.rotation.y += k * 0.9; H.upper.rotation.x += k * 0.18; }
    if (P.sw > 0) { const k = Math.sin((1 - P.sw / CONFIG.rifle.switchTime) * Math.PI); H.aim.rotation.z = -k * 0.35; H.aim.rotation.x -= k * 0.12; }
    H.left.rotation.set(0, 0, 0); H.mag.visible = true; H.mag.position.set(-0.13, -0.07, 0.44);
    if (P.reload > 0) { const k = 1 - P.reload / CONFIG.rifle.reloadTime, tilt = Math.min(1, k * 7, (1 - k) * 7); H.aim.rotation.z += 0.32 * tilt; H.aim.rotation.x -= 0.1 * tilt; const m = k < 0.2 ? k / 0.2 : k < 0.4 ? 1 : k < 0.62 ? 1 - (k - 0.4) / 0.22 : 0; H.mag.position.y -= m * 0.38; H.mag.visible = !(k > 0.18 && k < 0.42); H.left.rotation.x = 0.35 + m * 0.75; H.left.rotation.y = 0.25 * tilt; }
    if (P.dodge > 0) { const k = 1 - P.dodge / CONFIG.player.dodgeTime; _ax.set(P.ddz, 0, -P.ddx); H.roll.quaternion.setFromAxisAngle(_ax, k * TAU); H.roll.position.y = 0.9 - Math.sin(k * Math.PI) * 0.38; H.legs.forEach(l => { l.th.rotation.x = -1.5 * Math.sin(k * Math.PI); l.sh.rotation.x = 1.9 * Math.sin(k * Math.PI); }); }
    if (G.state === 'dead' || G.state === 'over') { const k = clamp(P.deadT / 0.75, 0, 1), f = fwd(P.yaw); _ax.set(f[1], 0, -f[0]); H.roll.quaternion.setFromAxisAngle(_ax, -k * k * 1.5); H.roll.position.y = lerp(0.9, 0.2, k * k); }
    G.flashT = (G.flashT || 0) - dt; if (G.flashT <= 0) H.flash.visible = false; U.uFlash.value.w *= Math.exp(-dt * 26);
  }
  function drawCamera(dt) {
    const C = CONFIG.camera, port = camera.aspect < 0.9; G.trauma = Math.max(0, G.trauma - dt * 1.9);
    if (G.state === 'menu') { const t = G.time * 0.12, wide = camera.aspect > 1; camera.position.set(P.x + 1.6 + Math.sin(t) * 0.5, 2.0 + Math.sin(t * 0.7) * 0.15, P.z + 5.4); camera.lookAt(P.x + (wide ? -1.9 : 0), wide ? 1.75 : -1.5, P.z - 6); camera.fov = port ? 62 : 46; camera.updateProjectionMatrix(); return; }
    camPose(); const s = G.trauma * G.trauma, t = G.time * 38, n = k => Math.sin(t * k + k * 7) * 0.6 + Math.sin(t * k * 1.7 + 2) * 0.4; camera.position.copy(cam.pos); if (G.state !== 'play') { const k = Math.min(1, P.deadT / 1.4); camera.position.y += k * 1.6; camera.position.addScaledVector(cam.dir, -k * 1.5); }
    camera.position.x += n(1) * s * 0.16; camera.position.y += n(1.3) * s * 0.13; camera.lookAt(_v.copy(camera.position).add(cam.dir)); camera.rotateZ(n(0.8) * s * 0.035); camera.rotateX(n(1.1) * s * 0.014);
    G.fov = lerp(G.fov || C.fov, (port ? C.fovPortrait : C.fov) + (P.running ? C.fovRun : 0), Math.min(1, dt * 7)); if (Math.abs(camera.fov - G.fov) > 0.01) { camera.fov = G.fov; camera.updateProjectionMatrix(); }
  }

  let basePR = 1, prK = 1;
  function resize() {
    const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; basePR = Math.min(devicePixelRatio || 1, isTouchDevice ? CONFIG.fx.maxPixelRatioTouch : CONFIG.fx.maxPixelRatio);
    renderer.setPixelRatio(basePR * prK); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

  const debug = new URLSearchParams(location.search).has('debug'); let last = performance.now(), slowT = 0, avg = 16, manual = false;
  function render(dt) {
    U.uTime.value = G.time; drawHero(dt); dust.uScale.value = renderer.domElement.height / 2 / Math.tan(camera.fov * DEG / 2); drawCamera(dt);
    drawFoes(); dust.update(dt); chips.update(dt); arrows.update(dt); tracers.update(dt); wave.update(dt);
    if (G.state === 'play' || G.state === 'dead') { G.aimFoe = G.state === 'play' && aimPoint(); hud(dt); }
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (manual) return; requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000); last = now; if (G.paused) { render(0); return; }
    // 느린 기기에서는 해상도와 먼지 양을 자동으로 낮춘다
    avg += (raw * 1000 - avg) * 0.05; if (avg > 24 && G.state === 'play') { slowT += raw; if (slowT > 1.5 && prK > 0.55) { prK *= 0.85; dust.scale = Math.max(0.4, dust.scale * 0.8); slowT = 0; avg = 17; resize(); } } else slowT = 0;
    if (canAct()) { const k = CONFIG.camera.mouse * G.sens; P.yaw -= input.dx * k; P.pitch = clamp(P.pitch - input.dy * k, CONFIG.camera.pitchMin * DEG, CONFIG.camera.pitchMax * DEG); if (input.dy > 0) P.recoil = Math.max(0, (P.recoil || 0) - input.dy * k); } input.dx = input.dy = 0;
    let dt = raw * (G.state === 'dead' ? 0.4 : 1); const n = Math.min(4, Math.max(1, Math.ceil(dt / 0.034))), h = Math.min(0.034, dt / n); for (let i = 0; i < n; i++) step(h); render(Math.min(dt, 0.1));
    // 병사들의 함성과 말발굽 소리
    let near = 0, hoof = 0; for (const e of foes) if (e.alive) { const d = Math.hypot(e.x - P.x, e.z - P.z); near += clamp(1 - d / 110, 0, 1); if (e.type === 'cavalry') hoof = Math.max(hoof, clamp(1 - d / 60, 0, 1)); } snd.ambience(G.state === 'play' ? Math.min(1, near / 45) : 0, G.state === 'play' ? hoof : 0, G.time);
    if (debug) { $('dbg').hidden = false; $('dbg').textContent = `${(1000 / avg).toFixed(0)}fps  적 ${alive.all}  전체 ${foes.length}  대기 ${poolSum()}  해상도 ${(basePR * prK).toFixed(2)}  호출 ${renderer.info.render.calls}`; }
  }
  const syncBest = () => { if (G.best > 0) { $('best1').hidden = false; $('best1').lastElementChild.textContent = G.best.toLocaleString('ko-KR') + '명'; } };
  syncBest(); menuArmy(); P.z = 8; $('start').disabled = false; $('start').textContent = '시작'; requestAnimationFrame(frame);
  if (debug) window.__game = { CONFIG, G, P, W, foes, alive, input, volleys, pierce, spawnFoe, step, render, begin, shoot, doReload, doMode, doDodge, doShove, clearAll, poolSum, waveTotal, renderer, takeover() { manual = true; }, release() { manual = false; last = performance.now(); requestAnimationFrame(frame); } };
}
