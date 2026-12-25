'use strict';
/* 화면 처리: 장면 → 주변광 차폐(SSAO) → 빛 번짐 → 필름 색조와 부상·제압 효과 */
/* 해 쪽을 볼수록 안개가 밝아진다 (모든 표준 재질 공통) */
{ const C = THREE.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogV=mvPosition.xyz;\n#endif'; C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogV; uniform float fogDensity;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG\n { float fg=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); vec3 fv=(viewMatrix*vec4(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)},0.)).xyz; float fs=max(dot(normalize(vFogV),fv),0.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+.35*fs*fs*fs*vec3(1.15,1.,.8)),fg); }\n#endif`; }
const VMZ = { near: .012, far: 6, k: .02 };      // 1인칭 무기는 깊이 0~k 구간에 눌러 그려 벽에 파묻히지 않게 한다
const POST = {
  ao: true, w: 4, h: 4,
  init(r, q) {
    this.r = r; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const HF = { type: THREE.HalfFloatType, depthBuffer: false }, V = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', M = (f, U) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms: U });
    this.samples = q.ms; this.ao = this.test(M); this.main = this.target(); this.rAO = new THREE.WebGLRenderTarget(4, 4, HF); this.rA2 = new THREE.WebGLRenderTarget(4, 4, HF); this.b0 = new THREE.WebGLRenderTarget(4, 4, HF); this.b1 = new THREE.WebGLRenderTarget(4, 4, HF);
    const t = { value: this.main.texture };
    this.mAO = M(`uniform sampler2D tD; uniform vec4 pj; uniform vec2 pv,px; const float N2=${VMZ.near},F2=${VMZ.far.toFixed(1)},K=${VMZ.k};
     vec3 V(vec2 p,out bool vm){ float d=texture2D(tD,p).r; vec2 n=p*2.-1.; vm=d<K; if(vm){ float z=N2*F2/(F2-d/K*(F2-N2)); return vec3(n*pv*z,-z); } float z=pj.z*pj.w/(pj.w-d*(pj.w-pj.z)); return vec3(n*pj.xy*z,-z); }
     void main(){ bool vm,q; vec3 P=V(u,vm); float z=-P.z; if(z>150.){ gl_FragColor=vec4(1.,z,0.,1.); return; } vec3 a=V(u+vec2(px.x,0.),q)-P,b=P-V(u-vec2(px.x,0.),q),c=V(u+vec2(0.,px.y),q)-P,d=P-V(u-vec2(0.,px.y),q); vec3 X=abs(a.z)<abs(b.z)?a:b,Y=abs(c.z)<abs(d.z)?c:d,n=normalize(cross(X,Y));
      float R=vm?.045:clamp(.35+z*.03,.35,1.5); vec2 sr=clamp(R*.5/((vm?pv:pj.xy)*z),px*3.,vec2(.16)); vec2 g=mod(floor(u/px),4.); float rn=fract((g.x*4.+g.y*7.)/16.+.03),o=0.; const float N=9.;
      for(float i=0.;i<N;i++){ float r=(i+rn+.35)/N,t=(i*2.4+rn*6.2831); vec3 v=V(u+vec2(cos(t),sin(t))*r*sr,q)-P; float dd=dot(v,v),f=max(0.,1.-dd/(R*R)); o+=max(0.,dot(v,n)-(vm?.0015:.012*(1.+z*.12)))/(sqrt(dd)+.0001)*f*f; }
      gl_FragColor=vec4(clamp(1.-o/N*2.6,0.,1.),z,vm?1.:0.,1.); }`, { tD: { value: null }, pj: { value: new THREE.Vector4() }, pv: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } });
    this.mBl = M(`uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=texture2D(t,u); float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec4 q=texture2D(t,u+(vec2(x,y)+.5)*px); float k=max(.001,1.-abs(q.g-c.g)/(c.g*.06+.02)*.6)*(1.-abs(q.b-c.b)); s+=q.r*k; w+=k; } gl_FragColor=vec4(w>.0?s/w:c.r,0.,0.,1.); }`, { t: { value: this.rAO.texture }, px: { value: new THREE.Vector2() } });
    this.mBr = M(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 a=min(texture2D(t,u+(vec2(i&1,i>>1)*2.-1.)*px).rgb,vec3(9.)); float l=max(a.r,max(a.g,a.b)); c+=a*smoothstep(.72,1.7,l); } gl_FragColor=vec4(c*.25,1.); }`, { t, px: { value: new THREE.Vector2() } });
    this.mG = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=vec3(0.); float w=0.; for(float i=-6.;i<6.5;i++){ float k=exp(-i*i*.075); c+=texture2D(t,u+d*i*1.6).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.U = { t, tA: { value: this.rA2.texture }, tB: { value: this.b0.texture }, uTime: TIME, aoK: { value: 1 }, sup: { value: 0 }, hit: { value: 0 }, shock: { value: 0 }, und: { value: 0 }, low: { value: 0 }, fade: { value: 0 }, asp: { value: 1 }, wet: { value: 0 }, dirt: { value: 0 }, uNoise: { value: NOISE } };
    this.mC = M(`uniform sampler2D t,tA,tB,uNoise; uniform float uTime,aoK,sup,hit,shock,und,low,fade,asp,wet,dirt; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
     vec3 S(vec2 p){ p=clamp(p,0.,1.); return texture2D(t,p).rgb*(aoK>.5?mix(1.,texture2D(tA,p).r,.86):1.); }
     vec3 film(vec3 v){ const mat3 A=mat3(.842479062,.0423282422,.0423756549,.0784336,.878468636,.0784336,.0792237451,.0791661274,.879142974),B=mat3(1.19687900,-.0528968517,-.0529716355,-.0980208811,1.15190313,-.0980434501,-.0990297408,-.0989611768,1.15107367);
      v=A*v; v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.); vec3 a=v*v,b=a*a; v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232; float l=dot(v,vec3(.2126,.7152,.0722)); v=pow(max(v,0.),vec3(1.32)); v=mix(vec3(l*l*.45+l*.55),v,1.); return clamp(B*v,0.,1.); }
     void main(){ vec2 p=u,c=u-.5; float r=length(c*vec2(asp,1.)/max(asp,1.)); if(und>.5) p+=vec2(sin(u.y*18.+uTime*2.),cos(u.x*15.+uTime*1.7))*.005; vec2 q=u*vec2(asp,1.); vec4 nz=texture2D(uNoise,q*.55),n2=texture2D(uNoise,q*.8+.3);
      p+=vec2(nz.b-.5,0.)*smoothstep(.66,.84,n2.g)*wet*.05; float bl=sup*.005*smoothstep(.12,.6,r)+shock*.011+und*.003; vec3 a=S(p); if(bl>.0004){ a=a*.28+(S(p+vec2(bl,0.))+S(p-vec2(bl,0.))+S(p+vec2(0.,bl))+S(p-vec2(0.,bl)))*.18; if(shock>.05){ vec2 o=vec2(sin(uTime*1.7),cos(uTime*1.3))*.022*shock; a=mix(a,S(p+o),.42); } }
      a+=texture2D(tB,p).rgb*.55; if(und>.5){ a=mix(a*.7,vec3(.022,.042,.035),.72); a+=vec3(.02,.034,.03)*u.y*u.y; }
      if(dirt>.01){ float d=smoothstep(.62,.86,texture2D(uNoise,q*.21+.17).r*.62+texture2D(uNoise,q*.9).g*.38+r*r*.34-(1.-dirt)*.12); a=mix(a,vec3(.07,.055,.04),d*min(1.,dirt*1.5)*.7); }
      a*=1.72; float l=dot(a,vec3(.2126,.7152,.0722)); a=mix(vec3(l),a,mix(.80,.16,max(shock*.9,low*.75))); a=film(a);
      l=dot(a,vec3(.2126,.7152,.0722)); a*=mix(vec3(.95,1.0,1.045),vec3(1.035,1.005,.95),smoothstep(.12,.75,l)); a=clamp((a-.012)*1.045,0.,1.);
      a*=1.-smoothstep(.36,.95,r)*(.42+sup*.4+low*.25); a=mix(a,vec3(.24,.015,.01),hit*smoothstep(.18,.75,r)*.75+low*smoothstep(.36,.8,r)*.42); a+=(h(floor(gl_FragCoord.xy/1.3)+fract(uTime)*91.)-.5)*(.034+shock*.05); gl_FragColor=vec4(a*(1.-fade),1.); }`, this.U);
  },
  target() { const o = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.samples }); if (this.ao) { o.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); o.depthTexture.format = THREE.DepthFormat; } return o; },
  /* 다중표본 깊이를 텍스처로 읽을 수 있는 기기인지 직접 그려 확인한다 */
  test(M) {
    const r = this.r; let ok = false; try {
      this.ao = true; const a = this.target(); a.setSize(8, 8); const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial()), c = new THREE.PerspectiveCamera(60, 1, 1, 3); m.position.z = -2; s.add(m); r.setRenderTarget(a); r.clear(); r.render(s, c);
      const o = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false }), d = M('uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,u).r); }', { t: { value: a.depthTexture } }); this.pass(d, o); const b = new Uint8Array(4); r.readRenderTargetPixels(o, 4, 4, 1, 1, b); ok = Math.abs(b[0] / 255 - .75) < .03; a.dispose(); o.dispose(); d.dispose();
    } catch (e) { } r.setRenderTarget(null); return ok;
  },
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); },
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2), c = Math.ceil(w / 5), d = Math.ceil(h / 5); this.rAO.setSize(a, b); this.rA2.setSize(a, b); this.b0.setSize(c, d); this.b1.setSize(c, d); this.mAO.uniforms.px.value.set(1 / a, 1 / b); this.mBl.uniforms.px.value.set(1 / a, 1 / b); this.mBr.uniforms.px.value.set(1 / w, 1 / h); this.bp = [1 / c, 1 / d]; },
  render(scene, cam, aoOn) {
    const r = this.r, on = this.ao && aoOn; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    if (on) { const e = cam.projectionMatrix.elements, q = this.mAO.uniforms; q.tD.value = this.main.depthTexture; q.pj.value.set(1 / e[0], 1 / e[5], cam.near, cam.far); q.pv.value.copy(Player.pv); this.pass(this.mAO, this.rAO); this.pass(this.mBl, this.rA2); }
    this.U.aoK.value = on ? 1 : 0; this.pass(this.mBr, this.b0); const g = this.mG.uniforms; g.t.value = this.b0.texture; g.d.value.set(this.bp[0], 0); this.pass(this.mG, this.b1); g.t.value = this.b1.texture; g.d.value.set(0, this.bp[1]); this.pass(this.mG, this.b0); this.pass(this.mC, null);
  },
};
