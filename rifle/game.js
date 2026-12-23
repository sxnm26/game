/* =====================================================================
   한 자루 — 주요 수치 모음
   거리 = m, 시간 = 초, 속도 = m/s, 각도 = 도(°)
   여기 숫자만 바꿔도 난이도와 손맛을 조절할 수 있습니다.
   ===================================================================== */
const CONFIG = {
  // 웨이브: 인원, 부대 크기와 간격, 동시 돌격 인원
  waves: {
    totals: [100, 300, 800, 2000], add: 500,   // 5웨이브부터 직전 인원 + add
    rest: 5, firstDelay: 3,
    lateWave: 4,                               // 이 웨이브부터 '후반' 수치를 모두 적용
    squadSize: [40, 60], squadRows: 5,         // 한 부대 인원, 앞뒤 최소 줄 수
    cavalrySquad: 15,                          // 기병 부대 최대 인원
    squadGap: [6, 3],                          // 부대 간격 [초반, 후반]
    pauseEvery: 4, pause: 4,                   // 4개 부대마다 4초 쉼
    charging: [80, 250], chargingMobile: 150,  // 동시에 돌격하는 적 [초반, 후반], 모바일 최대
    lanes: [0, -52, 52],                       // 등장 방향: 중앙, 왼쪽 앞, 오른쪽 앞
    doubleFrom: 0.6,                           // 후반 정도(0~1)가 이 값을 넘으면 두 방향에서 동시에
    shieldFrom: 2, archerFrom: 3, cavalryFrom: 4,  // 병과가 처음 나오는 웨이브
    shieldShare: 0.45, shieldRows: 2,          // 방패병이 앞장선 부대의 비율과 방패 줄 수 (전체의 약 17%)
    cavalryShare: 0.12, archerShare: 0.4,      // 기병 비율, 뒷줄에 궁수가 있는 부대의 비율 (전체의 약 9%)
  },
  // 지평선에서 대기하는 대군
  reserve: { max: 300, distance: 108, colGap: 2.1, rowGap: 2.2, walk: 6 }, // distance = 구역 앞쪽 경계에서의 거리

  // 이동 구역 (보이지 않는 벽, 플레이어만 막음)
  field: { width: 150, depth: 90 },

  // 플레이어
  player: {
    hp: 100, walk: 5, run: 7,
    dodgeSpeed: 15, dodgeTime: 0.38, dodgeCooldown: 1.1, // 회피 중에는 피해를 받지 않음
    shoveRadius: 5.5, shovePush: 13, shoveStun: 1.1, shoveCooldown: 5,
  },

  // 소총 (탄약 무제한)
  rifle: {
    switchTime: 0.2, range: 240,
    auto: {
      name: '자동', rate: 15, penetration: 2, strongRange: 30, farPenetration: 1, // 30m보다 멀면 1명만 관통
      spreadMin: 0.3, spreadMax: 2.6, spreadPerShot: 0.14, spreadRest: 0.5,       // 0.5초 쉬면 탄 퍼짐이 원래대로
      hitWidth: 0.06, shieldDamage: 1, recoil: 0.13, shake: 0.1,
    },
    semi: {
      name: '반자동', rate: 5, penetration: 4, strongRange: Infinity, farPenetration: 4,
      spreadMin: 0, spreadMax: 0, spreadPerShot: 0, spreadRest: 0.5,
      hitWidth: 0.34, shieldDamage: 3, recoil: 0.55, shake: 0.24,                 // hitWidth = 총알 판정 폭
    },
  },

  // 유탄발사기
  grenade: {
    start: 3, max: 3, killsPerCharge: 30,      // 소총으로 30명마다 1발 충전
    speed: 60, gravity: 9.8, cooldown: 1,
    killRadius: 7, knockRadius: 10, bigKill: 10, scorch: 10,
  },

  // 적 (cost = 관통 소모량)
  enemies: {
    peasant: { name: '농민병', cost: 1, speed: 5.6, damage: 5, reach: 1.7, windup: 0.45, recover: 1.0, radius: 0.44, height: 1.85 },
    shield:  { name: '방패병', cost: 1, speed: 3.0, damage: 7, reach: 2.1, windup: 0.55, recover: 1.1, radius: 0.5,  height: 1.9 },
    archer:  { name: '궁수',   cost: 1, speed: 4.2, damage: 3, reach: 1.6, windup: 0.5,  recover: 1.2, radius: 0.44, height: 1.85 },
    cavalry: { name: '기병',   cost: 3, speed: 10,  damage: 16, reach: 1.9, windup: 0,   recover: 0,   radius: 0.95, height: 2.6 },
  },
  shieldHp: 6,                   // 방패 내구도 (자동 1, 반자동 3씩 감소)
  maxAttackers: 7,               // 동시에 무기를 휘두르는 근접병 수
  marchDistance: 80, marchBoost: 1.7, // 이 거리보다 멀면 빠르게 달려옴 (기병 제외)
  coverBreak: 34,                // 방패 뒤 농민병이 뛰쳐나오는 거리
  passRatio: 0.3,                // 플레이어를 지나쳐 옆·뒤로 도는 농민병 비율

  // 화살비 (적의 수와 관계없이 고정)
  volley: { warn: 2, radius: 2.5, max: 3, interval: 8, damage: 10, hold: [56, 72] },

  // 쓰러진 적
  corpse: { fall: 0.55, gone: 2, sink: 0.7, max: 100 }, // 넘어진 뒤 gone초 만에 사라짐 (마지막 sink초는 땅속으로 가라앉음)

  // 카메라와 조준
  camera: {
    distance: 6.8, pivot: 2.2, rise: 1.6, shoulder: 0.95,
    fov: 58, fovPortrait: 74, fovRun: 5, pitchMin: -50, pitchMax: 12,
    mouse: 0.0022, touch: 0.0052,
  },

  // 그래픽 설정. detail = 자세한 모형·동작을 쓰는 거리(최대 40m), shadow = 그림자 거리
  quality: {
    low:  { grass: 1500, detail: 24, shadow: 24, bloom: false, samples: 0, pixelRatio: 1.25, dust: 0.5 },
    mid:  { grass: 5000, detail: 34, shadow: 34, bloom: true,  samples: 2, pixelRatio: 1.5,  dust: 0.8 },
    high: { grass: 11000, detail: 40, shadow: 40, bloom: true, samples: 4, pixelRatio: 2,    dust: 1 },
  },
  slowFrame: { pc: 20, mobile: 36 }, // 평균 프레임 시간(ms)이 이보다 길면 자동으로 품질을 낮춤
  shake: 1,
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
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const pick = a => a[Math.random() * a.length | 0];
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const num = v => v.toLocaleString('ko-KR');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hanjaru.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('hanjaru.' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } },
  };

  const HALF_W = CONFIG.field.width / 2, HALF_D = CONFIG.field.depth / 2;
  const TYPES = Object.keys(CONFIG.enemies);
  const isMobile = (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) || /Android|iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const isTouch = () => document.body.classList.contains('touch');
  if (isMobile) document.body.classList.add('touch');

  /* 그래픽 설정: 고른 단계(Q)에 자동 절약 단계(eco)를 겹쳐 쓴다.
     느려지면 풀 → 그림자 → 블룸 → 동시 돌격 인원 → (마지막으로) 해상도 순서로 줄인다. */
  const Q = { name: store.get('quality', isMobile ? 'low' : 'high'), eco: 0 };
  if (!CONFIG.quality[Q.name]) Q.name = 'mid';
  const ECO = [{}, { grass: 0.4 }, { grass: 0.12 }, { shadow: 0 }, { bloom: false }, { charge: 0.75 }, { charge: 0.5 }, { pixel: 0.8 }, { pixel: 0.62 }];
  const gfx = {};
  function resolveGfx() {
    const base = CONFIG.quality[Q.name], e = Object.assign({ grass: 1, charge: 1, pixel: 1 }, ...ECO.slice(0, Q.eco + 1));
    Object.assign(gfx, base, { grass: Math.round(base.grass * e.grass), shadow: e.shadow === 0 ? 0 : base.shadow, bloom: e.bloom === false ? false : base.bloom, charge: e.charge, pixel: e.pixel });
  }
  resolveGfx();

  /* =========================== 렌더러와 셰이더 =========================== */
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x8d6a62);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.25, 1300);
  const lin = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

  // 코드로 만드는 노이즈 그림 한 장 (바닥, 구름, 풀이 함께 사용)
  const noiseTex = (() => {
    const N = 256, data = new Uint8Array(N * N * 4), rnd = Float32Array.from({ length: 65536 }, () => Math.random());
    const vn = (x, y, p, s) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const g = (a, b) => rnd[(((a % p + p) % p) * 197 + ((b % p + p) % p) * 7919 + s * 3571) & 65535];
      return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v;
    };
    const fbm = (x, y, p, oct, s) => { let a = 0.5, t = 0, w = 0; for (let i = 0; i < oct; i++) { t += a * vn(x * p, y * p, p, s + i); w += a; a *= 0.52; p *= 2; } return t / w; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, u = x / N, v = y / N, ch = [fbm(u, v, 4, 5, 1), fbm(u, v, 8, 4, 11), fbm(u, v, 24, 3, 21), fbm(u, v, 3, 3, 31)];
      for (let c = 0; c < 4; c++) data[i + c] = clamp((ch[c] - 0.5) * 1.7 + 0.5, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  const U = {
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(-0.66, 0.25, -0.71).normalize() },   // 왼쪽 앞의 낮은 해
    uSunCol: { value: lin('#ffb273').multiplyScalar(3.7) },
    uSkyAmb: { value: lin('#a7aac2').multiplyScalar(1.05) },
    uGndAmb: { value: lin('#94795f').multiplyScalar(0.62) },
    uHaze: { value: lin('#a28c96').multiplyScalar(0.92) },                 // 해 반대쪽 안개
    uHazeSun: { value: lin('#ffb27a').multiplyScalar(1.12) },              // 해 쪽 안개
    uZenith: { value: lin('#46628f').multiplyScalar(0.8) },
    uFogD: { value: 0.0052 },
    uFlash: { value: new THREE.Vector4(0, 0, 0, 0) },   // 총구·폭발 불빛 (xyz 위치, w 세기)
    uFlashR: { value: 0.09 },
    uPlayer: { value: new THREE.Vector3() },
    uShadowR: { value: 40 },
    uNoise: { value: noiseTex },
  };

  const GLSL_COMMON = `
    uniform float uTime, uFogD, uFlashR, uShadowR; uniform vec3 uSun, uSunCol, uSkyAmb, uGndAmb, uHaze, uHazeSun, uZenith, uPlayer; uniform vec4 uFlash; uniform sampler2D uNoise;
    float fogF(float d){ float f=d*uFogD; return 1.-exp(-f*f); }
    vec3 hazeCol(vec3 v){ vec2 h=normalize(v.xz+1e-5), s=normalize(uSun.xz); float k=dot(h,s)*.5+.5; return mix(uHaze,uHazeSun,k*k*k); }
    vec3 lit(vec3 n, vec3 w){
      vec3 l=mix(uGndAmb,uSkyAmb,n.y*.5+.5)+uSunCol*max(dot(n,uSun),0.);
      vec3 f=uFlash.xyz-w; float d=dot(f,f); l+=vec3(1.,.55,.2)*uFlash.w*max(dot(n,normalize(f))*.7+.3,0.)/(1.+d*uFlashR);
      return l; }`;
  const GLSL_OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;
  // 풀, 흙, 밟힌 길이 섞인 바닥. 구역 안팎 구분 없이 어디나 같은 규칙으로 만든다.
  const GLSL_GROUND = `
    vec4 nz(vec2 p){ return texture2D(uNoise,p); }
    vec4 groundCol(vec2 w){   // rgb 색, a 풀의 양
      vec4 a=nz(w/170.), b=nz(w/41.+.37), c=nz(w/9.7+.71);
      vec3 grassA=vec3(.118,.152,.048), grassB=vec3(.285,.255,.092), soil=vec3(.185,.125,.08), dust=vec3(.36,.275,.18);
      vec3 col=mix(grassA,grassB,smoothstep(.3,.72,a.r*.55+b.g*.45));
      float bare=smoothstep(.60,.78,b.r*.7+c.g*.3); col=mix(col,soil,bare*.85);
      float tr=abs(nz(w/310.+vec2(b.a,a.g)*.05).a-.5)+(c.r-.5)*.02, path=1.-smoothstep(.012,.034,tr);
      col=mix(col,dust,path*.8);
      return vec4(col*(.8+.4*c.b), clamp(1.-bare*.75-path*.95,0.,1.)); }`;

  /* 캐릭터 셰이더: 꼭짓점마다 부위 번호가 있고, 관절 각도만 받아 GPU에서 움직인다.
     0 몸 / 1·2 허벅지 / 3·4 정강이 / 5·6 발 / 7·8 위팔 / 9·10 아래팔(무기 포함) / 11 천 / 12 꼬리 / 13 옷자락 / 14 머리
     말: 20~23 윗다리, 24~27 아랫다리 */
  const GLSL_POSE = `
    attribute vec3 aCol, aPivot; attribute vec4 aMeta;
    #ifdef USE_INSTANCING
      attribute vec4 iLeg, iArm, iLook, iTint;
    #else
      const vec4 iLeg=vec4(0.), iArm=vec4(0.), iLook=vec4(0.), iTint=vec4(1.,1.,1.,0.);
    #endif
    vec3 rx(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
    vec3 ry(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
    #define TURN(P,A) { p=P+rx(p-P,A); n=rx(n,A); }
    bool pose(inout vec3 p, inout vec3 n){
      int k=int(aMeta.x+.5), sl=int(aMeta.y+.5); float id=aMeta.z;
      if(sl==1 && abs(iLook.x-id)>.5) return false;
      if(sl==2 && abs(iLook.y-id)>.5) return false;
      if(sl==3 && iLook.x<.5) return false;
      if(sl==4 && (iLook.x<.5 || abs(iLook.y-id)>.5)) return false;
      float q=uTime*6.+iTint.w*20.+iTint.x*30.;
      if(k>=20){
        int g=k>=24?k-24:k-20; float ph=iLeg.x+(g==0?0.:g==1?.6:g==2?3.3:3.9), am=iLeg.y;
        if(k>=24) TURN(aPivot,max(0.,-cos(ph))*1.7*am)
        TURN(vec3(aPivot.x,1.08,aPivot.z),sin(ph)*am)
      } else if(k>=1&&k<=6){
        bool L=k==1||k==3||k==5; float th=L?iLeg.x:iLeg.z, kn=L?iLeg.y:iLeg.w, x=L?.1:-.1;
        if(k>=5) TURN(vec3(x,.08,0.),-(th+kn)*.82)
        if(k>=3) TURN(vec3(x,.49,0.),kn)
        TURN(vec3(x,.90,0.),th)
      } else if(k>=7&&k<=10){
        bool L=k==7||k==9;
        if(k>=9) TURN(vec3(L?.25:-.25,1.13,0.),L?iArm.w:iArm.y)
        TURN(vec3(L?.2:-.2,1.40,0.),L?iArm.z:iArm.x)
      } else if(k==11){ float w=abs(p.x-aPivot.x); p.z+=sin(q-w*4.)*w*.2; p.y-=w*w*.05; }
      else if(k==12){ float w=length(p-aPivot); p.x+=sin(q-w*5.)*w*.2; }
      else if(k==13){ float w=clamp((.95-p.y)*3.2,0.,1.); p.z+=(p.z>0.?-min(iLeg.x,iLeg.z):-max(iLeg.x,iLeg.z))*.34*w; }
      if(k==14) TURN(vec3(0.,1.47,0.),-iLook.z*.7)
      if(k==0||(k>=7&&k<20)){ vec3 h=vec3(0.,.92,0.); if(k!=13){ p=h+ry(p-h,iTint.w); n=ry(n,iTint.w); } if(iLeg.y<50.) TURN(h,iLook.z) }
      return true;
    }`;
  const VERT_PLACE = `
        #ifdef USE_INSTANCING
          mat4 m=modelMatrix*instanceMatrix;
        #else
          mat4 m=modelMatrix;
        #endif`;
  const charMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: GLSL_COMMON + GLSL_POSE + `
      varying vec3 vC, vW;
      void main(){
        vec3 p=position, n=normal; bool on=pose(p,n);
        ${VERT_PLACE}
        vec4 w=m*vec4(p,1.); n=normalize(mat3(m)*n);
        vec3 c=aCol*mix(vec3(1.),iTint.rgb,aMeta.w);
        vec3 v=normalize(cameraPosition-w.xyz);
        c=c*(lit(n,w.xyz)+uSkyAmb*.4)*mix(.7,1.,smoothstep(0.,1.1,position.y));
        c+=uSunCol*.055*pow(1.-max(dot(n,v),0.),3.)*(.4+.6*max(dot(-v,uSun),0.));   // 역광 테두리
        vC=mix(c,vec3(2.4,1.9,1.2),iLook.w); vW=w.xyz;
        gl_Position=on?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: GLSL_COMMON + `
      varying vec3 vC, vW;
      void main(){ vec3 v=vW-cameraPosition; gl_FragColor=vec4(mix(vC,hazeCol(v),min(fogF(length(v)),.4)),1.); ${GLSL_OUT} }`,
  });
  // 평평한 들판이므로 그림자는 같은 모양을 바닥에 눌러 그린다. 스텐실로 겹침을 막고, 플레이어에서 멀어지면 사라진다.
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementStencilOp,
    vertexShader: GLSL_COMMON + GLSL_POSE + `
      varying vec3 vP;
      void main(){
        vec3 p=position, n=normal; bool on=pose(p,n);
        ${VERT_PLACE}
        vec4 w=m*vec4(p,1.); w.y=max(w.y,0.); w.xz-=uSun.xz/uSun.y*w.y; w.y=.02; vP=w.xyz;
        gl_Position=on?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: GLSL_COMMON + `varying vec3 vP; void main(){ gl_FragColor=vec4(.05,.035,.075,.52*(1.-smoothstep(uShadowR*.72,uShadowR,distance(vP,uPlayer)))); ${GLSL_OUT} }`,
  });

  /* ---------- 로우폴리 모형 도구 ----------
     box   : 상자 (tp로 윗면을 좁힐 수 있음)
     loft  : 단면을 이어 만든 몸통·팔다리. rings = [[위치, 가로 반지름, 세로 반지름, x치우침, z치우침], ...]
     plate : 윤곽선을 두께 있게 뽑은 판 (방패, 깃발 등) */
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const FACES = [[0, 1, 1], [0, 1, -1], [1, 2, 1], [1, 2, -1], [2, 0, 1], [2, 0, -1]];
  function box(s, p, c, o = {}) {
    const q = new THREE.Quaternion().setFromEuler(_e.set(...(o.r || [0, 0, 0]))), tp = o.tp || [1, 1], h = [s[0] / 2, s[1] / 2, s[2] / 2], F = [];
    for (const [u, v, sg] of FACES) {
      const w = 3 - u - v;
      F.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => { const t = [0, 0, 0]; t[u] = a * h[u] * sg; t[v] = d * h[v]; t[w] = sg * h[w]; if (t[1] > 0) { t[0] *= tp[0]; t[2] *= tp[1]; } return V3(...t).applyQuaternion(q).add(_v.set(...p)); }));
    }
    return { F, c, o };
  }
  function loft(rings, c, o = {}) {
    const n = o.n || 6, F = [], a = V3(...(o.a || [0, 0, 0])), b = V3(...(o.b || [0, 1, 0])), len = a.distanceTo(b), q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()), off = (o.turn ?? 0.5) * TAU / n;
    const R = rings.map(([t, rx, rz, ox = 0, oz = 0]) => Array.from({ length: n }, (_, i) => { const g = i / n * TAU + off; return V3(Math.cos(g) * rx + ox, t * len, Math.sin(g) * rz + oz).applyQuaternion(q).add(a); }));
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([R[r][i], R[r + 1][i], R[r + 1][j], R[r][j]]); }
    for (let i = 1; i < n - 1; i++) { F.push([R[0][0], R[0][i], R[0][i + 1]]); const T = R[R.length - 1]; F.push([T[0], T[i + 1], T[i]]); }
    return { F, c, o };
  }
  /** 두 점을 잇는 가늘어지는 막대 */
  const rod = (a, b, r1, r2, c, o = {}) => loft([[0, r1, r1 * (o.flat || 1)], [1, r2, r2 * (o.flat || 1)]], c, { n: 5, a, b, ...o });
  function plate(pts, z, d, c, o = {}) {
    const n = pts.length, at = o.at || [0, 0], bend = o.bend || 0, P = (i, k) => V3(pts[i][0] + at[0], pts[i][1] + at[1], z + k * d - pts[i][0] * pts[i][0] * bend), F = [];
    for (let i = 1; i < n - 1; i++) { F.push([P(0, 1), P(i, 1), P(i + 1, 1)]); F.push([P(0, 0), P(i + 1, 0), P(i, 0)]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([P(i, 0), P(j, 0), P(j, 1), P(i, 1)]); }
    return { F, c, o };
  }
  let jitSeed = 7; const jit = () => (jitSeed = (jitSeed * 16807) % 2147483647) / 2147483647 - 0.5;
  /** o: part 부위, piv 회전축, slot/id 변형, tint 개인색 비율, jit 면마다 밝기 차이 */
  function buildGeo(prims) {
    const pos = [], nor = [], col = [], meta = [], piv = [], idx = [];
    for (const { F, c, o } of prims) {
      const C = lin(c), Pv = o.piv || [0, 0, 0];
      for (const f of F) {
        const n = V3(0, 0, 0); for (let i = 1; i < f.length - 1; i++) n.add(V3(0, 0, 0).crossVectors(_v.subVectors(f[i], f[0]), _v2.subVectors(f[i + 1], f[0])));
        if (n.lengthSq() < 1e-14) continue; n.normalize(); const base = pos.length / 3, k = 1 + jit() * (o.jit ?? 0.09);
        for (const p of f) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(C.x * k, C.y * k, C.z * k); meta.push(o.part || 0, o.slot || 0, o.id || 0, o.tint || 0); piv.push(...Pv); }
        for (let i = 1; i < f.length - 1; i++) idx.push(base, base + i, base + i + 1);
      }
    }
    const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', A(pos, 3)); g.setAttribute('normal', A(nor, 3)); g.setAttribute('aCol', A(col, 3));
    g.setAttribute('aMeta', A(meta, 4)); g.setAttribute('aPivot', A(piv, 3)); g.setIndex(idx); return g;
  }

  /** 적 한 종류 = InstancedMesh 하나 (필요하면 같은 데이터를 쓰는 그림자 하나 더) */
  const shadowMeshes = [], ZERO4 = [0, 0, 0, 0], WHITE = [1, 1, 1, 0];
  function crowdMesh(prims, cap, shadow = false) {
    const geo = buildGeo(prims), dyn = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const leg = dyn(4), arm = dyn(4), look = dyn(4), tint = dyn(4);
    geo.setAttribute('iLeg', leg); geo.setAttribute('iArm', arm); geo.setAttribute('iLook', look); geo.setAttribute('iTint', tint);
    const mesh = new THREE.InstancedMesh(geo, charMat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
    let sh = null;
    if (shadow) { sh = new THREE.InstancedMesh(geo, shadowMat, cap); sh.instanceMatrix = mesh.instanceMatrix; sh.frustumCulled = false; sh.count = 0; sh.renderOrder = 1; scene.add(sh); shadowMeshes.push(sh); }
    return {
      mesh, cap, n: 0,
      begin() { this.n = 0; },
      add(m, l, a, k, t) {
        const i = this.n; if (i >= cap) return; this.n++;
        m.toArray(mesh.instanceMatrix.array, i * 16); leg.array.set(l, i * 4); arm.array.set(a, i * 4); look.array.set(k, i * 4); tint.array.set(t, i * 4);
      },
      end() {
        mesh.count = this.n; if (sh) sh.count = this.n; if (!this.n) return;
        for (const [at, k] of [[mesh.instanceMatrix, 16], [leg, 4], [arm, 4], [look, 4], [tint, 4]]) { at.clearUpdateRanges(); at.addUpdateRange(0, this.n * k); at.needsUpdate = true; }
      },
    };
  }

  /* =========================== 사람 모형 =========================== */
  const SKIN = '#c98f68', WOOD = '#6d4a2c', IRON = '#8d9296', STEEL = '#a9afb2', LEATHER = '#4d3424';
  /** 키 1.77m. 엉덩이 0.90, 무릎 0.49, 발목 0.08, 어깨 1.40 */
  function human(o) {
    const T = { tint: o.tint ?? 1, jit: o.jit ?? 0.09 }, leg = (s, a, b, c) => [
      loft([[0, 0.052, 0.056], [0.35, 0.062, 0.07], [1, 0.09, 0.1]], o.legs, { a: [s * 0.1, 0.47, 0], b: [s * 0.1, 0.92, 0], part: a, jit: o.jit }),
      loft([[0, 0.04, 0.046], [0.6, 0.058, 0.068, 0, -0.012], [1, 0.054, 0.06]], o.shin || o.legs, { a: [s * 0.1, 0.07, 0], b: [s * 0.1, 0.5, 0], part: b, jit: o.jit }),
      box([0.1, 0.1, 0.17], [s * 0.1, 0.055, 0], o.boots, { part: c, tp: [0.85, 0.7] }), box([0.1, 0.065, 0.13], [s * 0.1, 0.038, 0.13], o.boots, { part: c, tp: [0.8, 0.7] }),
    ], arm = (s, u, f) => [
      loft([[0, 0.043, 0.046], [0.7, 0.058, 0.062], [1, 0.05, 0.055]], o.sleeve || o.torso, { a: [s * 0.25, 1.11, 0], b: [s * 0.2, 1.42, 0], part: u, ...T }),
      loft([[0, 0.031, 0.033], [0.6, 0.043, 0.046], [1, 0.043, 0.046]], o.fore || o.sleeve || o.torso, { a: [s * 0.15, 0.885, 0], b: [s * 0.25, 1.14, 0], part: f, tint: o.fore ? 0 : T.tint, jit: T.jit }),
      box([0.075, 0.1, 0.085], [s * 0.135, 0.845, 0.01], o.hands || SKIN, { part: f, tp: [0.9, 0.9] }),
    ];
    return [
      ...leg(1, 1, 3, 5), ...leg(-1, 2, 4, 6), ...arm(1, 7, 9), ...arm(-1, 8, 10),
      loft([[0.86, 0.15, 0.115], [1.0, 0.145, 0.108], [1.1, 0.15, 0.108], [1.26, 0.188, 0.13, 0, 0.008], [1.38, 0.196, 0.118], [1.46, 0.1, 0.08], [1.5, 0.055, 0.06]], o.torso, { n: 8, ...T }),
      loft([[o.hem ?? 0.64, 0.205, 0.175], [0.82, 0.18, 0.145], [0.99, 0.158, 0.12]], o.skirt || o.torso, { n: 8, part: 13, ...T }),
      loft([[0.955, 0.163, 0.126], [1.015, 0.16, 0.123]], o.belt || LEATHER, { n: 8 }),
      loft([[1.46, 0.052, 0.055], [1.55, 0.05, 0.056], [1.565, 0.07, 0.08, 0, 0.012], [1.63, 0.083, 0.1, 0, 0.008], [1.7, 0.083, 0.1], [1.75, 0.06, 0.075], [1.775, 0.02, 0.03]], SKIN, { n: 8, part: 14 }),
      box([0.028, 0.045, 0.035], [0, 1.635, 0.108], '#b97f5b', { part: 14, tp: [0.6, 0.4] }),
      box([0.024, 0.014, 0.01], [0.034, 1.665, 0.1], '#241a18', { part: 14 }), box([0.024, 0.014, 0.01], [-0.034, 1.665, 0.1], '#241a18', { part: 14 }),
    ];
  }
  // 오른손에 쥔 무기의 점: t = 손에서 앞쪽으로의 거리 (자루가 왼손 쪽으로 살짝 비스듬함)
  const wp = (t, dx = 0, up = 0) => [-0.135 + t * 0.16 + dx, 0.845 - t * 0.91 + up * 0.41, 0.02 + t * 0.41 + up * 0.91];
  const inHand = { part: 10 };
  const spear = (len, o) => [rod(wp(-0.75), wp(len), 0.017, 0.015, WOOD, { ...inHand, ...o }), loft([[0, 0.018, 0.018], [0.3, 0.042, 0.014], [1, 0.003, 0.003]], '#c3c8ca', { n: 4, a: wp(len), b: wp(len + 0.26), ...inHand, ...o })];
  const cloth = (x, y, z, w, h, n, c, o = {}) => Array.from({ length: n }, (_, i) => box([w / n + 0.004, h, 0.02], [x + (i + 0.5) * w / n, y, z], c, { part: 11, piv: [x, y, z], ...o }));
  const SHIELD = [[-0.31, 0.42], [-0.31, 0.02], [-0.24, -0.24], [-0.12, -0.42], [0, -0.52], [0.12, -0.42], [0.24, -0.24], [0.31, 0.02], [0.31, 0.42], [0, 0.46]];
  const sc = (pts, k) => pts.map(([x, y]) => [x * k, y * k]);
  const SH = { at: [0.06, 1.06], bend: 0.5 };

  const MODEL = {
    // 농민병: 쇠스랑(1)·창(2)·깃발(3) × 두건 두 종류
    peasant: [
      ...human({ legs: '#5b4a3a', shin: '#6f5c46', boots: '#38291e', torso: '#e6d8c0' }),
      loft([[1.42, 0.12, 0.105], [1.5, 0.085, 0.09], [1.58, 0.1, 0.112, 0, -0.012], [1.68, 0.105, 0.122, 0, -0.016], [1.77, 0.08, 0.1, 0, -0.03], [1.83, 0.02, 0.03, 0, -0.07]], '#cbbba0', { n: 8, part: 14, tint: 1, slot: 2, id: 1 }),
      loft([[1.36, 0.215, 0.15], [1.44, 0.15, 0.12], [1.52, 0.085, 0.09]], '#b7a68a', { n: 8, tint: 1, slot: 2, id: 2 }),
      loft([[1.64, 0.092, 0.112, 0, -0.004], [1.73, 0.093, 0.11, 0, -0.01], [1.8, 0.04, 0.06, 0, -0.02]], '#b7a68a', { n: 8, part: 14, tint: 1, slot: 2, id: 2 }),
      box([0.17, 0.17, 0.015], [0, 1.6, 0.115], SKIN, { part: 14, slot: 2, id: 9 }),
      rod(wp(-0.6), wp(1.0), 0.018, 0.016, WOOD, { ...inHand, slot: 1, id: 1 }), rod(wp(1.0, -0.13), wp(1.0, 0.13), 0.014, 0.014, IRON, { ...inHand, slot: 1, id: 1 }),
      ...[-0.12, 0, 0.12].map(x => rod(wp(1.0, x), wp(1.32, x * 1.05), 0.012, 0.005, IRON, { ...inHand, slot: 1, id: 1 })),
      ...spear(1.35, { slot: 1, id: 2 }),
      rod([-0.2, 0.6, 0.12], [-0.2, 3.2, 0.12], 0.022, 0.018, WOOD, { slot: 1, id: 3 }), ...cloth(-0.19, 2.75, 0.12, 1.05, 0.72, 4, '#f1e4c8', { slot: 1, id: 3, tint: 1 }), ...cloth(-0.19, 2.75, 0.13, 1.05, 0.2, 4, '#9b2d22', { slot: 1, id: 3 }),
    ],
    // 방패병: 투구, 사슬 갑옷, 문양 방패 (slot 1 = 방패 상태: 0 없음, 1 온전, 2 손상)
    shield: [
      ...human({ legs: '#5d6267', shin: '#6d7276', boots: '#33302e', torso: '#7d8387', sleeve: '#7d8387', skirt: '#98352a', fore: '#6d7276', hands: '#4a3a2c', tint: 0.35, jit: 0.34, hem: 0.58 }),
      loft([[1.0, 0.158, 0.118], [1.12, 0.156, 0.118], [1.27, 0.194, 0.138, 0, 0.008], [1.37, 0.17, 0.122]], '#98352a', { n: 8, tint: 0.35 }),
      loft([[1.42, 0.13, 0.11], [1.5, 0.082, 0.088], [1.6, 0.098, 0.106, 0, -0.012], [1.7, 0.1, 0.112, 0, -0.01]], '#7d8387', { n: 8, part: 14, jit: 0.34, slot: 0 }),
      box([0.13, 0.13, 0.02], [0, 1.62, 0.1], SKIN, { part: 14 }), box([0.024, 0.014, 0.01], [0.034, 1.655, 0.113], '#241a18', { part: 14 }), box([0.024, 0.014, 0.01], [-0.034, 1.655, 0.113], '#241a18', { part: 14 }),
      loft([[1.66, 0.112, 0.128], [1.72, 0.11, 0.126], [1.8, 0.08, 0.092], [1.86, 0.02, 0.022]], STEEL, { n: 8, part: 14 }), box([0.026, 0.12, 0.02], [0, 1.64, 0.122], STEEL, { part: 14 }),
      plate(SHIELD, 0.33, 0.03, '#8b8f90', { ...SH, slot: 3 }), plate(sc(SHIELD, 0.91), 0.36, 0.008, '#98352a', { ...SH, slot: 3, tint: 0.35 }),
      ...[[1, [[-0.045, -0.4], [0.045, -0.4], [0.045, 0.38], [-0.045, 0.38]], [[-0.27, 0.06], [0.27, 0.06], [0.27, 0.16], [-0.27, 0.16]]], [2, [[0, 0.06], [0.27, -0.12], [0.27, 0.02], [0, 0.22], [-0.27, 0.02], [-0.27, -0.12]].slice(0, 4), [[0, 0.06], [0, 0.22], [-0.27, 0.02], [-0.27, -0.12]]], [3, [[-0.27, 0.36], [-0.27, 0.22], [0.2, -0.26], [0.25, -0.12]], [[0, 0], [0, 0], [0, 0], [0, 0]]]].flatMap(([id, a, b]) => [plate(a, 0.366, 0.012, '#f0e3c6', { ...SH, slot: 4, id }), plate(b, 0.366, 0.012, '#f0e3c6', { ...SH, slot: 4, id })]),
      loft([[0, 0.06, 0.06], [1, 0.025, 0.025]], STEEL, { n: 6, a: [0.06, 1.13, 0.37], b: [0.06, 1.13, 0.43], slot: 3 }),
      ...[[-0.2, 0.1, 0.5], [0.12, -0.12, -0.6], [0.06, 0.3, 0.9]].map(([x, y, r]) => box([0.022, 0.26, 0.012], [0.06 + x, 1.06 + y, 0.378 - x * x * 0.5], '#2a1712', { slot: 1, id: 2, r: [0, 0, r] })),
      ...spear(1.05, {}),
    ],
    // 궁수: 두건과 활
    archer: [
      ...human({ legs: '#4a4636', shin: '#5a4733', boots: '#33261b', torso: '#5f7350', fore: '#6a4a30', tint: 0.45 }),
      loft([[1.34, 0.222, 0.155], [1.43, 0.16, 0.13], [1.5, 0.09, 0.095], [1.58, 0.102, 0.114, 0, -0.012], [1.68, 0.107, 0.124, 0, -0.018], [1.77, 0.08, 0.1, 0, -0.035], [1.84, 0.02, 0.03, 0, -0.1]], '#465c3c', { n: 8, part: 14, tint: 0.45 }),
      box([0.13, 0.14, 0.02], [0, 1.625, 0.1], SKIN, { part: 14 }), box([0.024, 0.014, 0.01], [0.034, 1.66, 0.113], '#241a18', { part: 14 }), box([0.024, 0.014, 0.01], [-0.034, 1.66, 0.113], '#241a18', { part: 14 }),
      loft([[0, 0.045, 0.045], [1, 0.06, 0.06]], '#5a3d28', { n: 6, a: [0.1, 1.05, -0.17], b: [-0.13, 1.45, -0.19] }), loft([[0, 0.045, 0.045], [1, 0.055, 0.055]], '#efe4cb', { n: 5, a: [-0.13, 1.45, -0.19], b: [-0.18, 1.54, -0.195] }),
      rod([0.135, 0.845, -0.14], [0.135, 0.845, 0.14], 0.017, 0.017, '#7c4f2a', { part: 9 }), rod([0.135, 0.845, 0.14], [0.135, 0.9, 0.46], 0.016, 0.012, '#7c4f2a', { part: 9 }), rod([0.135, 0.9, 0.46], [0.135, 1.01, 0.68], 0.012, 0.007, '#7c4f2a', { part: 9 }),
      rod([0.135, 0.845, -0.14], [0.135, 0.9, -0.46], 0.016, 0.012, '#7c4f2a', { part: 9 }), rod([0.135, 0.9, -0.46], [0.135, 1.01, -0.68], 0.012, 0.007, '#7c4f2a', { part: 9 }), rod([0.135, 1.01, -0.68], [0.135, 1.01, 0.68], 0.004, 0.004, '#efe4cb', { part: 9, n: 3 }),
    ],
    // 기병: 말 + 갑옷 기수 + 긴 창
    cavalry: (() => {
      const H = '#5b3b27', H2 = '#33221a', lin3 = (x, z, up, lo) => [
        loft([[0, 0.055, 0.06], [0.45, 0.075, 0.09], [1, 0.12, 0.16]], H, { a: [x, 0.55, z], b: [x, 1.12, z], part: up, piv: [x, 1.08, z], tint: 0.4 }),
        loft([[0, 0.034, 0.04], [0.25, 0.045, 0.05], [0.8, 0.045, 0.05], [1, 0.06, 0.066]], H2, { a: [x, 0.09, z], b: [x, 0.57, z], part: lo, piv: [x, 0.56, z] }),
        loft([[0, 0.07, 0.08], [1, 0.048, 0.055]], '#1c1512', { a: [x, 0, z + 0.012], b: [x, 0.11, z], part: lo, piv: [x, 0.56, z] }),
      ], Z = { a: [0, 1.28, -0.95], b: [0, 1.28, 0.95], n: 8 }, body = [[0, 0.05, 0.08, 0, -0.06], [0.06, 0.19, 0.21, 0, -0.05], [0.25, 0.25, 0.27], [0.5, 0.245, 0.265, 0, 0.02], [0.75, 0.24, 0.29], [0.92, 0.2, 0.25, 0, -0.04], [1, 0.1, 0.13, 0, -0.1]];
      const lance = { part: 8, tint: 0 }, L = t => [-0.36 + t * 0.03, 1.72, 0.1 + t];
      return [
        ...lin3(0.15, 0.6, 20, 24), ...lin3(-0.15, 0.6, 21, 25), ...lin3(0.16, -0.68, 22, 26), ...lin3(-0.16, -0.68, 23, 27),
        loft(body, H, { ...Z, tint: 0.4 }),
        loft([[0, 0.14, 0.24], [0.5, 0.105, 0.17], [1, 0.08, 0.12]], H, { n: 7, a: [0, 1.36, 0.72], b: [0, 2.02, 1.2], tint: 0.4 }), box([0.045, 0.82, 0.12], [0, 1.82, 0.83], H2, { r: [0.63, 0, 0] }),
        loft([[0, 0.1, 0.12], [0.35, 0.098, 0.125], [0.75, 0.066, 0.08], [1, 0.06, 0.066]], H, { n: 7, a: [0, 2.1, 1.12], b: [0, 1.84, 1.66], tint: 0.4 }),
        loft([[0.05, 0.11, 0.13], [0.45, 0.1, 0.12], [0.72, 0.07, 0.085]], STEEL, { n: 7, a: [0, 2.125, 1.12], b: [0, 1.88, 1.66] }),
        rod([0.06, 2.14, 1.1], [0.075, 2.29, 1.07], 0.035, 0.006, H2, { n: 4 }), rod([-0.06, 2.14, 1.1], [-0.075, 2.29, 1.07], 0.035, 0.006, H2, { n: 4 }),
        loft([[0, 0.05, 0.05], [0.4, 0.075, 0.075], [1, 0.02, 0.02]], H2, { n: 5, a: [0, 1.42, -0.92], b: [0, 0.72, -1.14], part: 12, piv: [0, 1.42, -0.92] }),
        // 마갑 천
        loft([[0.03, 0.27, 0.3, 0, -0.02], [0.24, 0.29, 0.31]], '#2d4a73', { ...Z, tint: 0.35 }), loft([[0.6, 0.285, 0.31], [0.93, 0.25, 0.3, 0, -0.03]], '#2d4a73', { ...Z, tint: 0.35 }),
        ...[1, -1].flatMap(s => [plate([[-0.42, -0.36], [0.3, -0.36], [0.42, 0.18], [-0.4, 0.18]], 0, 0.02, '#2d4a73', { tint: 0.35 }), plate([[-0.42, -0.42], [0.3, -0.42], [0.3, -0.34], [-0.42, -0.34]], 0.004, 0.022, '#e2b95a')].flatMap(p => [[-0.62, 1.16], [0.52, 1.16]].map(([z, y]) => ({ c: p.c, o: { ...p.o, tint: p.o.tint || 0 }, F: p.F.map(f => { const g = f.map(v => V3(s * (0.29 + v.z), v.y + y, z + v.x * -s * -1)); return s > 0 ? g.slice().reverse() : g; }) })))),
        box([0.3, 0.1, 0.42], [0, 1.58, -0.06], '#4a2f1c', { tp: [0.8, 0.9] }), box([0.3, 0.18, 0.06], [0, 1.68, -0.28], '#4a2f1c'),
        // 기수
        ...[1, -1].flatMap(s => [loft([[0, 0.1, 0.1], [1, 0.07, 0.075]], STEEL, { a: [s * 0.13, 1.66, -0.06], b: [s * 0.3, 1.36, 0.24] }), loft([[0, 0.068, 0.072], [1, 0.05, 0.055]], STEEL, { a: [s * 0.3, 1.38, 0.24], b: [s * 0.31, 0.98, 0.12] }), box([0.09, 0.08, 0.25], [s * 0.31, 0.93, 0.18], '#7d8387')]),
        loft([[1.58, 0.17, 0.14, 0, -0.06], [1.72, 0.15, 0.12, 0, -0.06], [1.9, 0.2, 0.15, 0, -0.05], [2.04, 0.2, 0.125, 0, -0.06], [2.12, 0.08, 0.08, 0, -0.06]], STEEL, { n: 8 }),
        loft([[1.6, 0.178, 0.148, 0, -0.06], [1.72, 0.156, 0.126, 0, -0.06], [1.9, 0.206, 0.158, 0, -0.05], [1.98, 0.18, 0.142, 0, -0.055]], '#2d4a73', { n: 8, tint: 0.35 }),
        loft([[2.1, 0.09, 0.1, 0, -0.05], [2.2, 0.115, 0.13, 0, -0.045], [2.32, 0.115, 0.13, 0, -0.05], [2.41, 0.075, 0.085, 0, -0.06], [2.45, 0.02, 0.02, 0, -0.06]], '#b6bcbe', { n: 8 }), box([0.15, 0.022, 0.02], [0, 2.275, 0.078], '#17171a'),
        loft([[0, 0.02, 0.03], [0.4, 0.035, 0.09], [1, 0.015, 0.05]], '#c23a28', { n: 5, a: [0, 2.43, -0.06], b: [0, 2.62, -0.24] }),
        ...[1, -1].map(s => loft([[0, 0.06, 0.09], [0.5, 0.095, 0.11], [1, 0.05, 0.07]], STEEL, { a: [s * 0.27, 1.93, -0.06], b: [s * 0.17, 2.08, -0.06] })),
        loft([[0, 0.055, 0.055], [1, 0.045, 0.045]], '#7d8387', { a: [0.25, 1.98, -0.05], b: [0.29, 1.72, 0.04] }), loft([[0, 0.045, 0.045], [1, 0.036, 0.036]], '#7d8387', { a: [0.29, 1.72, 0.04], b: [0.1, 1.66, 0.28] }),
        loft([[0, 0.055, 0.055], [1, 0.045, 0.045]], '#7d8387', { a: [-0.25, 1.98, -0.05], b: [-0.38, 1.74, -0.1] }), loft([[0, 0.045, 0.045], [1, 0.036, 0.036]], '#7d8387', { a: [-0.38, 1.74, -0.1], b: [-0.36, 1.7, 0.14] }),
        rod(L(-0.8), L(2.7), 0.032, 0.02, '#e4d5b8', { n: 6 }), loft([[0, 0.022, 0.022], [0.25, 0.05, 0.018], [1, 0.004, 0.004]], '#c8cdd0', { n: 4, a: L(2.7), b: L(3.05) }), loft([[0, 0.03, 0.03], [1, 0.1, 0.1]], STEEL, { n: 7, a: L(0.02), b: L(0.16) }),
        ...[plate([[0, 0], [0.55, 0.13], [0.55, 0.26], [0, 0.26]], 0, 0.012, '#c23a28')].map(p => ({ ...p, F: p.F.map(f => f.map(v => V3(-0.29 + v.z, 1.46 + v.y, 2.6 - v.x)).reverse()) })), // 창 깃발
      ];
    })(),
  };
  /* 40m보다 먼 적: 같은 부위 번호를 쓰되 훨씬 단순한 모형 */
  const farMan = (o) => [
    box([0.17, 0.92, 0.18], [0.1, 0.46, 0], o.legs, { part: 1, tp: [1.1, 1.1] }), box([0.17, 0.92, 0.18], [-0.1, 0.46, 0], o.legs, { part: 2, tp: [1.1, 1.1] }),
    loft([[0.64, 0.2, 0.17], [1.02, 0.15, 0.12], [1.32, 0.23, 0.14], [1.47, 0.09, 0.08]], o.torso, { n: 5, tint: o.tint }), loft([[1.47, 0.07, 0.08], [1.64, 0.105, 0.12], [1.8, 0.04, 0.05]], o.head, { n: 5, tint: o.headTint || 0 }),
    box([0.1, 0.5, 0.12], [0.24, 1.16, 0.08], o.sleeve || o.torso, { r: [-0.5, 0, 0], tint: o.tint }), box([0.1, 0.5, 0.12], [-0.24, 1.16, 0.08], o.sleeve || o.torso, { r: [-0.5, 0, 0], tint: o.tint }),
  ];
  const FAR = {
    peasant: [...farMan({ legs: '#5b4a3a', torso: '#e6d8c0', head: '#c0ab8c', tint: 1, headTint: 1 }), rod([-0.16, 0.85, -0.5], [0, 1.5, 1.3], 0.025, 0.02, WOOD, { n: 3, slot: 1, id: 1 }), box([0.3, 0.04, 0.3], [0, 1.5, 1.3], IRON, { slot: 1, id: 1, r: [-0.35, 0, 0] }), rod([-0.16, 0.85, -0.5], [0, 1.6, 1.5], 0.025, 0.02, WOOD, { n: 3, slot: 1, id: 2 }), rod([-0.2, 0.6, 0.12], [-0.2, 3.2, 0.12], 0.03, 0.025, WOOD, { n: 3, slot: 1, id: 3 }), ...cloth(-0.19, 2.75, 0.12, 1.05, 0.72, 2, '#f1e4c8', { slot: 1, id: 3, tint: 1 })],
    shield: [...farMan({ legs: '#5d6267', torso: '#98352a', sleeve: '#7d8387', head: STEEL, tint: 0.35 }), plate([[-0.31, 0.43], [-0.31, 0], [0, -0.52], [0.31, 0], [0.31, 0.43]], 0.33, 0.04, '#98352a', { ...SH, slot: 3, tint: 0.35 }), box([0.09, 0.8, 0.02], [0.06, 1.05, 0.38], '#f0e3c6', { slot: 3 }), box([0.54, 0.1, 0.02], [0.06, 1.17, 0.365], '#f0e3c6', { slot: 3 }), rod([-0.16, 0.85, -0.5], [0, 1.6, 1.2], 0.025, 0.02, WOOD, { n: 3 })],
    archer: [...farMan({ legs: '#4a4636', torso: '#5f7350', head: '#465c3c', tint: 0.45, headTint: 0.45 }), rod([0.2, 0.55, 0.38], [0.2, 1.7, 0.42], 0.022, 0.018, '#7c4f2a', { n: 3 })],
    cavalry: [...[[0.15, 0.6, 20], [-0.15, 0.6, 21], [0.16, -0.68, 22], [-0.16, -0.68, 23]].map(([x, z, part]) => box([0.12, 1.12, 0.14], [x, 0.56, z], '#4a3020', { part, piv: [x, 1.08, z], tp: [1.4, 1.6] })),
      loft([[0, 0.18, 0.2], [0.3, 0.28, 0.34, 0, 0.05], [0.8, 0.27, 0.34, 0, 0.05], [1, 0.12, 0.16]], '#2d4a73', { n: 5, a: [0, 1.28, -0.95], b: [0, 1.28, 0.95], tint: 0.35 }), rod([0, 1.36, 0.75], [0, 2.1, 1.2], 0.17, 0.1, '#5b3b27', { n: 4, tint: 0.4 }), rod([0, 2.12, 1.1], [0, 1.84, 1.66], 0.12, 0.07, '#5b3b27', { n: 4, tint: 0.4 }),
      loft([[1.5, 0.3, 0.2, 0, -0.04], [1.75, 0.16, 0.13, 0, -0.06], [2.0, 0.24, 0.15, 0, -0.06], [2.12, 0.08, 0.08, 0, -0.06]], '#8d9499', { n: 5 }), loft([[2.1, 0.09, 0.1, 0, -0.05], [2.28, 0.12, 0.13, 0, -0.05], [2.46, 0.04, 0.04, 0, -0.06]], '#b6bcbe', { n: 5 }), rod([-0.36, 1.72, -0.7], [-0.28, 1.72, 3.0], 0.035, 0.02, '#e4d5b8', { n: 3 })],
  };
  /* 지평선에서 대기하는 대군: 병과를 slot 2로 고르는 아주 단순한 모형 하나 */
  const S2 = id => ({ slot: 2, id });
  const RESERVE = [
    ...[1, 2, 3].flatMap(id => { const c = ['#4d4030', '#45211c', '#2c3426'][id - 1]; return [loft([[0, 0.17, 0.12], [0.9, 0.2, 0.15], [1.35, 0.25, 0.14], [1.5, 0.08, 0.08]], c, { n: 4, tint: id === 1 ? 1 : 0.3, ...S2(id) }), box([0.2, 0.3, 0.22], [0, 1.64, 0], id === 2 ? '#565d63' : c, { tp: [0.6, 0.6], ...S2(id) })]; }),
    rod([-0.25, 0.4, 0.2], [-0.25, 2.5, 0.2], 0.025, 0.02, '#3a2a1e', { n: 3, ...S2(1) }), box([0.62, 0.95, 0.05], [0.05, 1.0, 0.3], '#5e2019', { ...S2(2) }), box([0.1, 0.8, 0.02], [0.05, 1.05, 0.34], '#9a8d76', { ...S2(2) }), rod([-0.35, 0.4, 0.2], [-0.35, 2.6, 0.2], 0.025, 0.02, '#3a2a1e', { n: 3, ...S2(2) }),
    box([0.36, 0.7, 1.7], [0, 1.2, 0], '#1f2940', S2(4)), box([0.22, 0.9, 0.3], [0, 1.85, 0.95], '#2c1c13', { r: [0.6, 0, 0], ...S2(4) }), box([0.4, 0.85, 0.3], [0, 1.95, -0.05], '#4f565c', { tp: [0.7, 0.7], ...S2(4) }), box([0.2, 0.24, 0.22], [0, 2.5, -0.05], '#6d7478', S2(4)), box([0.3, 0.9, 0.16], [0, 0.45, 0.6], '#33221a', S2(4)), box([0.3, 0.9, 0.16], [0, 0.45, -0.65], '#33221a', S2(4)), rod([-0.36, 1.2, 0.2], [-0.36, 4.1, 0.5], 0.03, 0.02, '#3a2a1e', { n: 3, ...S2(4) }),
    rod([-0.25, 0.4, 0.2], [-0.25, 3.9, 0.2], 0.03, 0.025, '#3a2a1e', { n: 3, slot: 1, id: 3 }), ...cloth(-0.23, 3.4, 0.2, 1.3, 0.85, 2, '#6e1d15', { slot: 1, id: 3 }),
  ];
  const TINTS = {
    peasant: ['#a8794f', '#857049', '#cdb890', '#6f7d52', '#9a5a3a', '#64768a', '#b89c6a', '#7d5242', '#8a6f8a'],
    shield: ['#ffffff', '#ffc9a0', '#c9b0c0', '#a8b8d8'], archer: ['#ffffff', '#ffdca0', '#b8ffc8', '#d8b890'], cavalry: ['#ffffff', '#ffdcb8', '#b89878', '#8a7868', '#e8e0d8'],
  };
  for (const k in TINTS) TINTS[k] = TINTS[k].map(h => lin(h).toArray());
  const near = {}, far = {};
  for (const t of TYPES) { near[t] = crowdMesh(MODEL[t], 360, true); far[t] = crowdMesh(FAR[t], 360); }
  const reserveMesh = crowdMesh(RESERVE, CONFIG.reserve.max);

  /* =========================== 하늘과 벌판 =========================== */
  const grass = (() => {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.ShaderMaterial({
      uniforms: U, side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
      fragmentShader: GLSL_COMMON + `varying vec3 vP;
        void main(){ vec3 v=normalize(vP); float y=max(v.y,0.), s=max(dot(v,uSun),0.); vec2 h=normalize(v.xz+1e-5); float side=dot(h,normalize(uSun.xz))*.5+.5;
          vec3 band=mix(vec3(.42,.22,.30),vec3(1.05,.40,.14),side*side);          // 지평선 위 노을 띠
          vec3 c=mix(hazeCol(v),band,smoothstep(0.,.14,y)*.75); c=mix(c,uZenith,1.-exp(-y*3.4)*(1.-smoothstep(.1,.75,y)*.35));
          vec2 q=v.xz/(y+.13); vec2 d=vec2(uTime*.0012,0.);
          float n=texture2D(uNoise,q*vec2(.062,.10)+d).r*.62+texture2D(uNoise,q*vec2(.17,.31)+d*2.).g*.38;
          float lt=n-texture2D(uNoise,(q+normalize(uSun.xz)*.9)*vec2(.062,.10)+d).r*.62-texture2D(uNoise,(q+normalize(uSun.xz)*.4)*vec2(.17,.31)+d*2.).g*.38;
          float k=smoothstep(.47,.74,n)*smoothstep(.015,.13,y);
          vec3 lo=mix(vec3(.20,.16,.26),vec3(.42,.17,.16),side), hi=mix(vec3(.85,.42,.36),vec3(2.3,.98,.36),side*side);
          c=mix(c,mix(lo,hi,clamp(lt*3.4+.45,0.,1.)),k*.86);
          c+=vec3(1.,.52,.2)*(pow(s,7.)*.32+pow(s,60.)*.7)+vec3(1.,.72,.4)*smoothstep(.99955,.9998,s)*6.*(1.-k*.7);
          gl_FragColor=vec4(c,1.); ${GLSL_OUT} }`,
    }));
    sky.frustumCulled = false; sky.renderOrder = -3; scene.add(sky);

    // 먼 언덕과 산 능선 (면이 드러나는 로우폴리)
    const ridge = (r0, r1, h, seed, c, fog, seg = 110) => {
      const f = a => { let t = 0, w = 0; for (const [k, p] of [[3, 1], [7, 0.6], [17, 0.32], [41, 0.14]]) { t += p * (Math.sin(a * k + seed * k * 1.7) * 0.5 + 0.5); w += p; } return t / w; };
      const P = [], N = [], rows = [[r0, () => -2], [lerp(r0, r1, 0.45), a => h * 0.5 * f(a + 0.6)], [r1, a => h * (0.25 + 0.95 * f(a))]];
      const at = (i, j) => { const a = i / seg * TAU, [r, g] = rows[j], rr = r * (1 + 0.05 * Math.sin(a * 13 + j * 2 + seed)); return V3(Math.cos(a) * rr, g(a), Math.sin(a) * rr); };
      for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); for (const t of [[a, b, e], [a, e, d]]) { const n = V3(0, 0, 0).crossVectors(_v.subVectors(t[1], t[0]), _v2.subVectors(t[2], t[0])).normalize(); if (n.y < 0) n.negate(); for (const p of t) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { ...U, uC: { value: lin(c) }, uF: { value: fog } }, side: THREE.DoubleSide,
        vertexShader: `varying vec3 vN,vW; void main(){ vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        fragmentShader: GLSL_COMMON + `uniform vec3 uC; uniform float uF; varying vec3 vN,vW; void main(){ vec3 v=vW-cameraPosition; vec3 l=mix(uGndAmb,uSkyAmb,vN.y*.5+.5)+uSunCol*max(dot(vN,uSun),0.)*.6; gl_FragColor=vec4(mix(uC*l,hazeCol(v),clamp(uF+.25*exp(-max(vW.y,0.)*.05),0.,1.)),1.); ${GLSL_OUT} }`,
      })); m.frustumCulled = false; m.renderOrder = -2; scene.add(m);
    };
    ridge(720, 900, 125, 2.3, '#4c4a68', 0.6); ridge(520, 690, 52, 5.1, '#4a4450', 0.42); ridge(330, 480, 17, 1.2, '#55502f', 0.34);

    const gGeo = new THREE.PlaneGeometry(1500, 1500); gGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(gGeo, new THREE.ShaderMaterial({
      uniforms: U, vertexShader: `varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_COMMON + GLSL_GROUND + `varying vec3 vW;
        void main(){ vec3 v=vW-cameraPosition; float d=length(v); vec2 w=vW.xz; vec3 c=groundCol(w).rgb;
          vec2 s=normalize(uSun.xz); float near=exp(-d*.022);                       // 낮은 햇빛에 드러나는 요철
          float b=(nz(w/3.7).b-nz((w+s*.05)/3.7).b)*1.7*near+(nz(w/19.).g-nz((w+s*.6)/19.).g)*1.5;
          c*=lit(vec3(0.,1.,0.),vW)*clamp(1.+b,.6,1.45)*(.93+.14*nz(w/70.+vec2(-uTime*.004,0.)).r);
          gl_FragColor=vec4(mix(c,hazeCol(v),fogF(d)),1.); ${GLSL_OUT} }`,
    }));
    ground.frustumCulled = false; ground.renderOrder = -1; scene.add(ground);

    // 풀: 플레이어를 따라 도는 격자에 심어, 어디로 가도 똑같이 이어진다
    const n = CONFIG.quality.high.grass, gp = [], gi = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, r = 0.05 + i * 0.04, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.24 + (i * 7 % 5) * 0.055, b = gp.length / 3, lx = Math.cos(a) * 0.05, lz = Math.sin(a) * 0.05, px = -Math.sin(a) * 0.02, pz = Math.cos(a) * 0.02;
      gp.push(x - px, 0, z - pz, x + px, 0, z + pz, x + lx - px * 0.7, h * 0.55, z + lz - pz * 0.7, x + lx + px * 0.7, h * 0.55, z + lz + pz * 0.7, x + lx * 3, h, z + lz * 3); gi.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setIndex(gi);
    const off = new Float32Array(n * 4); for (let i = 0; i < n; i++) off.set([Math.random(), Math.random(), rand(TAU), rand(0.7, 1.75)], i * 4);
    g.setAttribute('iOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = gfx.grass;
    const uSpan = { value: 90 }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, uSpan }, side: THREE.DoubleSide,
      vertexShader: GLSL_COMMON + GLSL_GROUND + `uniform float uSpan; attribute vec4 iOff; varying vec3 vC,vW;
        void main(){ vec2 c0=cameraPosition.xz+normalize(vec2(viewMatrix[0][2],viewMatrix[2][2])*-1.)*uSpan*.36; vec2 o=iOff.xy*uSpan; o+=uSpan*floor((c0-o)/uSpan+.5);
          vec4 gc=groundCol(o); float e=length((o-c0)/uSpan)*2., k=iOff.w*smoothstep(.12,.55,gc.a+iOff.w*.12)*(1.-smoothstep(.72,1.,e));
          float c=cos(iOff.z),s=sin(iOff.z); vec3 p=position*k; p.xz=mat2(c,s,-s,c)*p.xz; float t=position.y/.46;
          float gust=nz(o/60.+vec2(-uTime*.05,uTime*.012)).r; p.x+=(sin(uTime*2.6+o.x*.35+o.y*.2)*.05+gust*.26-.05)*t*t*k; p.y-=gust*.05*t*k; p.xz+=o; vW=p;
          vec3 v=normalize(p-cameraPosition);
          vC=gc.rgb*mix(.62,1.7,t)*lit(vec3(0.,1.,0.),p)*(1.+.9*t*pow(max(dot(v,uSun),0.),2.)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: GLSL_COMMON + `varying vec3 vC,vW; void main(){ vec3 v=vW-cameraPosition; gl_FragColor=vec4(mix(vC,hazeCol(v),fogF(length(v))),1.); ${GLSL_OUT} }`,
    }));
    mesh.frustumCulled = false; scene.add(mesh);
    return { set(k) { g.instanceCount = k; uSpan.value = k > 8000 ? 90 : k > 3000 ? 68 : k > 900 ? 46 : 32; } };
  })();

  /* =========================== 플레이어 모형 =========================== */
  const hero = (() => {
    const G3 = () => new THREE.Group(), root = G3(), roll = G3(), hips = G3(), upper = G3(), head = G3(), aim = G3();
    const add = (parent, prims) => {
      const g = buildGeo(prims), m = new THREE.Mesh(g, charMat), s = new THREE.Mesh(g, shadowMat);
      m.frustumCulled = s.frustumCulled = false; s.renderOrder = 1; shadowMeshes.push(s); parent.add(m, s); return m;
    };
    const CL = '#56604c', CL2 = '#454e40', VEST = '#2f3431', POUCH = '#4a4f43', GUN = '#1b1d20', GUN2 = '#303439', TAN = '#8f7a56', GLOVE = '#26282a';
    scene.add(root); root.add(roll); roll.position.y = 0.9; roll.add(hips, upper);
    add(hips, [loft([[-0.09, 0.12, 0.1], [0.0, 0.165, 0.125], [0.1, 0.155, 0.118]], CL, { n: 8 }), loft([[0.045, 0.172, 0.135], [0.105, 0.17, 0.132]], '#1d1f1f', { n: 8 }), box([0.07, 0.16, 0.12], [-0.2, -0.05, 0], POUCH, { tp: [0.9, 0.9] }), box([0.07, 0.12, 0.11], [0.195, 0, -0.05], POUCH)]);
    const legs = [1, -1].map(sd => {
      const th = G3(), sh = G3(), ft = G3(); th.position.set(sd * 0.1, 0, 0); th.rotation.order = 'ZXY'; sh.position.y = -0.42; ft.position.y = -0.4; sh.add(ft); th.add(sh); hips.add(th);
      add(th, [loft([[-0.44, 0.064, 0.068], [-0.2, 0.082, 0.094], [0.02, 0.1, 0.112]], CL, { n: 8 }), box([0.05, 0.16, 0.13], [sd * 0.085, -0.2, 0], CL2, { tp: [0.9, 0.95] })]);
      add(sh, [loft([[-0.4, 0.05, 0.056], [-0.27, 0.058, 0.066, 0, -0.012], [-0.13, 0.068, 0.078, 0, -0.016], [0.02, 0.062, 0.068]], CL, { n: 8 }), box([0.115, 0.13, 0.05], [0, 0, 0.068], VEST, { tp: [0.85, 0.8] }), loft([[-0.42, 0.055, 0.066], [-0.24, 0.063, 0.074, 0, -0.01]], '#2a2420', { n: 8 })]);
      add(ft, [box([0.105, 0.1, 0.18], [0, -0.03, 0], '#2a2420', { tp: [0.85, 0.72] }), box([0.105, 0.065, 0.13], [0, -0.0475, 0.14], '#2a2420', { tp: [0.82, 0.7] }), box([0.112, 0.024, 0.31], [0, -0.068, 0.055], '#141212')]);
      return { th, sh, ft };
    });
    add(upper, [
      loft([[0.04, 0.15, 0.112], [0.2, 0.158, 0.116], [0.36, 0.196, 0.135, 0, 0.008], [0.48, 0.2, 0.12], [0.56, 0.1, 0.082], [0.6, 0.058, 0.062]], CL, { n: 8 }),
      loft([[0.12, 0.178, 0.148], [0.26, 0.186, 0.158], [0.44, 0.196, 0.158], [0.51, 0.15, 0.13]], VEST, { n: 8 }),
      ...[-0.1, 0, 0.1].map(x => box([0.082, 0.14, 0.05], [x, 0.23, 0.165], POUCH, { tp: [1, 0.85] })), box([0.16, 0.09, 0.03], [0, 0.39, 0.16], POUCH),
      ...[1, -1].map(s => box([0.05, 0.05, 0.24], [s * 0.11, 0.53, 0], VEST)),
      // 배낭
      loft([[0.06, 0.145, 0.07], [0.12, 0.165, 0.095], [0.42, 0.158, 0.09], [0.52, 0.12, 0.06]], '#5b5f43', { n: 8, turn: 0.5, a: [0, 0, -0.23], b: [0, 1, -0.23] }), box([0.21, 0.16, 0.06], [0, 0.2, -0.335], '#4e523a', { tp: [0.92, 0.7] }), ...[1, -1].map(s => box([0.028, 0.36, 0.02], [s * 0.085, 0.3, -0.325], '#33362a')),
      loft([[0, 0.055, 0.055], [1, 0.055, 0.055]], TAN, { n: 8, a: [-0.18, 0.55, -0.24], b: [0.18, 0.55, -0.24] }), rod([0.12, 0.5, -0.27], [0.13, 0.98, -0.29], 0.008, 0.004, '#111214', { n: 4 }),
      // 스카프
      loft([[0.53, 0.125, 0.115], [0.575, 0.12, 0.112], [0.62, 0.075, 0.08]], '#d8412a', { n: 8 }),
      ...[0, 1, 2, 3].map(i => box([0.1 - i * 0.012, 0.014, 0.125], [-0.08, 0.57 - i * 0.05, -0.17 - i * 0.11], '#d8412a', { r: [-0.42, 0, 0], part: 12, piv: [-0.08, 0.57, -0.12] })),
    ]);
    upper.add(head); head.position.set(0, 0.6, 0.01);
    add(head, [
      loft([[-0.05, 0.052, 0.055], [0.03, 0.052, 0.058], [0.045, 0.072, 0.084, 0, 0.012], [0.11, 0.084, 0.102, 0, 0.008], [0.2, 0.082, 0.098]], SKIN, { n: 8 }), box([0.028, 0.045, 0.035], [0, 0.115, 0.112], '#b97f5b', { tp: [0.6, 0.4] }),
      loft([[0.115, 0.118, 0.132, 0, -0.022], [0.17, 0.122, 0.142, 0, -0.012], [0.235, 0.112, 0.13, 0, -0.008], [0.285, 0.07, 0.085, 0, -0.01], [0.305, 0.02, 0.025, 0, -0.01]], '#4a5243', { n: 10 }), box([0.17, 0.02, 0.05], [0, 0.18, 0.135], '#3f4639', { r: [0.2, 0, 0] }),
      box([0.05, 0.095, 0.085], [0.108, 0.1, -0.01], GUN), box([0.05, 0.095, 0.085], [-0.108, 0.1, -0.01], GUN), box([0.15, 0.055, 0.03], [0, 0.145, 0.112], '#c98a35', { tp: [0.95, 0.8] }), box([0.05, 0.05, 0.04], [0, 0.235, 0.12], GUN2), box([0.08, 0.05, 0.03], [0, 0.17, -0.155], POUCH),
    ]);
    upper.add(aim); aim.position.set(0, 0.47, 0);
    // 소총과 아래에 달린 유탄발사기
    const X = -0.105, tube = (z0, z1, y, r, c, r2 = r) => loft([[0, r, r], [1, r2, r2]], c, { n: 8, a: [X, y, z0], b: [X, y, z1] });
    add(aim, [
      box([0.05, 0.085, 0.27], [X, 0.0, 0.36], GUN2), box([0.044, 0.05, 0.22], [X, 0.02, 0.36], GUN), tube(0.49, 0.8, 0.022, 0.03, TAN, 0.027), tube(0.8, 1.02, 0.022, 0.012, GUN), tube(1.02, 1.13, 0.022, 0.02, GUN),
      box([0.036, 0.04, 0.16], [X, 0.0, 0.15], GUN), box([0.044, 0.125, 0.09], [X, -0.02, 0.045], GUN2, { tp: [1, 0.8] }), box([0.036, 0.11, 0.05], [X, -0.09, 0.27], GUN, { r: [0.32, 0, 0] }), box([0.034, 0.17, 0.065], [X, -0.11, 0.42], GUN, { r: [-0.2, 0, 0] }),
      box([0.022, 0.014, 0.5], [X, 0.057, 0.52], GUN), tube(0.29, 0.44, 0.098, 0.021, GUN), tube(0.44, 0.475, 0.098, 0.021, GUN2, 0.029), box([0.024, 0.03, 0.05], [X, 0.068, 0.36], GUN), box([0.012, 0.045, 0.02], [X, 0.07, 0.78], GUN),
      tube(0.52, 0.84, -0.052, 0.032, '#3d4238', 0.034), tube(0.84, 0.862, -0.052, 0.038, GUN), box([0.03, 0.045, 0.1], [X, -0.055, 0.485], GUN), box([0.014, 0.05, 0.03], [X, -0.1, 0.5], GUN),
      loft([[0, 0.066, 0.068], [0.6, 0.06, 0.062], [1, 0.05, 0.052]], CL, { a: [-0.2, 0.0, 0], b: [-0.31, -0.23, 0.08], n: 7 }), loft([[0, 0.05, 0.052], [1, 0.036, 0.038]], CL, { a: [-0.31, -0.23, 0.08], b: [-0.12, -0.1, 0.25], n: 7 }), box([0.075, 0.085, 0.09], [-0.108, -0.085, 0.27], GLOVE), box([0.055, 0.03, 0.06], [-0.3, -0.2, 0.05], VEST),
      loft([[0, 0.066, 0.068], [0.6, 0.06, 0.062], [1, 0.05, 0.052]], CL, { a: [0.2, 0.0, 0], b: [0.2, -0.2, 0.24], n: 7 }), loft([[0, 0.05, 0.052], [1, 0.036, 0.038]], CL, { a: [0.2, -0.2, 0.24], b: [-0.06, -0.06, 0.5], n: 7 }), box([0.08, 0.08, 0.095], [-0.085, -0.05, 0.545], GLOVE),
    ]);
    // 총구 불빛
    const fg = new THREE.BufferGeometry(), fp = [], fc = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a), L = i % 2 ? 0.2 : 0.32; fp.push(-s * 0.045, c * 0.045, 0, s * 0.045, -c * 0.045, 0, c * L, s * L, 0.04); fc.push(1, 1, 0); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI, c = Math.cos(a), s = Math.sin(a); fp.push(-c * 0.07, -s * 0.07, 0, c * 0.07, s * 0.07, 0, 0, 0, 0.75); fc.push(1, 1, 0); }
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aH', new THREE.Float32BufferAttribute(fc, 1));
    const flash = new THREE.Mesh(fg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute float aH; varying float h; void main(){ h=aH; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying float h; void main(){ gl_FragColor=vec4(mix(vec3(2.4,.7,.1),vec3(6.,4.4,2.2),h),.3+h*.7); ${GLSL_OUT} }`,
    }));
    flash.visible = false; flash.frustumCulled = false; flash.renderOrder = 5; aim.add(flash);
    const pt = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); aim.add(o); return o; };
    return { root, roll, hips, upper, head, aim, legs, flash, muzzle: pt(X, 0.022, 1.15), tube: pt(X, -0.052, 0.88), port: pt(X - 0.03, 0.03, 0.38) };
  })();

  /* =========================== 먼지 · 불꽃 · 탄 궤적 · 파편 · 화살 ===========================
     모두 최대 개수가 정해져 있고, 다 쓰면 가장 오래된 것부터 재사용한다. */
  const dust = (() => {
    const N = isMobile ? 800 : 1400, A = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N), D = Array.from({ length: N }, () => ({ life: 0 }));
    const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(A, 3), aC = new THREE.BufferAttribute(C, 4), aS = new THREE.BufferAttribute(S, 1);
    for (const a of [aP, aC, aS]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', aP); g.setAttribute('aC', aC); g.setAttribute('aS', aS);
    const uScale = { value: 500 };
    // aS가 음수면 스스로 빛나는 입자(불꽃), 양수면 햇빛을 받는 먼지와 연기
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uScale }, transparent: true, depthWrite: false,
      vertexShader: GLSL_COMMON + `uniform float uScale; attribute vec4 aC; attribute float aS; varying vec4 vC; varying float vR, vE;
        void main(){ vec4 m=viewMatrix*vec4(position,1.); float d=length(m.xyz); vR=fract(aC.a*3.1+float(gl_VertexID)*.137); vE=aS<0.?1.:0.;
          vec3 v=normalize(position-cameraPosition); vec3 l=uSkyAmb*.75+uSunCol*(.16+.2*pow(max(dot(v,uSun),0.),3.)); vec3 f=uFlash.xyz-position; l+=vec3(1.,.5,.18)*uFlash.w*.5/(1.+dot(f,f)*uFlashR);
          vC=vec4(mix(aC.rgb*mix(l,vec3(1.),vE),hazeCol(v),fogF(d)*(1.-vE)),aC.a*smoothstep(.6,3.5,d));
          gl_Position=projectionMatrix*m; gl_PointSize=min(abs(aS)*uScale/max(-m.z,.1),560.); }`,
      fragmentShader: `varying vec4 vC; varying float vR, vE; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p), a=atan(p.y,p.x);
          float e=r+.13*sin(a*3.+vR*40.)+.08*sin(a*7.+vR*90.); float k=1.-smoothstep(.3,.95,e); if(k<.01) discard;
          gl_FragColor=vec4(vC.rgb*mix(1.-.3*p.y,1.35-.7*r,vE),vC.a*k); ${GLSL_OUT} }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    let cur = 0;
    const col = { tan: lin('#b99a6c'), pale: lin('#d9c9a8'), smoke: lin('#a9a39c'), soot: lin('#4a423e'), spark: lin('#ffb84a').multiplyScalar(5), fire: lin('#ff8a2a').multiplyScalar(5), flash: lin('#ffd9a0').multiplyScalar(7) };
    const glow = { spark: 1, fire: 1, flash: 1 };
    return {
      uScale, scale: 1, max: N,
      add(k, x, y, z, vx, vy, vz, life, s0, s1, a, grav = 0) {
        const d = D[cur], c = col[k]; cur = (cur + 1) % N;
        d.life = d.max = life; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s0 = s0; d.s1 = s1; d.a = a; d.grav = grav; d.glow = glow[k] || 0; d.r = c.x; d.g = c.y; d.b = c.z;
      },
      burst(k, x, y, z, n, spd, s0, s1, life, a, dx = 0, dz = 0) {
        n = Math.ceil(n * this.scale);
        for (let i = 0; i < n; i++) { const t = rand(TAU), v = rand(0.3, 1) * spd; this.add(k, x + rand(-0.25, 0.25), y + rand(-0.2, 0.2), z + rand(-0.25, 0.25), Math.cos(t) * v + dx, rand(0.2, 1) * spd * 0.6, Math.sin(t) * v + dz, life * rand(0.7, 1.2), s0, s1 * rand(0.7, 1.2), a); }
      },
      sparks(x, y, z, n) { n = Math.ceil(n * this.scale); for (let i = 0; i < n; i++) this.add('spark', x, y, z, rand(-5, 5), rand(1, 6), rand(-2, 6), rand(0.15, 0.35), 0.12, 0.03, 1, 16); },
      update(dt) {
        const dr = Math.exp(-dt * 2.2);
        for (let i = 0; i < N; i++) {
          const d = D[i]; if (d.life <= 0) { S[i] = 0; C[i * 4 + 3] = 0; A[i * 3 + 1] = -50; continue; }
          d.life -= dt; d.vx *= dr; d.vz *= dr; d.vy = d.vy * dr - d.grav * dt; d.x += d.vx * dt; d.y = Math.max(0.03, d.y + d.vy * dt); d.z += d.vz * dt;
          const t = 1 - Math.max(d.life, 0) / d.max, h = d.glow ? 1 - t * 0.85 : 1; A[i * 3] = d.x; A[i * 3 + 1] = d.y; A[i * 3 + 2] = d.z;
          C[i * 4] = d.r * h; C[i * 4 + 1] = d.g * h * h; C[i * 4 + 2] = d.b * h * h; C[i * 4 + 3] = d.a * (1 - t) * Math.min(1, t * 12 + 0.3); S[i] = lerp(d.s0, d.s1, 1 - (1 - t) * (1 - t)) * (d.glow ? -1 : 1);
        }
        aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true;
      },
      clear() { for (const d of D) d.life = 0; },
    };
  })();

  const tracers = (() => {
    const N = 40, g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; m.renderOrder = 4; m.count = 0; scene.add(m); m.setColorAt(0, new THREE.Color(1, 1, 1));
    const L = [], c = new THREE.Color();
    return {
      add(from, to, semi) { if (L.length >= N) L.shift(); const d = to.clone().sub(from), len = d.length(); L.push({ from: from.clone(), dir: d.normalize(), len, semi, t: 0, life: semi ? 0.22 : Math.min(0.2, len / 420 + 0.045) }); },
      update(dt) {
        let n = 0;
        for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > L[i].life) L.splice(i, 1);
        for (const b of L) {
          const k = b.t / b.life; let a, e, w, br;
          if (b.semi) { a = 0; e = b.len; w = 0.04 * (1 - k); br = (1 - k) * 3.2; } else { e = Math.min(b.len, b.t * 420 + 9); a = Math.min(Math.max(0, e - 13), b.len - 0.5); w = 0.045; br = 4 - k * 1.6; }
          if (e <= a) continue;
          _v.copy(b.from).addScaledVector(b.dir, a); const cd = _v2.copy(b.from).addScaledVector(b.dir, (a + e) / 2).distanceTo(camera.position); w = Math.max(w, cd * 0.0015 * (b.semi ? 1 - k : 1));
          _m.compose(_v, _q.setFromUnitVectors(FWD, b.dir), _v3.set(w, w, e - a)); m.setMatrixAt(n, _m); m.setColorAt(n, b.semi ? c.setRGB(br, br * 0.72, br * 0.4) : c.setRGB(br, br * 0.46, br * 0.12)); n++;
        }
        m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
      },
      clear() { L.length = 0; },
    };
  })();

  const chips = (() => {   // 탄피, 방패 조각, 흙덩이
    const N = 140, crowd = crowdMesh([box([1, 1, 1], [0, 0, 0], '#ffffff', { tint: 1, jit: 0 })], N), L = [];
    const col = { brass: lin('#e0a93c').multiplyScalar(1.6).toArray(), red: lin('#98352a').toArray(), wood: lin('#8a6238').toArray(), steel: lin('#8b8f90').toArray(), dirt: lin('#4a3524').toArray() };
    for (const k in col) col[k].push(0);
    return {
      max: N, list: L,
      add(kind, x, y, z, vx, vy, vz, sx, sy, sz, life = 1.4) { if (L.length >= N) L.shift(); L.push({ c: col[kind], x, y, z, vx, vy, vz, sx, sy, sz, a: rand(TAU), w: rand(-18, 18), life, t: 0 }); },
      update(dt) {
        crowd.begin();
        for (let i = L.length - 1; i >= 0; i--) {
          const b = L[i]; if ((b.t += dt) > b.life) { L.splice(i, 1); continue; }
          b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt;
          if (b.y < 0.03) { b.y = 0.03; b.vy *= -0.35; b.vx *= 0.5; b.vz *= 0.5; b.w *= 0.4; }
          _m.compose(_v.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.a, b.a * 0.7, b.a * 1.3)), _v2.set(b.sx, b.sy, b.sz).multiplyScalar(Math.min(1, (b.life - b.t) * 5))); crowd.add(_m, ZERO4, ZERO4, ZERO4, b.c);
        }
        crowd.end();
      },
      clear() { L.length = 0; },
    };
  })();

  const arrows = (() => {
    const N = 160, crowd = crowdMesh([
      box([0.03, 0.03, 0.9], [0, 0, -0.45], '#5a3f26'), box([0.06, 0.06, 0.12], [0, 0, 0.02], '#555c5f'), box([0.12, 0.015, 0.2], [0, 0, -0.82], '#efe4cb'), box([0.015, 0.12, 0.2], [0, 0, -0.82], '#efe4cb'),
    ], N), L = [];
    return {
      add(sx, sy, sz, ex, ez, T, H, delay = 0) { if (L.length >= N) L.shift(); L.push({ sx, sy, sz, ex, ez, T, H, t: -delay, stay: rand(1.4, 2.6) }); },
      update(dt) {
        crowd.begin();
        for (let i = L.length - 1; i >= 0; i--) {
          const a = L[i], was = a.t; a.t += dt; if (a.t < 0) continue;
          if (a.t > a.T + a.stay) { L.splice(i, 1); continue; }
          const s = Math.min(1, a.t / a.T); if (was < a.T && a.t >= a.T) dust.add('tan', a.ex, 0.1, a.ez, rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6), 0.6, 0.2, 0.9, 0.45);
          const y = a.sy * (1 - s) + 4 * a.H * s * (1 - s), sink = Math.max(0, a.t - a.T - a.stay + 0.5);
          _v.set(a.ex - a.sx, -a.sy + 4 * a.H * (1 - 2 * s), a.ez - a.sz).normalize();
          _m.compose(_v2.set(lerp(a.sx, a.ex, s), y - sink * 1.8, lerp(a.sz, a.ez, s)), _q.setFromUnitVectors(FWD, _v), _s); crowd.add(_m, ZERO4, ZERO4, ZERO4, WHITE);
        }
        crowd.end();
      },
      clear() { L.length = 0; },
    };
  })();

  /** 바닥에 붙는 납작한 그림 (화살비 표시, 충격파, 그을린 자국) */
  function decal(frag, uniforms, order, offset = -4) {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, ...uniforms }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset,
      vertexShader: `varying vec2 q; varying vec3 vW; void main(){ q=position.xz; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: GLSL_COMMON + frag,
    })); m.renderOrder = order; m.visible = false; m.frustumCulled = false; scene.add(m); return m;
  }
  // 화살이 떨어질 곳: 빨간 원
  const marks = Array.from({ length: CONFIG.volley.max * 2 }, () => {
    const u = { uK: { value: 0 }, uA: { value: 0 } };
    const m = decal(`uniform float uK,uA; varying vec2 q; varying vec3 vW; void main(){ float r=length(q); if(r>1.) discard;
        float ring=smoothstep(.88,.91,r)*(1.-smoothstep(.97,1.,r)), fill=1.-smoothstep(uK-.03,uK,r), edge=smoothstep(uK-.07,uK-.02,r)*fill;
        float a=max(max(ring,edge*.85),.24+fill*.26); gl_FragColor=vec4(mix(vec3(.75,.03,.01),vec3(2.,.16,.05),ring+edge),a*uA); ${GLSL_OUT} }`, u, 2);
    return { m, u, on: false };
  });
  // 충격파 (밀쳐내기, 유탄 폭발)
  const waves = (() => {
    const L = Array.from({ length: 4 }, () => { const u = { uK: { value: 1 }, uH: { value: 1 } }; return { u, t: 1, T: 0.4, m: decal(`uniform float uK,uH; varying vec2 q; varying vec3 vW; void main(){ float r=length(q), e=smoothstep(uK-.24,uK,r)*(1.-smoothstep(uK,uK+.02,r)); gl_FragColor=vec4(vec3(1.3,1.02,.72)*uH,e*(1.-uK)*.85); ${GLSL_OUT} }`, u, 2) }; });
    let i = 0;
    return {
      fire(x, z, r, T = 0.4, heat = 1) { const w = L[i++ % L.length]; w.t = 0; w.T = T; w.u.uH.value = heat; w.m.position.set(x, 0.06, z); w.m.scale.setScalar(r); w.m.visible = true; },
      update(dt) { for (const w of L) if (w.t < 1) { w.t += dt / w.T; w.u.uK.value = Math.min(1, 1 - (1 - w.t) ** 2); w.m.visible = w.t < 1; } },
    };
  })();
  // 폭발로 그을린 자국: 10초 동안 남는다
  const scorches = (() => {
    const L = Array.from({ length: 12 }, () => { const u = { uA: { value: 0 }, uR: { value: 0 } }; return { u, t: 1e9, m: decal(`uniform float uA,uR; varying vec2 q; varying vec3 vW; void main(){ float r=length(q), a=atan(q.y,q.x); float n=texture2D(uNoise,q*.33+uR).g, s=texture2D(uNoise,vec2(a*.48,uR)).b; float k=1.-smoothstep(.22+.3*s,.62+.38*s,r+n*.22); vec3 v=vW-cameraPosition; gl_FragColor=vec4(mix(vec3(.018,.013,.012),hazeCol(v),fogF(length(v))),k*uA*(.72+.28*n)); ${GLSL_OUT} }`, u, 0, -1) }; });
    let i = 0;
    return {
      list: L,
      add(x, z) { const s = L[i++ % L.length]; s.t = 0; s.u.uR.value = Math.random(); s.m.position.set(x, 0.012, z); s.m.rotation.y = rand(TAU); s.m.scale.setScalar(rand(4.2, 5)); s.m.visible = true; },
      update(dt) { const T = CONFIG.grenade.scorch; for (const s of L) if (s.t < T) { s.t += dt; s.u.uA.value = 0.86 * clamp((T - s.t) / 1.5, 0, 1); s.m.visible = s.t < T; } },
      clear() { for (const s of L) { s.t = 1e9; s.m.visible = false; } },
    };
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
    const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || -1e9) < ms) return false; last[k] = n; return true; };
    const loop = (f, q, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return g; };
    const F = {
      auto(t) { nz(t, 0.08, 'lowpass', 5200, 0.6, 0.55, 0.001, 700); tone(t, 0.08, 'sine', 190, 52, 0.55); nz(t, 0.03, 'highpass', 3000, 0.5, 0.2); if (gate('autoTail', 130)) nz(t + 0.02, 0.3, 'lowpass', 900, 0.4, 0.12, 0.01, 240); },
      semi(t) { nz(t, 0.14, 'lowpass', 7000, 0.6, 0.85, 0.001, 420); tone(t, 0.16, 'sine', 170, 36, 0.85); nz(t, 0.04, 'highpass', 3600, 0.5, 0.32); nz(t + 0.03, 0.5, 'lowpass', 1100, 0.4, 0.2, 0.02, 180); },
      mode(t) { nz(t, 0.025, 'bandpass', 3400, 5, 0.4); },
      launch(t) { tone(t, 0.26, 'sine', 150, 42, 1); nz(t, 0.12, 'lowpass', 1300, 0.9, 0.8, 0.002, 260); nz(t + 0.03, 0.5, 'bandpass', 480, 0.8, 0.22, 0.03, 190); tone(t, 0.05, 'square', 220, 90, 0.1); },
      boom(t) { nz(t, 0.09, 'highpass', 1800, 0.4, 0.5); nz(t, 0.9, 'lowpass', 2600, 0.5, 1.2, 0.002, 90); tone(t, 0.75, 'sine', 92, 24, 1.3, 0.004); nz(t + 0.12, 2.1, 'lowpass', 420, 0.4, 0.5, 0.08, 60); },
      empty(t) { tone(t, 0.06, 'square', 180, 130, 0.09); nz(t, 0.03, 'bandpass', 2300, 3, 0.2); },
      charge(t) { tone(t, 0.12, 'triangle', 520, 0, 0.14, 0.005); tone(t + 0.09, 0.2, 'triangle', 780, 0, 0.14, 0.005); },
      thud(t) { if (gate('thud', 45)) { tone(t, 0.1, 'sine', 120, 55, 0.22); nz(t, 0.07, 'lowpass', 700, 0.5, 0.18); } },
      clang(t) { if (gate('clang', 45)) { const f = rand(950, 1350); tone(t, 0.2, 'triangle', f, f * 0.97, 0.13); tone(t, 0.14, 'triangle', f * 2.41, 0, 0.07); nz(t, 0.05, 'bandpass', 3200, 2, 0.22); } },
      crack(t) { if (gate('crack', 60)) { nz(t, 0.16, 'bandpass', 1500, 0.8, 0.6, 0.001, 500); tone(t, 0.3, 'triangle', 640, 300, 0.16); nz(t + 0.05, 0.12, 'bandpass', 900, 1.5, 0.3); } },
      hurt(t) { tone(t, 0.18, 'sine', 130, 48, 0.75); nz(t, 0.12, 'lowpass', 900, 0.6, 0.45); },
      shove(t) { nz(t, 0.35, 'lowpass', 1400, 0.7, 0.75, 0.01, 160); tone(t, 0.3, 'sine', 110, 38, 0.7); },
      dodge(t) { nz(t, 0.28, 'bandpass', 700, 0.8, 0.32, 0.06, 300); },
      volley(t) { nz(t, 1.5, 'bandpass', 1900, 2.5, 0.13, 0.35, 700); }, hits(t) { for (let i = 0; i < 6; i++) nz(t + rand(0.2), 0.05, 'lowpass', rand(700, 1600), 1, 0.2); },
      horn(t) { if (!gate('horn', 2500)) return; const base = pick([146.8, 130.8, 164.8]); for (const [f, d] of [[base, 0], [base * 1.5, 0.05], [base * 1.006, 0]]) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t + d); o.frequency.linearRampToValueAtTime(f, t + d + 0.18); b.type = 'lowpass'; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(1100, t + 0.5); b.frequency.linearRampToValueAtTime(340, t + 2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.25); g.gain.setValueAtTime(0.09, t + 1.3); g.gain.linearRampToValueAtTime(0.0001, t + 2.1); o.connect(b).connect(g).connect(out); o.start(t); o.stop(t + 2.2); } },
      roar(t) { if (gate('roar', 2000)) for (const f of [430, 720, 1150]) nz(t + 0.5, 2.2, 'bandpass', f, 4, 0.18, 0.7, f * 0.8); },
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
  const G = { state: 'menu', paused: false, time: 0, kills: 0, best: store.get('best', 0), startBest: 0, overT: 0, hitT: 0, hitKill: 0, trauma: 0, hurtT: 0, combo: 0, comboT: 0, sens: store.get('sens', 1), flashT: 0, flashDecay: 26 };
  const P = {
    x: 0, z: 6, vx: 0, vz: 0, rvx: 0, rvz: 0, hp: 100, yaw: Math.PI, pitch: -0.12, legYaw: Math.PI, phase: 0, moving: 0, running: false,
    mode: 'auto', fireCd: 0, spread: 0, spreadFrom: 0, recoil: 0, kick: 0, sw: 0, lastFire: 9, nades: 3, charge: 0, nadeCd: 0, dodge: 0, dodgeCd: 0, ddx: 0, ddz: 0, shoveCd: 0, shoveAnim: 0, trampleCd: 0, deadT: 0, kx: 0, kz: 0,
  };
  const W = { n: 0, phase: 'rest', t: 0, total: 0, plan: [], idx: 0, res: [], unsent: 0, gapT: 0, launched: 0, late: 0, volleyT: 0 };
  const foes = [], dead = [], nades = [], volleys = [], damageMarks = [];
  const alive = { peasant: 0, shield: 0, archer: 0, cavalry: 0, all: 0 };
  const input = { keys: new Set(), dx: 0, dy: 0, fire: false, queued: 0, jx: 0, jz: 0, jrun: false };
  const fwd = a => [Math.sin(a), Math.cos(a)];
  const shake = a => { G.trauma = Math.min(1, G.trauma + a * CONFIG.shake * (calm ? 0.25 : 1)); };
  const canAct = () => G.state === 'play' && !G.paused;

  /* ---------- 공간 격자: 총알 판정과 겹침 방지는 가까운 칸의 적만 계산 ---------- */
  const grid = (() => {
    const S = 3, X0 = -210, Z0 = -260, NX = 140, NZ = 140, head = new Int32Array(NX * NZ), stamp = new Uint32Array(NX * NZ); let next = new Int32Array(512), tick = 0, dirty = true, n = 0;
    const cx = x => clamp((x - X0) / S | 0, 0, NX - 1), cz = z => clamp((z - Z0) / S | 0, 0, NZ - 1);
    const api = {
      checks: 0,
      touch() { dirty = true; },
      build() { head.fill(-1); n = foes.length; if (next.length < n) next = new Int32Array(n * 2); for (let i = 0; i < n; i++) { const c = cz(foes[i].z) * NX + cx(foes[i].x); next[i] = head[c]; head[c] = i; } dirty = false; },
      /** 원 안에 걸치는 칸의 적을 모두 방문 */
      near(x, z, r, f) { if (dirty) api.build(); const x1 = cx(x + r), z1 = cz(z + r); for (let j = cz(z - r); j <= z1; j++) for (let i = cx(x - r); i <= x1; i++) for (let k = head[j * NX + i]; k >= 0; k = next[k]) f(foes[k], k); },
      /** 직선이 지나는 칸과 그 둘레의 적을 한 번씩 방문 */
      ray(x, z, dx, dz, len, f) {
        if (dirty) api.build(); tick++; const l = Math.hypot(dx, dz); if (l < 1e-6) return; const m = Math.ceil(len * l / S) + 1; dx = dx / l * S; dz = dz / l * S; api.checks = 0;
        for (let s = 0; s <= m; s++) { const a = cx(x + dx * s), b = cz(z + dz * s); for (let j = Math.max(0, b - 1); j <= Math.min(NZ - 1, b + 1); j++) for (let i = Math.max(0, a - 1); i <= Math.min(NX - 1, a + 1); i++) { const c = j * NX + i; if (stamp[c] === tick) continue; stamp[c] = tick; for (let k = head[c]; k >= 0; k = next[k]) { api.checks++; f(foes[k]); } } }
      },
    }; return api;
  })();

  /* ---------- 관통 규칙 ---------- */
  /** 총알 하나가 적 하나를 만났을 때. 뚫으면 소모량만큼 줄고, 모자라면 남은 관통력이 피해로 쌓인다. */
  function pierce(pen, cost, acc) {
    if (pen >= cost) return { kill: true, pen: pen - cost, acc: cost };
    acc += pen; return { kill: acc >= cost, pen: 0, acc };
  }

  /* =========================== 적의 수와 등장 =========================== */
  let foeId = 0;
  /** 겉모습(옷 색, 키, 무기)을 조금씩 다르게 */
  function lookOf(type) {
    const m = { type, tint: pick(TINTS[type]).map(v => v * rand(0.82, 1.12)), scale: rand(0.93, 1.08), weapon: 0, var2: 0 };
    if (type === 'peasant') { m.weapon = Math.random() < 0.035 ? 3 : Math.random() < 0.5 ? 1 : 2; m.var2 = Math.random() < 0.5 ? 1 : 2; }
    if (type === 'shield') m.var2 = 1 + (Math.random() * 3 | 0);
    return m;
  }
  function spawnFoe(type, x, z, o = {}) {
    const d = CONFIG.enemies[type], look = o.look || lookOf(type);
    const e = {
      id: foeId++, type, d, x, z, vx: 0, vz: 0, yaw: 0, acc: 0, alive: true, sh: type === 'shield' ? CONFIG.shieldHp : 0, phase: rand(1), stride: { sf: 0.6, reach: 0.4 }, arm: [-0.3, -1.3, -0.4, -1], lean: 0, twist: 0, flash: 0,
      speed: type === 'cavalry' ? d.speed : d.speed * rand(0.95, 1.07), stun: 0, px: 0, pz: 0, down: 0, atk: false, atkT: 0, struck: false, swing: Math.random() < 0.35, lane: x, offset: rand(0.4, 0.95),
      pass: type === 'peasant' && Math.random() < CONFIG.passRatio, passed: false, passDepth: rand(1.5, 8), follow: 0, sq: null, hold: rand(...CONFIG.volley.hold), cool: rand(1, 4), draw: 0, holding: false,
      run: 'charge', runT: 0, hitRun: false, scale: look.scale, tint: look.tint, weapon: look.weapon, var2: look.var2, ...o,
    };
    foes.push(e); alive[type]++; alive.all++; grid.touch(); return e;
  }

  const waveTotal = n => { const { totals: T, add } = CONFIG.waves; return n <= T.length ? T[n - 1] : T[T.length - 1] + (n - T.length) * add; };
  const lateOf = n => clamp((n - 1) / Math.max(1, CONFIG.waves.lateWave - 1), 0, 1);
  const chargeCap = () => { const C = CONFIG.waves, c = lerp(C.charging[0], C.charging[1], W.late); return Math.max(60, Math.round(Math.min(c, isMobile ? C.chargingMobile : 1e9) * gfx.charge)); };

  /** 웨이브 n의 부대 목록: 농민 부대, 방패병이 앞장선 부대, 기병 부대를 섞는다 */
  function planWave(n) {
    const C = CONFIG.waves, total = waveTotal(n), cav = n >= C.cavalryFrom ? Math.round(total * C.cavalryShare) : 0, inf = total - cav, [lo, hi] = C.squadSize, foot = [], horse = [];
    const k = clamp(Math.round(inf / ((lo + hi) / 2)), Math.ceil(inf / hi), Math.max(1, Math.floor(inf / lo))), size = Array.from({ length: k }, (_, i) => Math.floor(inf * (i + 1) / k) - Math.floor(inf * i / k));
    for (let i = 0; i + 1 < k; i += 2) { const d = Math.floor(rand(0, 1 + Math.min(hi - size[i], size[i + 1] - lo))); if (d > 0) { size[i] += d; size[i + 1] -= d; } }
    let sAcc = 0.6, aAcc = 0.5;
    for (const m of size) {
      const led = n >= C.shieldFrom && (sAcc += C.shieldShare) >= 1; if (led) sAcc -= 1; const bow = n >= C.archerFrom && (aAcc += C.archerShare) >= 1; if (bow) aAcc -= 1;
      const rows = Math.max(C.squadRows, Math.round(Math.sqrt(m / 2.2))), cols = Math.ceil(m / rows), men = [];
      for (let i = 0; i < m; i++) { const r = i / cols | 0, last = r === rows - 1 || i >= m - cols; men.push({ type: led && r < C.shieldRows ? 'shield' : bow && last ? 'archer' : 'peasant', r, c: i % cols }); }
      foot.push({ kind: led ? 'shield' : 'peasant', men, rows, cols });
    }
    for (let left = cav; left > 0;) { const m = Math.min(C.cavalrySquad, left); left -= m; const cols = 3, men = Array.from({ length: m }, (_, i) => ({ type: 'cavalry', r: i / cols | 0, c: i % cols })); horse.push({ kind: 'cavalry', men, rows: Math.ceil(m / cols), cols }); }
    const plan = []; for (let i = 0, h = 0; i < foot.length; i++) { plan.push(foot[i]); while (h < horse.length && (h + 0.6) / horse.length <= (i + 1) / foot.length) plan.push(horse[h++]); if (i === foot.length - 1) plan.push(...horse.slice(h)); }
    plan.forEach((s, i) => { // 중앙, 왼쪽 앞, 오른쪽 앞에서 번갈아
      s.lane = i % C.lanes.length; const cg = s.kind === 'cavalry' ? 3.4 : CONFIG.reserve.colGap, rg = s.kind === 'cavalry' ? 4.6 : CONFIG.reserve.rowGap;
      s.men.forEach(m => { const inRow = Math.min(s.cols, s.men.length - m.r * s.cols); m.dx = (m.c - (inRow - 1) / 2) * cg + rand(-0.25, 0.25); m.dz = -m.r * rg + rand(-0.25, 0.25); m.look = lookOf(m.type); }); s.depth = s.rows * rg;
    });
    return plan;
  }
  const frontZ = -HALF_D - CONFIG.reserve.distance;
  /** 다음 군대를 지평선에 모은다 */
  function assemble(n, instant) { W.plan = planWave(n); W.idx = 0; W.res.length = 0; W.total = W.unsent = waveTotal(n); W.nextN = n; fillReserve(instant); }
  /** 돌격한 만큼 뒤에서 채운다 (보이는 인원은 최대 300명) */
  function fillReserve(instant) {
    let seen = 0; for (const s of W.res) seen += s.men.length;
    while (W.idx < W.plan.length && seen + W.plan[W.idx].men.length <= CONFIG.reserve.max) { const s = W.plan[W.idx++]; s.fresh = true; W.res.push(s); seen += s.men.length; }
    const depth = CONFIG.waves.lanes.map(() => [frontZ, 0]);
    for (const s of W.res) { const d = depth[s.lane], x = CONFIG.waves.lanes[s.lane]; s.tx = d[1] % 2 ? x + (x < 0 ? -28 : 28) : x; s.tz = d[0]; s.rank = d[1]++; d[0] -= s.depth + 3; if (s.fresh) { s.fresh = false; s.x = s.tx; s.z = s.tz - (instant ? 0 : 34); s.walk = 0; } }
  }
  function stepReserve(dt) {
    for (const s of W.res) { const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), m = Math.min(d, CONFIG.reserve.walk * (d > 25 ? 1.8 : 1) * dt); if (d > 1e-3) { s.x += dx / d * m; s.z += dz / d * m; } s.walk += ((d > 0.3 ? 1 : 0) - s.walk) * Math.min(1, dt * 4); }
  }
  function launch(s) {
    W.res.splice(W.res.indexOf(s), 1); W.unsent -= s.men.length; W.launched++; const sq = { near: 1e9, shields: 0 };
    for (const m of s.men) spawnFoe(m.type, s.x + m.dx, s.z + m.dz, { look: m.look, sq, follow: s.kind === 'shield' && m.type === 'peasant' ? m.r : 0 });
    for (let i = 0; i < 16; i++) dust.add('tan', s.x + rand(-12, 12), 0.6, s.z + rand(-10, 3), rand(-1, 1), rand(0.4, 1.4), rand(1, 4), rand(1.6, 2.8), 1.5, 5.5, 0.34);
    G.lastLaunch = { kind: s.kind, n: s.men.length, lane: s.lane, t: G.time }; snd.play('horn'); snd.play('roar');
  }
  /** 부대 간격, 동시 돌격 인원, 4개 부대마다 쉬는 시간을 지키며 돌격시킨다 */
  function dispatch(dt) {
    const C = CONFIG.waves; if ((W.gapT -= dt) > 0) return; const ready = s => s && s.rank === 0 && Math.abs(s.z - s.tz) < 1.5 && Math.abs(s.x - s.tx) < 1.5, cap = chargeCap(), fits = s => alive.all + s.men.length <= cap || alive.all === 0;
    const a = W.res[0]; if (!ready(a) || !fits(a)) return; const b = W.late >= C.doubleFrom ? W.res[1] : null, was = Math.floor(W.launched / C.pauseEvery), two = ready(b) && b.lane !== a.lane && alive.all + a.men.length + b.men.length <= cap;
    launch(a); if (two) launch(b); fillReserve(); W.gapT = lerp(C.squadGap[0], C.squadGap[1], W.late) + (Math.floor(W.launched / C.pauseEvery) > was ? C.pause : 0);
  }
  function startWave() {
    W.n++; W.phase = 'fight'; W.late = lateOf(W.n); if (W.nextN !== W.n) assemble(W.n, true); W.gapT = 0.4; W.launched = 0; W.volleyT = 4;
    const C = CONFIG.waves, news = W.n === C.shieldFrom ? '방패병이 앞장섭니다' : W.n === C.archerFrom ? '궁수 등장: 빨간 원을 피하세요' : W.n === C.cavalryFrom ? '기병 등장' : '';
    banner(`웨이브 ${W.n}`, `적 ${num(W.total)}명${news ? ' · ' + news : ''}`, 2.6);
  }

  /* =========================== 발 동작 ===========================
     땅을 디딘 발은 이동 속도와 똑같은 빠르기로 뒤로 물러나므로 바닥에서 미끄러지지 않는다.
     phase(0~1)의 앞부분(sf)은 디딤, 나머지는 발을 들어 앞으로 보내는 구간이다. */
  const LEG_A = 0.41, LEG_B = 0.41, FRONT = 0.42; // FRONT = 몸보다 앞에 딛는 비율
  function strideOf(v, out) { const k = Math.min(1, v / 7); out.sf = lerp(0.6, 0.2, k ** 0.27); out.reach = lerp(0.38, 0.62, k ** 0.7); return out; }
  const stepAmp = v => smooth(0.05, 0.9, v);
  /** 실제로 움직인 속도 v에 맞춰 걸음을 진행 */
  function advanceGait(phase, v, dt, st, scale = 1) { strideOf(v / scale, st); return (phase + v / scale * dt * st.sf / (st.reach * Math.max(0.25, stepAmp(v / scale)))) % 1; }
  const _ft = { o: 0, y: 0, toe: 0 }, _ik = { th: 0, kn: 0 };
  function footAt(p, st, amp, lift) {
    p -= Math.floor(p); const { sf, reach } = st;
    if (p < sf) { const u = p / sf, r = Math.max(0, (u - 0.6) / 0.4); _ft.o = reach * (FRONT - u) * amp; _ft.y = 0.07 * r * r * amp; _ft.toe = 0.5 * r * r * amp; } // 끝에서는 뒤꿈치부터 들림
    else {
      const u = (p - sf) / (1 - sf), u2 = u * u, u3 = u2 * u, m = -reach * Math.min(1.1, (1 - sf) / sf);
      _ft.o = (FRONT - 1 + 3 * u2 - 2 * u3) * reach * amp + (2 * u3 - 3 * u2 + u) * m * amp; _ft.y = (lift * Math.sin(Math.PI * u ** 0.85) + 0.07 * (1 - u) ** 2) * amp; _ft.toe = (0.5 * (1 - u) + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)) - 0.2 * u) * amp;
    }
    return _ft;
  }
  /** 발목이 엉덩이에서 앞으로 z, 아래로 y만큼 떨어지도록 허벅지와 무릎 각도를 구한다 */
  function legIK(z, y, a = LEG_A, b = LEG_B) {
    const d = clamp(Math.hypot(z, y), 0.2, a + b - 0.002), t = Math.atan2(-z, y);
    _ik.th = t - Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); _ik.kn = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); return _ik;
  }
  /** 걸음에 맞춘 엉덩이 높이 변화 */
  function hipSink(p, st, amp, k) { const bob = lerp(0.01, 0.02, k) * amp, h = st.reach * FRONT; return -lerp(0.012, LEG_A + LEG_B - Math.sqrt(0.812 * 0.812 - h * h) + bob * 0.4, amp) - bob * Math.cos(2 * TAU * (p - st.sf / 2)); }

  /* =========================== 적 =========================== */
  function killFoe(e, dx, dz, force, bomb = false, up = 0) {
    const i = foes.indexOf(e); if (i < 0) return; foes[i] = foes[foes.length - 1]; foes.pop(); grid.touch();
    e.alive = false; alive[e.type]--; alive.all--; e.t = 0; e.atk = false; e.fx = dx; e.fz = dz; e.landed = false; e.spin = rand(-0.5, 0.5); e.fallMax = rand(1.44, 1.56); e.px = dx * force; e.pz = dz * force; e.y = 0; e.fallT = CONFIG.corpse.fall; e.air = false;
    const horse = e.type === 'cavalry'; if (horse) { const [sx, sz] = fwd(e.yaw); e.roll = Math.sign(dx * sz - dz * sx) || 1; if (!bomb) { e.px = e.vx * 0.75; e.pz = e.vz * 0.75; } }
    if (up > 0) { e.air = true; e.vy = up; e.c = (horse ? 1.2 : 0.92) * e.scale; e.lie = horse ? 0.48 : 0.2; e.fallT = (up + Math.sqrt(up * up + 2 * 15 * (e.c - e.lie))) / 15; if (!horse && Math.random() < 0.35) e.fallMax += TAU; }
    dead.push(e); if (dead.length > CONFIG.corpse.max) dead.splice(0, dead.length - CONFIG.corpse.max);
    G.kills++; G.killPop = 1; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 2;
    if (!bomb) {
      snd.play('thud'); dust.burst('tan', e.x, horse ? 1.4 : 1.1, e.z, horse ? 9 : 4, 2.2, 0.35, 1.5, 0.6, 0.55, dx * 3, dz * 3);
      if (P.nades < CONFIG.grenade.max && ++P.charge >= CONFIG.grenade.killsPerCharge) { P.charge = 0; P.nades++; snd.play('charge'); } // 폭탄으로 쓰러뜨린 적은 세지 않음
    }
  }
  /** 쓰러진 적: 넘어지고 → 누워 있다가 → 땅속으로 (움직임 계산은 가볍게) */
  function stepDead(dt) {
    const C = CONFIG.corpse;
    for (let i = dead.length - 1; i >= 0; i--) {
      const e = dead[i], horse = e.type === 'cavalry'; e.t += dt; e.x += e.px * dt; e.z += e.pz * dt; e.flash = Math.max(0, e.flash - dt * 9);
      if (e.air) { e.y += e.vy * dt; e.vy -= 15 * dt; if (e.t >= e.fallT) { e.air = false; e.y = e.lie - e.c; e.px *= 0.35; e.pz *= 0.35; e.thrown = true; } } else { const dr = Math.exp(-dt * 5); e.px *= dr; e.pz *= dr; }
      if (!e.landed && e.t > e.fallT * (e.air || e.thrown ? 0.98 : 0.72)) { e.landed = true; dust.burst('tan', e.x + (e.thrown ? 0 : e.fx * 0.9), 0.2, e.z + (e.thrown ? 0 : e.fz * 0.9), horse ? 10 : 3, 2.4, 0.5, 2.1, 0.9, 0.42); }
      if (e.t > e.fallT + C.gone) { dead.splice(i, 1); }
    }
  }
  const DOWN = { fall: 0.5, lie: 0.75, rise: 0.8 }, downTotal = DOWN.fall + DOWN.lie + DOWN.rise;
  function knockDown(e, dx, dz, f) { e.down = downTotal; e.fx = dx; e.fz = dz; e.px = dx * f; e.pz = dz * f; e.atk = false; e.draw = 0; e.stun = 0; e.vx = e.vz = 0; e.spin = 0; e.fallMax = 1.5; if (e.type === 'cavalry') { const [sx, sz] = fwd(e.yaw); e.roll = Math.sign(dx * sz - dz * sx) || 1; e.run = 'over'; e.runT = 1.4; e.ox = dx; e.oz = dz; } }

  let tick = 0;
  const FAR_AI = 40;   // 이보다 먼 적은 세 번에 한 번만 판단하고, 그 사이에는 가던 방향으로만 움직인다
  function stepFoes(dt) {
    tick++; let attackers = 0; const playing = G.state === 'play', few = W.unsent + alive.all - alive.archer < 10;
    for (const e of foes) { if (e.sq) e.sq.near = 1e9; if (e.atk) attackers++; }
    for (const e of foes) if (e.sh > 0 && e.sq && e.down <= 0) e.sq.near = Math.min(e.sq.near, Math.hypot(P.x - e.x, P.z - e.z));
    for (const e of foes) {
      const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 0.01, horse = e.type === 'cavalry', dr = Math.exp(-dt * 3.4); e.dist = d; e.flash = Math.max(0, e.flash - dt * 9);
      if (e.down > 0) { e.down -= dt; e.x += e.px * dt; e.z += e.pz * dt; e.px *= dr; e.pz *= dr; continue; }   // 폭발에 넘어졌다가 다시 일어나는 중
      const far = d > FAR_AI && e.stun <= 0; e.lazy = far && (tick + e.id) % 3 !== 0;
      if (e.lazy) { e.x += e.vx * dt; e.z += e.vz * dt; walk(e, Math.hypot(e.vx, e.vz), dt); continue; }
      const h = far ? dt * 3 : dt; let wx = 0, wz = 0, face = null, acc = 7, speed = e.speed * (d > CONFIG.marchDistance && !horse ? CONFIG.marchBoost : 1);
      if (e.stun > 0) { e.stun -= dt; e.atk = false; e.draw = 0; e.x += e.px * dt; e.z += e.pz * dt; e.px *= dr; e.pz *= dr; speed = 0; e.vx = e.vz = 0; }
      else if (!playing) { speed = 0; face = [dx, dz]; }   // 플레이어가 쓰러진 뒤에는 멈춰 서서 환호
      else if (horse) {
        acc = d < 14 ? 1.5 : 3; e.runT += h;
        if (e.run === 'charge') { // 앞에서 그대로 돌진하고, 지나친 뒤에 돌아서 옆이나 뒤로 다시 들어온다
          const ld = Math.min(0.5, d / 26), ex = dx + P.vx * ld + clamp(e.lane - P.x, -30, 30) * e.offset * clamp((d - 18) / 60, 0, 1), ez = dz + P.vz * ld, l = Math.hypot(ex, ez) || 1; wx = ex / l; wz = ez / l;
          if (d < e.d.reach && !e.hitRun) { e.hitRun = true; if (P.trampleCd <= 0 && hurt(e.d.damage, e.x, e.z)) { P.trampleCd = 0.9; P.kx += e.vx * 0.7; P.kz += e.vz * 0.7; } }
          if (e.hitRun || (d < 9 && e.vx * dx + e.vz * dz < 0)) { e.run = 'over'; e.runT = 0; const v = Math.hypot(e.vx, e.vz) || 1; e.ox = e.vx / v; e.oz = e.vz / v; }
        } else { wx = e.ox; wz = e.oz; if (e.runT > 2.4) { e.run = 'charge'; e.runT = 0; e.hitRun = false; e.lane = e.x; } }
      } else {
        let tx = P.x, tz = P.z, stop = e.d.reach * 0.82;
        if (e.type === 'peasant') {
          if (e.pass && !e.passed) { // 옆으로 지나쳐 달린 뒤 되돌아온다
            const side = Math.sign(e.lane - P.x) || 1; tx = Math.abs(e.lane - P.x) < 6 ? P.x + side * 6 : lerp(P.x + side * 6, e.lane, 0.55); tz = P.z + e.passDepth + 4; stop = 0; if (dz < -e.passDepth || d < 3) e.passed = true;
          } else tx += clamp(e.lane - P.x, -40, 40) * e.offset * clamp((d - 9) / 42, 0, 1);
          if (e.follow && d > CONFIG.coverBreak && e.sq.near < 1e8) { const S = CONFIG.enemies.shield.speed * (d > CONFIG.marchDistance ? CONFIG.marchBoost : 1); speed = clamp(S + (d - e.sq.near - e.follow * 2) * 0.9, S * 0.4, speed); }
        } else if (e.type === 'shield') tx += clamp(e.lane - P.x, -36, 36) * 0.85 * clamp((d - 10) / 26, 0, 1);
        else {                     // 궁수: 뒤에서 멈춰 활을 쏘며 조금씩 다가온다
          const hold = few ? 24 : e.hold; tx = clamp(e.lane, P.x - 46, P.x + 46); tz = P.z - hold; e.holding = dz > 0 && Math.abs(dz) < hold + (e.holding ? 8 : 1) && d > 9; if (e.holding) { tx = e.x; tz = e.z; face = [dx, dz]; e.hold = Math.max(24, e.hold - 0.7 * h); }
          if (d < 9) { tx = P.x; tz = P.z; } e.cool -= h; if (e.draw > 0) e.draw -= h;
        }
        const ex = tx - e.x, ez = tz - e.z, l = Math.hypot(ex, ez);
        if (e.atk) {
          e.atkT += dt; speed = 0; face = [dx, dz];
          if (!e.struck && e.atkT >= e.d.windup) { e.struck = true; if (d < e.d.reach + 0.45) hurt(e.d.damage, e.x, e.z); }
          if (e.atkT > e.d.windup + e.d.recover) e.atk = false;
        } else if (d < e.d.reach) { speed = 0; face = [dx, dz]; if (attackers < CONFIG.maxAttackers) { e.atk = true; e.atkT = 0; e.struck = false; attackers++; } }
        else if (l > Math.max(stop, 0.3)) { wx = ex / l; wz = ez / l; } else speed = 0;
      }
      const k = Math.min(1, acc * h); e.vx += (wx * speed - e.vx) * k; e.vz += (wz * speed - e.vz) * k;
      if (horse && speed) { const v = Math.hypot(e.vx, e.vz); if (v > 0.1) { const q = lerp(v, speed, k) / v; e.vx *= q; e.vz *= q; } } // 방향을 틀어도 초속 10m 유지
      e.x += e.vx * dt; e.z += e.vz * dt;
      const v = Math.hypot(e.vx, e.vz), want = face ? Math.atan2(face[0], face[1]) : v > 0.4 ? Math.atan2(e.vx, e.vz) : e.yaw; e.yaw += angDiff(want, e.yaw) * Math.min(1, h * 9);
      walk(e, v, dt); poseArms(e, v, h, playing);
      if (v > 3 && Math.random() < h * (horse ? 8 : far ? 0.35 : 0.6) * dust.scale) dust.add('tan', e.x - e.vx * 0.1, 0.2, e.z - e.vz * 0.1, rand(-0.5, 0.5), rand(0.3, 1), rand(-0.5, 0.5), rand(1, 1.9), 0.5, horse ? 2.9 : far ? 3.2 : 1.9, far ? 0.22 : 0.3);
    }
    separate(dt);
  }
  function walk(e, v, dt) {
    if (e.type === 'cavalry') { e.gallop = lerp(0.28, 0.6, Math.min(1, v / 10)); e.amp = v < 0.4 ? 0 : e.gallop; e.phase = (e.phase + v * dt / (1.08 * e.gallop * e.scale)) % TAU; e.lean = Math.sin(e.phase) * 0.05 * Math.min(1, v / 5); }
    else { e.phase = advanceGait(e.phase, v, dt, e.stride, e.scale); e.v = v; }
  }
  /** 팔과 몸통 동작: [오른 어깨, 오른 팔꿈치, 왼 어깨, 왼 팔꿈치], 몸통 비틀기와 숙임 */
  const ARMS = { peasant: [-0.3, -1.3, -0.55, -0.95], shield: [-0.25, -1.45, 0.1, -0.95], archer: [-0.1, -0.5, -0.35, -0.5], cavalry: [0, 0, 0, 0] };
  const _arm = [0, 0, 0, 0];
  function poseArms(e, v, h, playing) {
    if (e.type === 'cavalry') return; const base = ARMS[e.type], c = Math.cos(e.phase * TAU), a = stepAmp(v), sw = c * a; let tw = sw * 0.16, ln = Math.min(0.24, v * 0.032), fast = 9;
    _arm[0] = base[0] - sw * 0.18; _arm[1] = base[1]; _arm[2] = base[2] + sw * 0.18; _arm[3] = base[3];
    if (!playing) { const b = Math.sin(G.time * 7 + e.id); _arm[0] = -2.5 + b * 0.25; _arm[1] = -0.35; if (e.type !== 'shield') { _arm[2] = -2.4 - b * 0.25; _arm[3] = -0.3; } ln = -0.06; }
    else if (e.type === 'archer' && !e.atk) { if (e.draw > 0) { _arm[2] = -1.95; _arm[3] = -0.05; _arm[0] = -1.55; _arm[1] = e.draw > 0.25 ? -1.5 : -0.9; tw = 0.55 - 1.0; ln = -0.14; } else if (e.holding) { _arm[2] = -1.0; _arm[3] = -0.35; _arm[0] = -0.7; _arm[1] = -0.9; } }
    else if (e.atk) {
      const t = e.atkT, w = e.d.windup, over = e.swing && e.type === 'peasant'; fast = 34;
      if (t < w) { const k = 1 - (1 - t / w) ** 2; _arm[0] = lerp(base[0], over ? -2.6 : 0.8, k); _arm[1] = lerp(base[1], over ? -0.9 : -2.0, k); tw = -0.4 * k; ln = -0.12 * k; if (e.type !== 'shield') { _arm[2] = lerp(base[2], over ? -2.3 : -0.35, k); _arm[3] = lerp(base[3], over ? -0.7 : -1.3, k); } }
      else { const k = clamp((t - w) / 0.1, 0, 1), b = clamp((t - w - 0.22) / 0.55, 0, 1), s = k * (1 - b); _arm[0] = lerp(base[0], over ? -0.75 : -1.05, s); _arm[1] = lerp(base[1], over ? -0.5 : -0.15, s); tw = 0.5 * s; ln = 0.3 * s; if (e.type !== 'shield') { _arm[2] = lerp(base[2], -1.2, s); _arm[3] = lerp(base[3], -0.35, s); } }
    } else if (e.type !== 'archer' && e.dist < 13 && e.weapon !== 3) { _arm[0] += 0.4; _arm[1] = -1.5; }   // 가까워지면 무기를 앞으로 겨눔
    if (e.stun > 0) { _arm[0] = -1.6; _arm[1] = -0.6; if (e.type !== 'shield') { _arm[2] = -1.5; _arm[3] = -0.5; } ln = -0.3; tw = Math.sin(e.stun * 14) * 0.2; }
    const k = Math.min(1, h * fast), A = e.arm; for (let i = 0; i < 4; i++) A[i] += (_arm[i] - A[i]) * k; e.twist += (tw - e.twist) * Math.min(1, h * (e.atk ? 26 : 12)); e.lean += (ln - e.lean) * Math.min(1, h * 10);
  }
  // 서로 겹치지 않게 밀어내기 (격자에서 가까운 적만)
  let _a = null, _ai = 0, _af = 0;
  const pushPair = (b, j) => {
    if (j <= _ai || b.down > 0) return; const a = _a, r = a.d.radius + b.d.radius + 0.1, dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz; if (q >= r * r || q < 1e-6) return;
    const d = Math.sqrt(q), o = (r - d) / d * 0.5, ah = a.type === 'cavalry', bh = b.type === 'cavalry', wa = ah && !bh ? 0.1 : bh && !ah ? 0.9 : 0.5, f = _af * 2 * o; a.x -= dx * f * wa; a.z -= dz * f * wa; b.x += dx * f * (1 - wa); b.z += dz * f * (1 - wa);
  };
  function separate(dt) {
    grid.build();
    for (let i = 0; i < foes.length; i++) { const a = foes[i]; if (a.down > 0 || a.lazy) continue; _a = a; _ai = i; _af = Math.min(1, dt * 14 * (a.dist > FAR_AI ? 3 : 1)); grid.near(a.x, a.z, a.d.radius + 1.05, pushPair); }
    if (G.state === 'play' && P.dodge <= 0) grid.near(P.x, P.z, 1.6, a => { if (a.type === 'cavalry' || a.down > 0) return; const dx = a.x - P.x, dz = a.z - P.z, r = a.d.radius + 0.5, q = dx * dx + dz * dz; if (q < r * r && q > 1e-6) { const d = Math.sqrt(q), o = (r - d) / d; a.x += dx * o * 0.7; a.z += dz * o * 0.7; P.x -= dx * o * 0.3; P.z -= dz * o * 0.3; } });
    grid.touch();
  }

  /* ---------- 화살비 ---------- */
  function stepVolleys(dt) {
    const V = CONFIG.volley; W.volleyT -= dt;
    if (G.state === 'play' && W.volleyT <= 0) {
      const bows = foes.filter(e => e.type === 'archer' && e.holding && !e.atk && e.stun <= 0 && e.down <= 0);
      if (bows.length) {
        const lx = HALF_W - V.radius, lz = HALF_D - V.radius, want = Math.min(V.max, 1 + (Math.random() * Math.min(V.max, W.n - CONFIG.waves.archerFrom + 1) | 0)), spots = [], lead = rand(0, V.warn * 0.55);
        const put = (x, z) => { x = clamp(x, -lx, lx); z = clamp(z, -lz, lz); if (spots.every(s => Math.hypot(s[0] - x, s[1] - z) >= V.radius * 2 + 0.2)) spots.push([x, z]); };
        put(P.x + P.vx * lead + rand(-1.5, 1.5), P.z + P.vz * lead + rand(-1.5, 1.5)); for (let i = 0; i < 40 && spots.length < want; i++) { const a = rand(TAU), r = rand(V.radius * 2.1, V.radius * 4.6); put(spots[0][0] + Math.cos(a) * r, spots[0][1] + Math.sin(a) * r); }
        for (const [x, z] of spots) {
          const mark = marks.find(m => !m.on); if (!mark) break; mark.on = true; mark.m.visible = true; mark.m.position.set(x, 0.04, z); mark.m.scale.setScalar(V.radius); volleys.push({ x, z, t: 0, mark, done: false });
          for (let i = 0; i < 16; i++) { const e = bows[i % bows.length], a = rand(TAU), r = Math.sqrt(Math.random()) * V.radius * 0.95; e.draw = 0.7; arrows.add(e.x + rand(-0.5, 0.5), 1.8, e.z, x + Math.cos(a) * r, z + Math.sin(a) * r, V.warn - 0.45, Math.hypot(x - e.x, z - e.z) * 0.26, 0.45 + rand(-0.1, 0.12)); }
        }
        W.volleyT = V.interval + rand(0, 3); snd.play('volley');
      } else W.volleyT = 0.4;
    }
    for (let i = volleys.length - 1; i >= 0; i--) {
      const v = volleys[i]; v.t += dt; const k = v.t / V.warn; v.mark.u.uK.value = Math.min(1, k); v.mark.u.uA.value = k < 1 ? 1 : Math.max(0, 1 - (v.t - V.warn) * 3);
      if (k >= 1 && !v.done) { v.done = true; snd.play('hits'); if (Math.hypot(P.x - v.x, P.z - v.z) < V.radius) hurt(V.damage, v.x, v.z - 6); }
      if (v.t > V.warn + 0.35) { v.mark.on = v.mark.m.visible = false; volleys.splice(i, 1); }
    }
  }

  /* =========================== 플레이어 =========================== */
  function hurt(dmg, sx, sz) {
    if (G.state !== 'play' || P.dodge > 0) return false;
    P.hp = Math.max(0, P.hp - dmg); G.hurtT = 1; shake(0.22 + dmg * 0.018); snd.play('hurt'); damageMarks.push({ x: sx, z: sz, t: 0 }); if (damageMarks.length > 6) damageMarks.shift();
    dust.burst('pale', P.x, 1.1, P.z, 4, 1.8, 0.25, 0.9, 0.45, 0.6);
    if (P.hp <= 0) { G.state = 'dead'; G.overT = 0; P.deadT = 0; input.fire = false; snd.play('over'); }
    return true;
  }
  function doMode() { if (!canAct() || P.sw > 0) return; P.mode = P.mode === 'auto' ? 'semi' : 'auto'; P.sw = CONFIG.rifle.switchTime; P.spread = P.spreadFrom = CONFIG.rifle[P.mode].spreadMin; P.fireCd = 0; snd.play('mode'); }
  function moveInput() {
    const K = input.keys; let x = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) + input.jx, z = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) + input.jz;
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const [fx, fz] = fwd(P.yaw); return [fx * z - fz * x, fz * z + fx * x, Math.min(1, l)];
  }
  function doDodge() {
    if (!canAct() || P.dodge > 0 || P.dodgeCd > 0) return; let [x, z, l] = moveInput(); if (l < 0.15) { const f = fwd(P.yaw); x = -f[0]; z = -f[1]; } const n = Math.hypot(x, z) || 1;
    P.ddx = x / n; P.ddz = z / n; P.dodge = CONFIG.player.dodgeTime; P.dodgeCd = CONFIG.player.dodgeCooldown; snd.play('dodge'); dust.burst('tan', P.x, 0.2, P.z, 6, 1.6, 0.4, 1.5, 0.6, 0.5);
  }
  function doShove() {
    if (!canAct() || P.shoveCd > 0 || P.dodge > 0) return; const C = CONFIG.player; P.shoveCd = C.shoveCooldown; P.shoveAnim = 0.35; snd.play('shove'); shake(0.35); waves.fire(P.x, P.z, C.shoveRadius * 1.15);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; dust.add('tan', P.x + Math.cos(a), 0.3, P.z + Math.sin(a), Math.cos(a) * 9, rand(0.4, 1.4), Math.sin(a) * 9, 0.7, 0.5, 1.9, 0.5); }
    grid.near(P.x, P.z, C.shoveRadius, e => { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 0.1; if (d > C.shoveRadius || e.down > 0) return; const f = C.shovePush * (1.25 - 0.55 * d / C.shoveRadius) * (e.type === 'cavalry' ? 0.6 : 1); e.px = dx / d * f; e.pz = dz / d * f; e.stun = C.shoveStun; e.atk = false; e.flash = 0.5; if (e.type === 'cavalry') { e.run = 'over'; e.runT = 0; e.ox = dx / d; e.oz = dz / d; } });
  }

  const cam = { pos: new THREE.Vector3(), dir: new THREE.Vector3() };
  function camPose() {
    const C = CONFIG.camera, y = P.yaw, p = P.pitch, cp = Math.cos(p), port = camera.aspect < 0.9 ? 1.25 : 1;
    cam.dir.set(Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp);
    cam.pos.set(P.x - Math.cos(y) * C.shoulder / port, C.pivot + C.rise, P.z + Math.sin(y) * C.shoulder / port).addScaledVector(cam.dir, -C.distance * port); cam.pos.y = Math.max(0.6, cam.pos.y); return cam;
  }
  /** 직선과 적(세로 원기둥)의 만나는 거리. 없으면 -1 */
  function rayFoe(o, d, e, grow = 0) {
    const r = e.d.radius + grow, H = e.down > 0 ? 0.6 : e.d.height, a = d.x * d.x + d.z * d.z, ox = o.x - e.x, oz = o.z - e.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, D = b * b - a * c; if (D < 0 || a < 1e-9) return -1;
    const q = Math.sqrt(D); let t = (-b - q) / a; const t1 = (-b + q) / a; if (t1 < 0) return -1; t = Math.max(t, 0); const y = o.y + d.y * t; if (y < -0.1) return -1; if (y > H) { if (d.y >= 0) return -1; const ty = (H - o.y) / d.y; if (ty > t1) return -1; t = ty; } return t;
  }
  /** 총알 판정 폭: 반자동은 넓게, 방패를 든 적은 뒤의 적을 노릴 틈이 있도록 좁게 */
  const widthOf = e => { const w = CONFIG.rifle[P.mode].hitWidth; return e.sh > 0 ? Math.min(0.12, w) : w; };
  const _aim = new THREE.Vector3(), _spot = new THREE.Vector3();
  /** 조준점이 가리키는 곳. _spot은 실제 지점(유탄), _aim은 총알용으로 가슴 높이보다 낮지 않게 맞춘 지점 */
  function aimPoint() {
    camPose(); const [fx, fz] = fwd(P.yaw); let best = CONFIG.rifle.range, foe = null; if (cam.dir.y < -0.001) best = Math.min(best, cam.pos.y / -cam.dir.y);
    grid.ray(cam.pos.x, cam.pos.z, cam.dir.x, cam.dir.z, best, e => { if ((e.x - P.x) * fx + (e.z - P.z) * fz < 0.4) return; const t = rayFoe(cam.pos, cam.dir, e, widthOf(e)); if (t > 0 && t < best) { best = t; foe = e; } });
    _spot.copy(cam.pos).addScaledVector(cam.dir, best); if ((_spot.x - P.x) * fx + (_spot.z - P.z) * fz < 2.5) _spot.set(P.x + fx * 6, Math.max(0, Math.min(_spot.y, 1.05)), P.z + fz * 6);
    _aim.copy(_spot); if (_aim.y < 1.05) _aim.y = 1.05; return foe;
  }

  /* ---------- 소총 ---------- */
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _mz = new THREE.Vector3();
  function shoot() {
    const R = CONFIG.rifle[P.mode], semi = P.mode === 'semi'; P.fireCd += 1 / R.rate; aimPoint();
    _o.set(P.x, 1.42, P.z); _d.subVectors(_aim, _o).normalize();
    const sp = P.spread * DEG * Math.sqrt(Math.random()), th = rand(TAU), yw = Math.atan2(_d.x, _d.z) + Math.cos(th) * sp, pt = Math.asin(_d.y) + Math.sin(th) * sp * 0.45; _d.set(Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt));
    let end = CONFIG.rifle.range; if (_d.y < -1e-4) end = Math.min(end, _o.y / -_d.y);
    const hits = []; grid.ray(_o.x, _o.z, _d.x, _d.z, end, e => { const t = rayFoe(_o, _d, e, widthOf(e)); if (t >= 0 && t < end) hits.push([t, e]); }); hits.sort((a, b) => a[0] - b[0]);
    let pen = R.penetration, killed = 0, hit = 0; const hl = Math.hypot(_d.x, _d.z), hx = _d.x / hl, hz = _d.z / hl;
    for (const [t, e] of hits) {
      if (t > R.strongRange) pen = Math.min(pen, R.farPenetration);
      const x = _o.x + _d.x * t, y = _o.y + _d.y * t, z = _o.z + _d.z * t; hit++;
      if (e.sh > 0 && e.down <= 0) { // 방패: 정면이면 총알을 막고 내구도가 깎인다. 옆이나 뒤에서 맞으면 방패와 상관없다.
        const [ex, ez] = fwd(e.yaw);
        if (-(ex * hx + ez * hz) > 0.3) {
          e.sh = Math.max(0, e.sh - R.shieldDamage); e.flash = 0.35; e.x += hx * 0.1; e.z += hz * 0.1; dust.sparks(x, y, z, 7); snd.play('clang'); pen = 0; end = t;
          if (e.sh <= 0) { snd.play('crack'); e.stun = 0.35; e.px = hx * 2; e.pz = hz * 2; for (let i = 0; i < 9; i++) chips.add(i % 3 ? 'red' : i % 2 ? 'steel' : 'wood', x + rand(-0.2, 0.2), y + rand(-0.3, 0.3), z, rand(-3, 3) - hx * 2, rand(2, 5), rand(-3, 3) - hz * 2, rand(0.1, 0.24), rand(0.12, 0.3), 0.04); }
          break;
        }
      }
      const r = pierce(pen, e.d.cost, e.acc); pen = r.pen; e.acc = r.acc; e.flash = r.kill ? 0.3 : 0.7;
      if (r.kill) { killFoe(e, hx, hz, rand(4.5, 7) * (semi ? 1.35 : 1)); killed++; } else { e.x += hx * 0.3; e.z += hz * 0.3; dust.sparks(x, y, z, 3); dust.burst('pale', x, y, z, 3, 1.6, 0.2, 0.8, 0.4, 0.6); }
      if (pen <= 0) { end = t; break; }
    }
    if (pen > 0 && _o.y + _d.y * end < 0.1 && end < 140) { dust.burst('tan', _o.x + _d.x * end, 0.15, _o.z + _d.z * end, 3, 1.4, 0.3, 1.2, 0.7, 0.5); dust.add('tan', _o.x + _d.x * end, 0.2, _o.z + _d.z * end, 0, 3.2, 0, 0.5, 0.25, 0.8, 0.6, 6); }
    if (hit) { G.hitT = 1; G.hitKill = killed; }
    // 연출
    hero.aim.updateWorldMatrix(true, true); hero.muzzle.getWorldPosition(_mz); tracers.add(_mz, _v3.copy(_o).addScaledVector(_d, Math.max(end, 2)), semi);
    hero.flash.position.copy(hero.muzzle.position); hero.flash.visible = true; hero.flash.rotation.z = rand(TAU); hero.flash.scale.setScalar(rand(0.8, 1.15) * (semi ? 1.5 : 1)); G.flashT = 0.04;
    if (U.uFlashR.value > 0.05 || U.uFlash.value.w < 1.5) { U.uFlashR.value = 0.09; U.uFlash.value.set(_mz.x, _mz.y, _mz.z, semi ? 4 : 2.2); G.flashDecay = 26; }
    if (Math.random() < 0.5) dust.add('smoke', _mz.x, _mz.y, _mz.z, hx * 2 + rand(-0.4, 0.4), 0.6, hz * 2 + rand(-0.4, 0.4), 0.5, 0.15, 0.8, 0.25);
    hero.port.getWorldPosition(_v); const f = fwd(P.yaw); chips.add('brass', _v.x, _v.y, _v.z, -f[1] * rand(2, 3.4) + P.vx, rand(2, 3.2), f[0] * rand(2, 3.4) + P.vz, 0.022, 0.022, 0.06, 0.8);
    P.kick = Math.max(P.kick, semi ? 1 : 0.7); P.pitch = clamp(P.pitch + R.recoil * DEG, CONFIG.camera.pitchMin * DEG, CONFIG.camera.pitchMax * DEG); P.recoil += R.recoil * DEG; P.yaw += rand(-0.5, 0.5) * R.recoil * DEG;
    P.spread = P.spreadFrom = Math.min(R.spreadMax, P.spread + R.spreadPerShot); P.lastFire = 0; shake(R.shake * (G.trauma > 0.35 ? 0.3 : 1)); snd.play(P.mode);
  }

  /* ---------- 유탄발사기 ---------- */
  const nadeMesh = crowdMesh([loft([[0, 0.03, 0.03], [0.55, 0.052, 0.052], [0.8, 0.045, 0.045], [1, 0.012, 0.012]], '#c9a13a', { n: 7, a: [0, 0, -0.1], b: [0, 0, 0.12] })], 8);
  function doNade() {
    if (!canAct() || P.nadeCd > 0 || P.dodge > 0) return; const C = CONFIG.grenade;
    if (P.nades <= 0) { G.nadeNo = 0.5; P.nadeCd = 0.25; snd.play('empty'); return; }
    P.nades--; P.nadeCd = C.cooldown; aimPoint(); const [fx, fz] = fwd(P.yaw), x = P.x - fz * 0.105 + fx * 0.8, y = 1.32, z = P.z + fx * 0.105 + fz * 0.8;
    // 조준한 곳에 떨어지는 낮은 포물선의 발사각
    const dx = _spot.x - x, dz = _spot.z - z, D = Math.max(0.5, Math.hypot(dx, dz)), dy = _spot.y - y, v2 = C.speed ** 2, q = v2 * v2 - C.gravity * (C.gravity * D * D + 2 * dy * v2), a = q > 0 ? Math.atan((v2 - Math.sqrt(q)) / (C.gravity * D)) : Math.PI / 4, h = Math.cos(a) * C.speed;
    nades.push({ x, y, z, vx: dx / D * h, vy: Math.sin(a) * C.speed, vz: dz / D * h, t: 0, puff: 0 }); if (nades.length > 8) nades.shift();
    hero.aim.updateWorldMatrix(true, true); hero.tube.getWorldPosition(_mz); hero.flash.position.copy(hero.tube.position); hero.flash.visible = true; hero.flash.scale.setScalar(1.5); G.flashT = 0.06; U.uFlashR.value = 0.09; U.uFlash.value.set(_mz.x, _mz.y, _mz.z, 5); G.flashDecay = 20;
    for (let i = 0; i < 9; i++) dust.add('smoke', _mz.x, _mz.y, _mz.z, dx / D * rand(1, 7) + rand(-0.8, 0.8), rand(0, 1), dz / D * rand(1, 7) + rand(-0.8, 0.8), rand(0.5, 1), 0.25, 1.3, 0.34);
    P.kick = 2.4; P.pitch = clamp(P.pitch + 1.9 * DEG, CONFIG.camera.pitchMin * DEG, CONFIG.camera.pitchMax * DEG); P.recoil += 1.9 * DEG; shake(0.42); snd.play('launch');
  }
  function stepNades(dt) {
    const C = CONFIG.grenade;
    for (let i = nades.length - 1; i >= 0; i--) {
      const b = nades[i], n = Math.ceil(C.speed * dt / 0.4), h = dt / n; let boom = false;
      for (let s = 0; s < n && !boom; s++) {
        b.vy -= C.gravity * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.t += h; if (b.y <= 0.08) { b.y = 0.08; boom = true; break; }
        if (b.y < 2.8) grid.near(b.x, b.z, 1.1, e => { if (!boom && b.y < (e.down > 0 ? 0.6 : e.d.height) + 0.05 && Math.hypot(e.x - b.x, e.z - b.z) < e.d.radius + 0.1) boom = true; });
        if ((b.puff += h) > 0.012) { b.puff = 0; dust.add('smoke', b.x, b.y, b.z, rand(-0.25, 0.25), rand(0, 0.4), rand(-0.25, 0.25), rand(0.5, 0.9), 0.14, 0.75, 0.3); }
      }
      if (boom) { nades.splice(i, 1); explode(b.x, b.y, b.z); } else if (b.t > 7) nades.splice(i, 1);
    }
  }
  function explode(x, y, z) {
    const C = CONFIG.grenade, near = []; grid.touch(); grid.near(x, z, C.knockRadius, e => { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d <= C.knockRadius) near.push([e, d, dx, dz]); }); let n = 0;
    for (const [e, d, dx, dz] of near) {
      const a = d < 0.2 ? rand(TAU) : Math.atan2(dx, dz), ux = Math.sin(a), uz = Math.cos(a);
      if (d <= C.killRadius) { const k = 1 - d / C.killRadius, heavy = e.type === 'cavalry' ? 0.6 : 1; killFoe(e, ux, uz, lerp(4.5, 9.5, k) * rand(0.8, 1.2) * heavy, true, lerp(3, 8.5, k) * rand(0.8, 1.2) * heavy); n++; } else knockDown(e, ux, uz, 5);
    }
    if (near.length) { G.hitT = 1; G.hitKill = 0; } if (n >= C.bigKill) { const el = $('boom'); el.firstElementChild.textContent = `${n}명`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); } G.lastBoom = { n, down: near.length - n };
    // 섬광, 불꽃, 연기, 흙, 충격파, 그을린 자국
    const s = dust.scale, many = c => Math.ceil(c * s), y0 = Math.max(0.5, y); U.uFlashR.value = 0.011; U.uFlash.value.set(x, y0 + 1.2, z, 11); G.flashDecay = 6.5; scorches.add(x, z); waves.fire(x, z, C.knockRadius * 1.1, 0.5, 1.6);
    dust.add('flash', x, y0 + 0.8, z, 0, 0, 0, 0.12, 9, 13, 0.95);
    for (let i = 0; i < many(20); i++) { const a = rand(TAU), v = rand(2, 9); dust.add('fire', x + Math.cos(a) * 0.5, y0 + rand(0, 1), z + Math.sin(a) * 0.5, Math.cos(a) * v, rand(1, 8), Math.sin(a) * v, rand(0.28, 0.6), rand(1.2, 2.2), rand(2.6, 4.4), 0.9); }
    for (let i = 0; i < many(18); i++) { const a = rand(TAU), v = rand(1, 6); dust.add(i % 3 ? 'soot' : 'smoke', x + Math.cos(a) * rand(1.6), y0 + rand(0, 1.4), z + Math.sin(a) * rand(1.6), Math.cos(a) * v, rand(2, 7), Math.sin(a) * v, rand(1.3, 2.7), 1.6, rand(4, 6.5), 0.5); }
    for (let i = 0; i < many(26); i++) { const a = i / many(26) * TAU, v = rand(12, 19); dust.add('tan', x + Math.cos(a), 0.3, z + Math.sin(a), Math.cos(a) * v, rand(0.3, 1.5), Math.sin(a) * v, rand(0.7, 1.2), 0.9, 3.2, 0.45); }
    dust.sparks(x, y0 + 0.6, z, 22); for (let i = 0; i < 20; i++) { const a = rand(TAU), v = rand(3, 10), q = rand(0.05, 0.16); chips.add('dirt', x, 0.3, z, Math.cos(a) * v, rand(5, 12), Math.sin(a) * v, q, q, q, 1.5); }
    shake(0.95 * clamp(1.15 - Math.hypot(P.x - x, P.z - z) / 80, 0.2, 1)); snd.play('boom');
  }

  /** 보이지 않는 경계: 바깥쪽 이동만 막고 경계를 따라가는 이동은 그대로 둔다 (플레이어만) */
  function clampPlayer() {
    if (Math.abs(P.x) > HALF_W) { const s = Math.sign(P.x); P.x = s * HALF_W; if (P.vx * s > 0) P.vx = 0; if (P.kx * s > 0) P.kx = 0; }
    if (Math.abs(P.z) > HALF_D) { const s = Math.sign(P.z); P.z = s * HALF_D; if (P.vz * s > 0) P.vz = 0; if (P.kz * s > 0) P.kz = 0; }
  }
  const pStride = { sf: 0.6, reach: 0.4 };
  function stepPlayer(dt) {
    const C = CONFIG.player, R = CONFIG.rifle[P.mode];
    for (const k of ['dodgeCd', 'shoveCd', 'shoveAnim', 'sw', 'nadeCd', 'trampleCd']) P[k] = Math.max(0, P[k] - dt); P.fireCd -= dt; input.queued = Math.max(0, input.queued - dt); G.comboT -= dt;
    // 탄 퍼짐: 쏘기를 멈추면 spreadRest(0.5초) 안에 원래대로
    P.lastFire += dt; const lo = R.spreadMin; P.spread = lerp(P.spreadFrom, lo, clamp((P.lastFire - 0.1) / (R.spreadRest - 0.1), 0, 1)); if (P.spread < lo) P.spread = P.spreadFrom = lo;
    if ((input.fire || input.queued > 0) && P.sw <= 0 && P.dodge <= 0 && P.fireCd <= 1e-6) { if (P.fireCd < -dt) P.fireCd = 0; input.queued = 0; shoot(); }
    if (P.recoil > 0 && P.lastFire > 0.07) { const r = Math.min(P.recoil, dt * 5 * DEG + P.recoil * dt * 7); P.recoil -= r; P.pitch -= r * 0.85; }
    // 이동
    const [mx, mz, ml] = moveInput(); P.running = ml > 0.1 && P.lastFire > 0.22 && (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.jrun); const sp = P.running ? C.run : C.walk;
    if (P.dodge > 0) { P.dodge -= dt; P.vx = P.ddx * C.dodgeSpeed; P.vz = P.ddz * C.dodgeSpeed; if (P.dodge <= 0) { P.vx *= 0.4; P.vz *= 0.4; } }
    else { const k = Math.min(1, dt * 12); P.vx += (mx * sp - P.vx) * k; P.vz += (mz * sp - P.vz) * k; }
    P.x += (P.vx + P.kx) * dt; P.z += (P.vz + P.kz) * dt; const dr = Math.exp(-dt * 6); P.kx *= dr; P.kz *= dr; clampPlayer();
    if (P.running && P.moving > 4 && Math.random() < dt * 9) dust.add('tan', P.x, 0.1, P.z, rand(-0.4, 0.4), 0.5, rand(-0.4, 0.4), 0.7, 0.3, 1.1, 0.32);
  }

  function step(dt) {
    G.time += dt; const ox = P.x, oz = P.z;
    if (G.state === 'play') {
      stepPlayer(dt);
      if (W.phase === 'rest') { W.t -= dt; if (W.t <= 0) startWave(); }
      else { dispatch(dt); if (alive.all === 0 && W.unsent === 0) { W.phase = 'rest'; W.t = CONFIG.waves.rest; assemble(W.n + 1); banner(`웨이브 ${W.n} 돌파`, '', CONFIG.waves.rest - 0.4, true); snd.play('clear'); } }
    } else if (G.state === 'dead') { G.overT += dt; P.deadT += dt; P.vx = P.vz = 0; if (P.deadT > 1.1) gameOver(); }
    if (G.state !== 'menu') { stepReserve(dt); stepFoes(dt); stepNades(dt); stepVolleys(dt); stepDead(dt); clampPlayer(); }
    // 발걸음은 입력이 아니라 실제로 움직인 거리에 맞춘다 (경계에 막혀 멈추면 발도 멈춤)
    const k = Math.min(1, dt * 18); P.rvx += ((P.x - ox) / dt - P.rvx) * k; P.rvz += ((P.z - oz) / dt - P.rvz) * k; P.moving = Math.min(9, Math.hypot(P.rvx, P.rvz)); P.phase = advanceGait(P.phase, P.moving, dt, pStride);
  }

  /* =========================== 흐름 =========================== */
  function clearAll() {
    foes.length = dead.length = nades.length = damageMarks.length = 0; for (const k in alive) alive[k] = 0; for (const v of volleys) v.mark.on = v.mark.m.visible = false; volleys.length = 0;
    arrows.clear(); dust.clear(); tracers.clear(); chips.clear(); scorches.clear(); grid.touch();
  }
  function menuArmy() { // 시작 화면: 지평선을 채운 대군과 그 앞에 늘어선 병사들
    clearAll(); assemble(4, true); const add = (t, x, z) => { const e = spawnFoe(t, x, z, { yaw: rand(-0.08, 0.08) }); e.arm = ARMS[t].slice(); e.arm[0] += rand(-0.15, 0.15); e.v = 0; e.dist = 0; e.amp = 0; };
    for (let i = 0; i < 40; i++) add('shield', (i % 20 - 9.5) * 2.4 + rand(-0.15, 0.15), -20 - (i / 20 | 0) * 2.2); for (let i = 0; i < 150; i++) add('peasant', (i % 25 - 12) * 2.3 + rand(-0.4, 0.4), -26 - (i / 25 | 0) * 2.4 + rand(-0.4, 0.4));
    for (let i = 0; i < 24; i++) add('archer', (i - 11.5) * 2.5, -43 + rand(-0.4, 0.4)); for (let i = 0; i < 12; i++) add('cavalry', (i % 2 ? 1 : -1) * (30 + (i / 2 | 0) * 3), -22 - rand(4));
  }
  function begin() {
    clearAll();
    Object.assign(P, { x: 0, z: 12, vx: 0, vz: 0, kx: 0, kz: 0, rvx: 0, rvz: 0, hp: CONFIG.player.hp, yaw: Math.PI, pitch: -0.1, legYaw: Math.PI, mode: 'auto', fireCd: 0, spread: CONFIG.rifle.auto.spreadMin, spreadFrom: CONFIG.rifle.auto.spreadMin, recoil: 0, kick: 0, sw: 0, nades: CONFIG.grenade.start, charge: 0, nadeCd: 0, dodge: 0, dodgeCd: 0, shoveCd: 0, shoveAnim: 0, trampleCd: 0, deadT: 0, lastFire: 9, moving: 0, running: false });
    Object.assign(W, { n: 0, phase: 'rest', t: CONFIG.waves.firstDelay, launched: 0, late: 0, gapT: 0 }); assemble(1, true);
    Object.assign(G, { state: 'play', paused: false, kills: 0, combo: 0, comboT: 0, trauma: 0, hurtT: 0, hitT: 0, startBest: G.best }); releaseInput(); $('boom').classList.remove('on');
    $('menu').hidden = $('over').hidden = $('pause').hidden = true; $('hud').hidden = false; document.body.classList.add('playing'); document.activeElement?.blur?.(); snd.start(); lockMouse(); banner('적이 몰려옵니다', '정면 지평선을 주시하세요', 2); calmT = 2;
    if (/Android/.test(navigator.userAgent)) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  }
  function gameOver() {
    G.state = 'over'; document.body.classList.remove('playing'); if (document.pointerLockElement) document.exitPointerLock(); $('hud').hidden = true; $('over').hidden = false; snd.ambience(0, 0, 0);
    const isNew = G.kills > G.startBest; if (G.kills > G.best) G.best = G.kills; store.set('best', G.best);
    $('newBest').hidden = !isNew; $('rKill').textContent = num(G.kills); $('rBest').textContent = num(G.best); $('rWave').textContent = Math.max(1, W.n);
  }
  function pause() { if (G.state !== 'play' || G.paused) return; G.paused = true; G.pausedAt = performance.now(); releaseInput(); document.body.classList.remove('playing'); $('pause').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); snd.ambience(0, 0, 0); }
  function resume() { if (!G.paused) return; G.paused = false; calmT = 1; $('pause').hidden = true; document.body.classList.add('playing'); document.activeElement?.blur?.(); snd.start(); lockMouse(); }
  let bannerT = 0, bannerRest = false, calmT = 2;
  function banner(a, b, t, rest = false) { const el = $('banner'); el.children[0].textContent = a; el.children[1].textContent = b; el.children[1].hidden = !b && !rest; el.classList.add('on'); bannerT = t; bannerRest = rest; }

  /* =========================== 입력 =========================== */
  let wasLocked = false, lockT = 0;
  function lockMouse() { lockT = performance.now(); if (isTouch() || document.pointerLockElement) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* 잠금이 막힌 환경에서는 마우스 움직임만 사용 */ } }
  function releaseInput() { input.keys.clear(); input.fire = false; input.queued = 0; input.jx = input.jz = 0; input.jrun = false; input.dx = input.dy = 0; touches.clear(); joyReset(); document.querySelectorAll('.tb.down').forEach(b => b.classList.remove('down')); }
  document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (!l && wasLocked && G.state === 'play') pause(); wasLocked = l; });
  const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyB', 'KeyF']);
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat) { muteUi(snd.toggle()); return; }
    if (G.state !== 'play') return;
    if (e.code === 'Escape') { // 잠금 해제로 이미 멈춘 직후에 같은 Esc 입력이 또 오면 무시한다
      if (e.repeat) return; if (!G.paused) pause(); else if (performance.now() - G.pausedAt > 400) resume(); return;
    }
    if (G.paused || !GAME_KEYS.has(e.code)) return;
    e.preventDefault(); input.keys.add(e.code); if (e.repeat) return;
    if (e.code === 'Space') doDodge(); else if (e.code === 'KeyB') doMode(); else if (e.code === 'KeyF') doShove();
  });
  addEventListener('keyup', e => input.keys.delete(e.code));
  addEventListener('blur', () => { releaseInput(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  const stage = $('stage');
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => { if (canAct() && !isTouch() && performance.now() - lockT > 120) { input.dx += clamp(e.movementX || 0, -300, 300); input.dy += clamp(e.movementY || 0, -300, 300); } });
  stage.addEventListener('mousedown', e => {
    if (!canAct() || isTouch()) return; if (e.button === 2) { e.preventDefault(); doNade(); return; } if (e.button !== 0) return;
    e.preventDefault(); if (!document.pointerLockElement) lockMouse(); input.fire = true; input.queued = 0.22;
  });
  addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; });

  // 터치: 왼쪽은 이동, 오른쪽은 조준. 사격 버튼은 누른 채 끌어도 조준된다.
  const touches = new Map(), joy = $('joy'), knob = joy.firstElementChild, JR = 52;
  function joyReset() { joy.style.left = joy.style.top = ''; knob.style.transform = ''; joy.classList.remove('run'); }
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { document.body.classList.remove('touch'); return; }
    document.body.classList.add('touch'); if (!canAct()) return; e.preventDefault(); const b = e.target.closest('[data-b]'), act = b?.dataset.b;
    if (act) {
      b.classList.add('down');
      if (act === 'fire') { input.fire = true; input.queued = 0.22; touches.set(e.pointerId, { role: 'aim', fire: true, x: e.clientX, y: e.clientY, b }); }
      else { touches.set(e.pointerId, { role: 'btn', b }); ({ nade: doNade, mode: doMode, shove: doShove, dodge: doDodge, pause })[act](); }
      return;
    }
    if (e.clientX < innerWidth * 0.45) { if ([...touches.values()].some(t => t.role === 'joy')) return; touches.set(e.pointerId, { role: 'joy', x: e.clientX, y: e.clientY }); joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; } else touches.set(e.pointerId, { role: 'aim', x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId); if (!t) return; const k = CONFIG.camera.touch / CONFIG.camera.mouse;
    if (t.role === 'aim') { input.dx += (e.clientX - t.x) * k; input.dy += (e.clientY - t.y) * k; t.x = e.clientX; t.y = e.clientY; }
    else if (t.role === 'joy') { let x = e.clientX - t.x, y = e.clientY - t.y; const l = Math.hypot(x, y), m = Math.min(1, l / JR); if (l > JR) { x *= JR / l; y *= JR / l; } knob.style.transform = `translate(${x}px,${y}px)`; const live = m > 0.16; input.jx = live ? x / JR : 0; input.jz = live ? -y / JR : 0; input.jrun = m > 0.93; joy.classList.toggle('run', input.jrun); }
  });
  const endTouch = e => { const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); t.b?.classList.remove('down'); if (t.fire) input.fire = false; if (t.role === 'joy') { input.jx = input.jz = 0; input.jrun = false; joyReset(); } };
  addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
  for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
  stage.addEventListener('touchmove', e => { if (canAct()) e.preventDefault(); }, { passive: false });

  const muteUi = m => { $('mute').textContent = m ? '소리 켜기' : '소리 끄기'; }; muteUi(snd.muted);
  $('start').onclick = $('again').onclick = $('again2').onclick = begin; $('resume').onclick = resume; $('mute').onclick = () => { snd.start(); muteUi(snd.toggle()); };
  $('sens').value = G.sens; $('sens').oninput = e => { G.sens = +e.target.value; store.set('sens', G.sens); };
  document.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { Q.name = b.dataset.q; Q.eco = 0; calmT = 2; store.set('quality', Q.name); applyGfx(); }; });

  /* =========================== 화면 표시 =========================== */
  $('nades').querySelectorAll('i').forEach(i => i.remove()); for (let i = 0; i < CONFIG.grenade.max; i++) $('nades').prepend(document.createElement('i'));
  const cache = {}, put = (id, v, f) => { if (cache[id] === v) return; cache[id] = v; f($(id), v); }, txt = (el, v) => { el.textContent = v; }, sx = (el, v) => { el.style.transform = `scaleX(${v})`; }, sy = (el, v) => { el.style.transform = `scaleY(${v})`; };
  const q2 = v => Math.round(v * 200) / 200, onOff = (e, v) => e.classList.toggle('on', v);
  function hud(dt) {
    const fight = W.phase === 'fight', left = fight ? alive.all + W.unsent : 0, N = CONFIG.grenade, touch = isTouch();
    put('vWave', Math.max(1, W.n), txt); put('vLeft', fight ? `남은 적 ${num(left)}` : `${Math.max(1, Math.ceil(W.t))}초 후 시작`, txt); put('bLeft', q2(fight ? left / W.total : 0), sx);
    put('vKill', G.kills, (e, v) => txt(e, num(v))); put('vBest', `최고 ${num(Math.max(G.best, G.kills))}`, txt); G.killPop = Math.max(0, (G.killPop || 0) - dt * 7); put('kp', q2(G.killPop), () => { $('vKill').style.transform = `scale(${1 + G.killPop * 0.16})`; });
    put('vHp', Math.ceil(P.hp), txt); put('bHp', q2(P.hp / CONFIG.player.hp), sx); put('hHp', P.hp <= 30, (e, v) => e.classList.toggle('low', v));
    put('mAuto', P.mode === 'auto', onOff); put('mSemi', P.mode === 'semi', onOff);
    put('nades', P.nades, (e, v) => { [...e.querySelectorAll('i')].forEach((i, k) => i.classList.toggle('on', k < v)); }); const full = P.nades >= N.max; put('vCharge', full ? '유탄 가득' : `충전까지 ${N.killsPerCharge - P.charge}명`, txt); put('bCharge', q2(full ? 1 : P.charge / N.killsPerCharge), sx);
    const sc = P.shoveCd / CONFIG.player.shoveCooldown, dc = P.dodgeCd / CONFIG.player.dodgeCooldown;
    if (touch) { put('tShove', q2(sc), (e, v) => sy(e.children[0], v)); put('tDodge', q2(dc), (e, v) => sy(e.children[0], v)); put('tMode', P.mode, e => txt(e.children[1], CONFIG.rifle[P.mode].name)); put('tNade', `${P.nades}|${q2(P.nades ? P.nadeCd / N.cooldown : 0)}`, (e, v) => { const [n, c] = v.split('|'); txt(e.children[2], n); sy(e.children[0], c); e.classList.toggle('none', n === '0'); }); }
    else { put('sShove', q2(sc), (e, v) => { sx(e.children[0], v ? 1 - v : 0); e.classList.toggle('ok', !v); }); put('sDodge', q2(dc), (e, v) => { sx(e.children[0], v ? 1 - v : 0); e.classList.toggle('ok', !v); }); }
    const cb = G.combo > 1 && G.comboT > 0; if (cb) put('vCombo', G.combo, (e, v) => txt(e, num(v))); put('combo', cb ? q2(Math.min(1, G.comboT * 2)) : 0, (e, v) => { e.style.opacity = v; }); put('cp', q2(cb ? G.killPop : 0), () => { $('combo').style.transform = `scale(${1 + G.killPop * 0.25})`; });
    G.hurtT = Math.max(0, G.hurtT - dt * 1.8); put('hurt', q2(G.hurtT * 0.8), (e, v) => { e.style.opacity = v; });
    if (bannerT > 0) { bannerT -= dt; if (bannerRest) put('bn', Math.max(1, Math.ceil(W.t)), (_, v) => { $('banner').children[1].textContent = `다음 웨이브까지 ${v}초`; }); if (bannerT <= 0) { $('banner').classList.remove('on'); cache.bn = null; } }
    reticle(dt);
  }
  const ret = $('ret'), rc = ret.getContext('2d'), RS = 320, bins = new Uint8Array(20);
  function reticle(dt) {
    const pr = Math.min(2, devicePixelRatio || 1); if (ret.width !== RS * pr) ret.width = ret.height = RS * pr; rc.setTransform(pr, 0, 0, pr, 0, 0); rc.clearRect(0, 0, RS, RS); rc.translate(RS / 2, RS / 2); rc.lineCap = 'butt';
    const px = innerHeight / 2 / Math.tan(camera.fov * DEG / 2), pop = clamp(G.hitT, 0, 1) * 3, gap = 5 + Math.tan(P.spread * DEG) * px + pop, on = G.aimFoe ? '#ff6a50' : '#fff7e6';
    const line = (w, c, f) => { rc.lineWidth = w; rc.strokeStyle = c; rc.beginPath(); f(); rc.stroke(); }, both = (w, c, f) => { line(w + 2.5, 'rgba(24,18,24,.55)', f); line(w, c, f); };
    if (P.mode === 'auto') both(2.2, on, () => { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { rc.moveTo(x * gap, y * gap); rc.lineTo(x * (gap + 9), y * (gap + 9)); } });
    else both(2, on, () => { rc.arc(0, 0, 13 + pop, 0, TAU); for (const [x, y] of [[1, 0], [-1, 0], [0, 1]]) { rc.moveTo(x * (8 + pop), y * (8 + pop)); rc.lineTo(x * (20 + pop), y * (20 + pop)); } });
    rc.fillStyle = on; rc.beginPath(); rc.arc(0, 0, 1.8, 0, TAU); rc.fill();
    if (P.nadeCd > 0 && !G.nadeNo) line(3, '#f0b45c', () => rc.arc(0, 0, 40, Math.PI / 2 - 0.7 * P.nadeCd / CONFIG.grenade.cooldown, Math.PI / 2 + 0.7 * P.nadeCd / CONFIG.grenade.cooldown));
    if (G.nadeNo > 0) { G.nadeNo = Math.max(0, G.nadeNo - dt); rc.font = "700 15px 'IBM Plex Sans KR',sans-serif"; rc.textAlign = 'center'; rc.lineWidth = 4; rc.strokeStyle = 'rgba(24,18,24,.7)'; rc.strokeText('유탄 없음', 0, 60); rc.fillStyle = '#ffb0a0'; rc.fillText('유탄 없음', 0, 60); }
    if (G.hitT > 0) {
      G.hitT -= dt * 5.5; const r = 11 + (1 - G.hitT) * 6; rc.globalAlpha = clamp(G.hitT * 1.6, 0, 1); both(G.hitKill ? 3 : 2, G.hitKill ? '#ff5a3c' : '#fff', () => { for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { rc.moveTo(x * r, y * r); rc.lineTo(x * (r + 8), y * (r + 8)); } });
      if (G.hitKill > 1) { rc.font = "700 19px 'Barlow Condensed',sans-serif"; rc.textAlign = 'left'; rc.lineWidth = 4; rc.strokeStyle = 'rgba(24,18,24,.7)'; rc.strokeText(`${G.hitKill}명 관통`, 32, -22); rc.fillStyle = '#fff'; rc.fillText(`${G.hitKill}명 관통`, 32, -22); } rc.globalAlpha = 1;
    }
    const [fx, fz] = fwd(P.yaw), rel = (x, z) => Math.atan2((x - P.x) * -fz + (z - P.z) * fx, (x - P.x) * fx + (z - P.z) * fz);
    for (let i = damageMarks.length - 1; i >= 0; i--) { const m = damageMarks[i]; if ((m.t += dt) > 1) { damageMarks.splice(i, 1); continue; } const a = rel(m.x, m.z) - Math.PI / 2; rc.globalAlpha = 1 - m.t; line(8, '#d8412a', () => rc.arc(0, 0, 112, a - 0.35, a + 0.35)); } rc.globalAlpha = 1;
    // 화면 밖에서 다가오는 적 방향
    bins.fill(0); for (const e of foes) { const horse = e.type === 'cavalry'; if (e.down > 0 || e.dist > (horse && e.run === 'charge' ? 34 : 11)) continue; const a = rel(e.x, e.z); if (Math.abs(a) < 0.72) continue; const b = ((a + Math.PI) / TAU * 20 | 0) % 20; bins[b] = Math.max(bins[b], horse ? 2 : 1); }
    for (let i = 0; i < 20; i++) if (bins[i]) { const a = (i + 0.5) / 20 * TAU - Math.PI - Math.PI / 2; rc.save(); rc.rotate(a); rc.translate(138, 0); rc.fillStyle = bins[i] > 1 ? '#ff6a50' : '#f0b45c'; rc.strokeStyle = 'rgba(24,18,24,.6)'; rc.lineWidth = 2; rc.beginPath(); rc.moveTo(12, 0); rc.lineTo(-2, 9); rc.lineTo(-2, -9); rc.closePath(); rc.stroke(); rc.fill(); rc.restore(); }
  }

  /* =========================== 그리기 =========================== */
  const _qf = new THREE.Quaternion(), _ax = new THREE.Vector3(), aLeg = [0, 0, 0, 0], aArm = [0, 0, 0, 0], aLook = [0, 0, 0, 0], aTint = [1, 1, 1, 0], FLUNG = [-2.5, -0.5, -2.1, -0.7];
  const view = { x: 0, z: 0, dx: 0, dz: 1, w: 1 };
  /** 화면에 보이는 범위인가 (긴 그림자까지 감안) */
  const seen = (x, z) => { const a = x - view.x, b = z - view.z, f = a * view.dx + b * view.dz; return f > -3 && Math.abs(a * view.dz - b * view.dx) < f * view.w + 11; };
  /** 넘어진 정도 k(0 서 있음 ~ 1 누움)와 각도 a로 몸을 눕힌다 */
  function tilt(e, a, k, lift) {
    const horse = e.type === 'cavalry'; if (horse) { const f = fwd(e.yaw); _ax.set(-f[0] * e.roll, 0, -f[1] * e.roll); } else _ax.set(e.fz, 0, -e.fx);
    _q.premultiply(_qf.setFromAxisAngle(UP, e.spin * k)).premultiply(_qf.setFromAxisAngle(_ax, a)); return lift + (horse ? 0.4 : 0.17) * Math.sin(Math.min(a, Math.PI / 2));
  }
  function fallenPose(e, k) { // 넘어질 때 팔다리가 자연스럽게 풀리도록
    const s = (e.id % 7) / 7; aLeg[0] = lerp(aLeg[0], -0.75 + s * 0.5, k); aLeg[1] = lerp(aLeg[1], 0.95 - s * 0.6, k); aLeg[2] = lerp(aLeg[2], -0.12 - s * 0.3, k); aLeg[3] = lerp(aLeg[3], 0.3 + s * 0.4, k); for (let i = 0; i < 4; i++) aArm[i] = lerp(aArm[i], FLUNG[i] + s * 0.8, k);
  }
  function drawFoes() {
    for (const t of TYPES) { near[t].begin(); far[t].begin(); } reserveMesh.begin();
    camera.getWorldDirection(_v); const dl = Math.hypot(_v.x, _v.z) || 1; view.x = camera.position.x; view.z = camera.position.z; view.dx = _v.x / dl; view.dz = _v.z / dl; view.w = Math.tan(camera.fov * DEG / 2) * camera.aspect * 1.05;
    for (let pass = 0; pass < 2; pass++) for (const e of pass ? dead : foes) {
      if (!seen(e.x, e.z)) continue; const horse = e.type === 'cavalry', d = Math.hypot(e.x - P.x, e.z - P.z), close = d <= gfx.detail; let y = 0, px = e.x, pz = e.z, lean = e.lean, twist = e.twist; _q.setFromAxisAngle(UP, e.yaw);
      if (horse) { aLeg[0] = e.phase; aLeg[1] = e.amp || 0; aLeg[2] = aLeg[3] = 0; y = Math.abs(Math.sin(e.phase * 0.5 + 0.4)) * 0.16 * (e.amp || 0); }
      else {
        const v = pass ? 0 : (e.v || 0) / e.scale, a = stepAmp(v), k = Math.min(1, v / 7), st = e.stride;
        if (close) { y = hipSink(e.phase, st, a, k); const lift = lerp(0.07, 0.24, k), H = LEG_A + LEG_B + y; for (let i = 0; i < 2; i++) { const f = footAt(e.phase + i * 0.5, st, a, lift), ik = legIK(f.o + (1 - a) * (i ? -0.1 : 0.1), H - f.y); aLeg[i * 2] = ik.th; aLeg[i * 2 + 1] = ik.kn; } }
        else { aLeg[0] = Math.atan2(-footAt(e.phase, st, a, 0).o, 0.82); aLeg[2] = Math.atan2(-footAt(e.phase + 0.5, st, a, 0).o, 0.82); aLeg[1] = aLeg[3] = 0; }
        for (let i = 0; i < 4; i++) aArm[i] = e.arm[i];
      }
      if (pass) {
        const C = CONFIG.corpse; lean = twist = 0; if (horse) aLeg[1] = 0.4;
        if (e.thrown || e.air) { // 폭발에 날아간 적: 몸 가운데를 축으로 돌며 날아가 눕는다
          const k = Math.min(1, e.t / e.fallT), a = e.fallMax * k * (2 - k) ** (e.fallMax > 3 ? 0.4 : 1), c = e.c; y = tilt(e, a, k, 0) * 0; if (!horse) fallenPose(e, Math.min(1, k * 2.5)); _v3.set(0, c, 0).applyQuaternion(_q); px -= _v3.x; pz -= _v3.z; y = c + e.y - _v3.y;
        } else { const k = clamp(e.t / C.fall, 0, 1), over = e.t > C.fall ? Math.sin(Math.min(1, (e.t - C.fall) / 0.22) * Math.PI) * 0.07 : 0, a = e.fallMax * k * k * (1.6 - 0.6 * k) - over; if (!horse) fallenPose(e, Math.min(1, k * 1.8)); y = tilt(e, a, k, Math.sin(Math.min(1, e.t / (C.fall * 0.8)) * Math.PI) * 0.16); }
        const s = e.t - e.fallT - C.gone + C.sink; if (s > 0) { const q = s / C.sink; y -= q * q * (horse ? 1.7 : 0.75); }
      } else if (e.down > 0) { // 폭발 가장자리: 넘어졌다가 다시 일어남
        const t = downTotal - e.down, k = t < DOWN.fall ? (t / DOWN.fall) ** 2 : t < DOWN.fall + DOWN.lie ? 1 : 1 - smooth(0, 1, (t - DOWN.fall - DOWN.lie) / DOWN.rise); if (!horse) fallenPose(e, Math.min(1, k * 1.6)); lean = 0; y = tilt(e, e.fallMax * k, k, 0);
      }
      _m.compose(_v.set(px, y * (pass ? 1 : e.scale), pz), _q, _v2.setScalar(e.scale)); aLook[0] = e.type === 'shield' ? (e.sh > CONFIG.shieldHp / 2 ? 1 : e.sh > 0 ? 2 : 0) : e.weapon; aLook[1] = e.var2; aLook[2] = lean; aLook[3] = e.flash * 0.6; aTint[0] = e.tint[0]; aTint[1] = e.tint[1]; aTint[2] = e.tint[2]; aTint[3] = twist || 0;
      (close ? near : far)[e.type].add(_m, aLeg, aArm, aLook, aTint);
    }
    // 지평선의 대군: 부대 단위로만 움직이고, 충돌과 AI 계산은 하지 않는다
    aTint[3] = 0; aLook[3] = 0; _q.identity();
    for (const s of W.res) { if (!seen(s.x, s.z + 6) && !seen(s.x - 14, s.z) && !seen(s.x + 14, s.z)) continue; for (let i = 0; i < s.men.length; i++) { const m = s.men[i], b = i * 1.7; _m.compose(_v.set(s.x + m.dx, Math.abs(Math.sin(G.time * 8 + b)) * 0.1 * s.walk, s.z + m.dz), _q, _v2.setScalar(m.look.scale)); aLook[0] = m.look.weapon; aLook[1] = TYPES.indexOf(m.type) + 1; aLook[2] = Math.sin(G.time * 1.3 + b) * 0.03; const t = m.look.tint; aTint[0] = t[0]; aTint[1] = t[1]; aTint[2] = t[2]; reserveMesh.add(_m, ZERO4, ZERO4, aLook, aTint); } }
    for (const t of TYPES) { near[t].end(); far[t].end(); } reserveMesh.end();
    nadeMesh.begin(); for (const b of nades) { _m.compose(_v.set(b.x, b.y, b.z), _q.setFromUnitVectors(FWD, _v2.set(b.vx, b.vy, b.vz).normalize()), _s); nadeMesh.add(_m, ZERO4, ZERO4, ZERO4, WHITE); } nadeMesh.end();
  }
  function drawHero(dt) {
    const H = hero, v = P.moving, k = Math.min(1, v / 7), amp = stepAmp(v); H.root.position.set(P.x, 0, P.z); U.uPlayer.value.set(P.x, 0, P.z);
    P.runK = lerp(P.runK || 0, P.running && v > 3 ? 1 : 0, Math.min(1, dt * 10)); P.kick = Math.max(0, P.kick - dt * (P.kick > 1 ? 7 : 11));
    // 골반은 이동 방향으로 일부만 돌리고(뒷걸음은 반대로), 발은 실제 이동 방향을 따라 디딘다
    const dir = v > 0.3 ? Math.atan2(P.rvx, P.rvz) : P.yaw; let off = angDiff(dir, P.yaw); if (Math.abs(off) > 1.85) off = angDiff(off + Math.PI, 0); const want = P.yaw + (v > 0.3 ? clamp(off * 0.8, -1.1, 1.1) : 0.12); P.legYaw += angDiff(want, P.legYaw) * Math.min(1, dt * 12);
    const rel = angDiff(dir, P.legYaw), rs = Math.sin(rel), rc2 = Math.cos(rel), sink = hipSink(P.phase, pStride, amp, k), lift = lerp(0.08, 0.25, k), sway = Math.cos(P.phase * TAU) * amp;
    H.roll.rotation.set(0, 0, 0); H.roll.position.y = 0.9 + sink; H.hips.rotation.y = P.legYaw;
    H.legs.forEach((l, i) => {
      const f = footAt(P.phase + i * 0.5, pStride, amp, lift), st = (1 - amp) * (i ? -0.13 : 0.13), tx = rs * f.o + (1 - amp) * (i ? -0.05 : 0.05), tz = rc2 * f.o + st, y = 0.82 + sink - f.y, ik = legIK(tz, Math.hypot(tx, y), 0.42, 0.4);
      l.th.rotation.set(ik.th, 0, Math.atan2(tx, y)); l.sh.rotation.x = ik.kn; l.ft.rotation.x = -(ik.th + ik.kn) + f.toe * rc2;
    });
    H.upper.rotation.set(0.05 + P.runK * 0.17 + Math.sin(G.time * 1.7) * 0.008, P.yaw + sway * 0.05 * (1 + P.runK * 2), 0, 'YXZ');
    H.aim.rotation.set(-P.pitch * 0.9 - 0.02 + P.runK * 0.42 + Math.sin(P.phase * 2 * TAU) * 0.012 * amp, P.runK * 0.5 + sway * 0.05 * P.runK, 0); H.aim.position.z = -P.kick * 0.06; H.aim.rotation.x -= P.kick * 0.045; H.head.rotation.x = -P.pitch * 0.5 - P.runK * 0.12;
    if (P.shoveAnim > 0) { const q = Math.sin(P.shoveAnim / 0.35 * Math.PI); H.aim.position.z += q * 0.32; H.aim.rotation.y += q * 0.9; H.upper.rotation.x += q * 0.18; }
    if (P.sw > 0) { const q = Math.sin((1 - P.sw / CONFIG.rifle.switchTime) * Math.PI); H.aim.rotation.z = -q * 0.3; }
    if (P.dodge > 0) { const q = 1 - P.dodge / CONFIG.player.dodgeTime, s = Math.sin(q * Math.PI); _ax.set(P.ddz, 0, -P.ddx); H.roll.quaternion.setFromAxisAngle(_ax, q * TAU); H.roll.position.y = 0.9 - s * 0.38; H.legs.forEach(l => { l.th.rotation.set(-1.6 * s, 0, 0); l.sh.rotation.x = 2.0 * s; l.ft.rotation.x = 0.3 * s; }); }
    if (G.state === 'dead' || G.state === 'over') { const q = clamp(P.deadT / 0.75, 0, 1), f = fwd(P.yaw); _ax.set(f[1], 0, -f[0]); H.roll.quaternion.setFromAxisAngle(_ax, -q * q * 1.5); H.roll.position.y = lerp(0.9, 0.2, q * q); H.legs.forEach((l, i) => { l.th.rotation.set(-0.5 * q * (i ? 0.3 : 1), 0, 0); l.sh.rotation.x = 0.8 * q * (i ? 0.4 : 1); }); }
    G.flashT -= dt; if (G.flashT <= 0) H.flash.visible = false; U.uFlash.value.w *= Math.exp(-dt * G.flashDecay);
  }
  function drawCamera(dt) {
    const C = CONFIG.camera, port = camera.aspect < 0.9; G.trauma = Math.max(0, G.trauma - dt * 1.9);
    if (G.state === 'menu') { const t = G.time * 0.12, wide = camera.aspect > 1; camera.position.set(P.x + 1.5 + Math.sin(t) * 0.4, 1.95 + Math.sin(t * 0.7) * 0.12, P.z + 5.0); camera.lookAt(P.x + (wide ? -1.7 : 0), wide ? 1.95 : -0.9, P.z - 6); camera.fov = port ? 62 : 46; camera.updateProjectionMatrix(); return; }
    camPose(); const s = G.trauma * G.trauma, t = G.time * 38, n = k => Math.sin(t * k + k * 7) * 0.6 + Math.sin(t * k * 1.7 + 2) * 0.4; camera.position.copy(cam.pos); if (G.state !== 'play') { const k = Math.min(1, P.deadT / 1.4); camera.position.y += k * 1.6; camera.position.addScaledVector(cam.dir, -k * 1.5); }
    camera.position.x += n(1) * s * 0.16; camera.position.y += n(1.3) * s * 0.13; camera.lookAt(_v.copy(camera.position).add(cam.dir)); camera.rotateZ(n(0.8) * s * 0.035); camera.rotateX(n(1.1) * s * 0.014);
    G.fov = lerp(G.fov || C.fov, (port ? C.fovPortrait : C.fov) + (P.running ? C.fovRun : 0), Math.min(1, dt * 7)); if (Math.abs(camera.fov - G.fov) > 0.01) { camera.fov = G.fov; camera.updateProjectionMatrix(); }
  }

  /* =========================== 블룸과 화면 출력 =========================== */
  const post = (() => {
    const able = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); let T = null;
    const pass = (frag, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `varying vec2 v; uniform sampler2D t0,t1,t2; uniform vec2 uD; ${frag}` });
    const uB = { t0: { value: null }, uD: { value: new THREE.Vector2() } }, uG = { t0: { value: null }, uD: { value: new THREE.Vector2() } }, uC = { t0: { value: null }, t1: { value: null }, t2: { value: null }, uD: { value: new THREE.Vector2() } };
    const bright = pass(`void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=clamp(texture2D(t0,v+o*uD).rgb,0.,9.); } c*=.25; float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.95,2.4,m),1.); }`, uB);
    const blur = pass(`void main(){ vec3 c=texture2D(t0,v).rgb*.227; c+=(texture2D(t0,v+uD*1.385).rgb+texture2D(t0,v-uD*1.385).rgb)*.316; c+=(texture2D(t0,v+uD*3.231).rgb+texture2D(t0,v-uD*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, uG);
    const comp = pass(`void main(){ vec3 c=max(texture2D(t0,v).rgb,0.)+texture2D(t1,v).rgb*.2+texture2D(t2,v).rgb*.3; vec2 q=v-.5; c*=1.-dot(q,q)*.38; gl_FragColor=vec4(c,1.); ${GLSL_OUT} }`, uC);
    const go = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); }, gauss = (a, b, w, h) => { uG.t0.value = a.texture; uG.uD.value.set(1 / w, 0); go(blur, b); uG.t0.value = b.texture; uG.uD.value.set(0, 1 / h); go(blur, a); };
    return {
      get on() { return !!T; },
      resize() {
        const s = renderer.getDrawingBufferSize(_size), W2 = s.x, H2 = s.y, on = able && gfx.bloom; if (T && on && T.w === W2 && T.h === H2 && T.samples === gfx.samples) return; if (T) for (const k of ['main', 'a', 'b', 'c', 'd']) T[k].dispose(); T = null; if (!on) return;
        const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), q = [W2 >> 2, H2 >> 2], e = [W2 >> 4, H2 >> 4];
        T = { w: W2, h: H2, samples: gfx.samples, q, e, main: mk(W2, H2, { depthBuffer: true, stencilBuffer: true, samples: gfx.samples }), a: mk(...q), b: mk(...q), c: mk(...e), d: mk(...e) };
      },
      render() {
        if (!T) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
        renderer.setRenderTarget(T.main); renderer.render(scene, camera); const calls = renderer.info.render.calls;
        uB.t0.value = T.main.texture; uB.uD.value.set(1 / T.w, 1 / T.h); go(bright, T.a); gauss(T.a, T.b, ...T.q); uB.t0.value = T.a.texture; uG.t0.value = T.a.texture; uG.uD.value.set(1 / T.q[0], 1 / T.q[1]); go(blur, T.c); gauss(T.c, T.d, ...T.e); gauss(T.c, T.d, ...T.e);
        uC.t0.value = T.main.texture; uC.t1.value = T.a.texture; uC.t2.value = T.c.texture; go(comp, null); this.calls = calls;
      },
    };
  })(), _size = new THREE.Vector2();

  function resize() {
    const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, gfx.pixelRatio) * gfx.pixel); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.resize();
  }
  function applyGfx() {
    resolveGfx(); grass.set(gfx.grass); U.uShadowR.value = Math.max(8, gfx.shadow); for (const s of shadowMeshes) if (s.isInstancedMesh) s.visible = gfx.shadow > 0; dust.scale = gfx.dust;
    document.querySelectorAll('[data-q]').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === Q.name)); resize();
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); applyGfx();

  const debug = new URLSearchParams(location.search).has('debug'); let last = performance.now(), slowT = 0, avg = 16, manual = false;
  function render(dt) {
    U.uTime.value = G.time; drawHero(dt); drawCamera(dt); dust.uScale.value = renderer.domElement.height / 2 / Math.tan(camera.fov * DEG / 2); camera.updateMatrixWorld();
    drawFoes(); dust.update(dt); chips.update(dt); arrows.update(dt); tracers.update(dt); waves.update(dt); scorches.update(dt);
    if (G.state === 'play' || G.state === 'dead') { G.aimFoe = G.state === 'play' && aimPoint(); hud(dt); }
    post.render();
  }
  function frame(now) {
    if (manual) return; requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000); last = now; if (G.paused) { render(0); return; }
    // 느려지면 풀 → 그림자 → 블룸 → 동시 돌격 인원 → 해상도 순서로 자동으로 줄인다
    const slow = isMobile ? CONFIG.slowFrame.mobile : CONFIG.slowFrame.pc; calmT -= raw; avg += (raw * 1000 - avg) * 0.05;
    if (G.state === 'play' && calmT <= 0 && avg > slow) { slowT += raw; if (slowT > 1.5 && Q.eco < ECO.length - 1) { Q.eco++; slowT = 0; avg = slow * 0.8; applyGfx(); } } else slowT = 0;
    if (canAct()) { const k = CONFIG.camera.mouse * G.sens; P.yaw -= input.dx * k; P.pitch = clamp(P.pitch - input.dy * k, CONFIG.camera.pitchMin * DEG, CONFIG.camera.pitchMax * DEG); if (input.dy > 0) P.recoil = Math.max(0, P.recoil - input.dy * k); } input.dx = input.dy = 0;
    const dt = raw * (G.state === 'dead' ? 0.4 : 1), n = Math.min(8, Math.max(1, Math.ceil(dt / 0.034))), h = Math.min(0.034, dt / n); for (let i = 0; i < n; i++) step(h); render(Math.min(dt, 0.1));
    // 병사들의 함성과 말발굽 소리
    let crowd = 0, hoof = 0; for (const e of foes) { crowd += clamp(1 - e.dist / 110, 0, 1); if (e.type === 'cavalry') hoof = Math.max(hoof, clamp(1 - e.dist / 60, 0, 1)); } const on = G.state === 'play' ? 1 : 0; snd.ambience(on * Math.min(1, crowd / 45), on * hoof, G.time);
    if (debug) { $('dbg').hidden = false; $('dbg').textContent = `${(1000 / avg).toFixed(0)}fps  돌격 ${alive.all}  대기 ${W.unsent}  쓰러짐 ${dead.length}  ${Q.name}-${Q.eco}  배율 ${renderer.getPixelRatio().toFixed(2)}  호출 ${post.on ? post.calls : renderer.info.render.calls}`; }
  }
  if (G.best > 0) { $('best1').hidden = false; $('best1').lastElementChild.textContent = num(G.best) + '명'; }
  menuArmy(); P.z = 8; $('start').disabled = false; $('start').textContent = '시작'; requestAnimationFrame(frame);
  if (debug) window.__game = { THREE, CONFIG, G, P, W, Q, gfx, ECO, foes, dead, nades, alive, input, volleys, grid, chips, dust, scorches, hero, near, far, reserveMesh, shadowMeshes, camera, post, pStride, pierce, spawnFoe, killFoe, planWave, chargeCap, lateOf, step, render, begin, shoot, explode, aimPoint, doNade, doMode, doDodge, doShove, clearAll, waveTotal, applyGfx, footAt, strideOf, legIK, advanceGait, stepAmp, hipSink, drawHero, drawFoes, drawCamera, hud, renderer, takeover() { manual = true; }, release() { manual = false; last = performance.now(); requestAnimationFrame(frame); } };
}
