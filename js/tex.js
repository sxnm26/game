'use strict';
/* 재질: 불러올 때 GPU로 타일 질감(노멀·높이·얼룩)을 구워 텍스처 배열 하나에 담고, 모든 표면이 나눠 쓴다 */
const MT = { SAND: 0, STONES: 1, TURF: 2, SOIL: 3, CLOTH: 4, WOOD: 5, PAINT: 6, RUST: 7, CONCRETE: 8, SKIN: 9, GUN: 10, LEATHER: 11, LEAF: 12, STOCK: 13, PLAIN: 14 };
const TL = { WATER: 10, FOAM: 11, N: 12 };
const SUN = new THREE.Vector3(.70, .60, -.18).normalize();   // 동쪽(내륙을 볼 때 왼쪽)에서 드는 낮은 해
const U_SUN = { value: SUN }, U_MAT = { value: null };

const BAKE_GLSL = `
precision highp float; varying vec2 vUv; uniform int L; uniform float px;
#define T 6.2831853
float h1(vec2 p,float s){ vec3 q=fract(vec3(p.xyx)*.1031+s*.0713); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p,float s){ return vec2(h1(p,s),h1(p+17.3,s+3.1)); }
float gn(vec2 p,vec2 per,float s){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); float r[4]; for(int k=0;k<4;k++){ vec2 o=vec2(k&1,k>>1); float a=h1(mod(i+o,per),s)*T; r[k]=dot(vec2(cos(a),sin(a)),f-o); } return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y); }
float n(vec2 u,float f,float s){ return gn(u*f,vec2(f),s); }
float fb(vec2 u,float f,float s){ return n(u,f,s)*.55+n(u,f*2.,s+1.)*.27+n(u,f*4.,s+2.)*.13+n(u,f*8.,s+3.)*.07; }
vec4 vor(vec2 u,float f,float s){ vec2 p=u*f,i=floor(p),g=p-i; float a=9.,b=9.,id=0.,q=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),c=mod(i+o,f); vec2 r=o+.12+.76*h2(c,s)-g; float d=dot(r,r); if(d<a){ b=a; a=d; id=h1(c,s+9.); q=h1(c,s+5.); } else if(d<b) b=d; } return vec4(sqrt(a),sqrt(b),id,q); }
float stone(vec2 u,float f,float s,out float id){ vec4 v=vor(u+n(u,f*1.7,s)*.1/f,f,s); id=v.z; float e=v.y-v.x; return (1.-exp(-e*5.5))*(.55+.45*v.w)*(1.-v.x*v.x*.55); }
vec2 H(vec2 u){
 if(L==0){ float w=n(u,3.,1.)*.5+n(u,6.,2.)*.22; float m=smoothstep(-.25,.3,n(u,2.,5.)); float r=sin((u.y*13.+w*1.9)*T); r=r*.5+.5; r=pow(r,1.5); vec4 v=vor(u,46.,3.),f=vor(u+w*.02,6.,8.); float peb=v.z>.86?max(0.,.3-v.x)*1.1:0.; float foot=f.z>.45?smoothstep(.33,.12,length(vec2(1.,1.))*f.x*.72):0.;
  float h=r*.24*m+fb(u,7.,11.)*.7+n(u,120.,4.)*.10+n(u,60.,6.)*.08+peb*.55-foot*.32; return vec2(h,.5+fb(u,9.,21.)*.8+(v.z>.95&&v.x<.22?.5:0.)-(v.z>.86&&v.z<.9&&v.x<.24?.45:0.)); }
 if(L==1){ float a,b,c; float s1=stone(u,8.,1.,a),s2=stone(u+.37,15.,2.,b),s3=stone(u+.71,31.,3.,c); float h=max(max(s1*1.05*step(.38,a),s2*.78*step(.25,b)),s3*.42); float id=h==s1*1.05*step(.38,a)?a:(h==s2*.78*step(.25,b)?b:c); return vec2(h+n(u,70.,9.)*.035,fract(id*7.31)); }
 if(L==2){ float w=n(u,5.,3.)*1.6; float a=gn(vec2(u.x*72.+w*2.,u.y*14.),vec2(72.,14.),1.),b=gn(vec2(u.x*16.,u.y*80.+w*2.),vec2(16.,80.),2.),c=gn(vec2(u.x*96.+u.y*32.,u.y*16.-u.x*16.),vec2(16.),3.),k=fb(u,6.,8.); float h=max(max(a,b),c)*.75+k*.75; return vec2(h+.25,.5+k*.7+max(a,c)*.35); }
 if(L==3){ vec4 v=vor(u+n(u,8.,2.)*.05,11.,4.),q=vor(u,34.,6.); float h=fb(u,6.,1.)*.9+(1.-v.x)*.3*step(.4,v.z)+(1.-q.x)*.14; return vec2(h,.5+fb(u,8.,31.)+(q.z>.9?.25:0.)); }
 if(L==4){ float tw=sin((u.x+u.y)*T*70.)*.5+.5,wr=0.; vec2 p=u+vec2(n(u,3.,7.),n(u,3.,8.))*.09; float w1=gn(p*vec2(3.,8.),vec2(3.,8.),2.),w2=gn(p*vec2(9.,5.),vec2(9.,5.),4.); wr=smoothstep(-.42,.5,w1)*.62+smoothstep(-.4,.45,w2)*.34-smoothstep(.10,.0,abs(w1+.12))*.10; return vec2(clamp(wr,0.,1.)*.62+tw*.035+n(u,90.,3.)*.04+fb(u,4.,12.)*.35,.5+fb(u,5.,14.)*.9); }
 if(L==5){ float w=n(u,3.,2.)*.8; float g=gn(vec2(u.x*46.+w*3.,u.y*3.),vec2(46.,3.),1.),g2=gn(vec2(u.x*110.+w*5.,u.y*7.),vec2(110.,7.),3.),c=abs(gn(vec2(u.x*17.+w*2.,u.y*2.),vec2(17.,2.),5.)); float cr=smoothstep(.05,.0,c)*smoothstep(-.1,.2,n(u,4.,6.)); return vec2(.5+g*.34+g2*.2-cr*.75,.5+g*.8+n(u,4.,9.)*.6-cr*.5); }
 if(L==6){ float ch=fb(u,7.,2.)+n(u,38.,3.)*.28; float c=smoothstep(.2,.27,ch); float s=abs(gn(vec2(u.x*5.+u.y*2.,u.y*60.),vec2(1.,60.)*vec2(7.,1.),7.)); float sc=smoothstep(.018,.0,s)*smoothstep(.05,.25,n(u,6.,8.)); return vec2(.5-c*.2-sc*.12+fb(u,4.,5.)*.3+n(u,90.,6.)*.05,max(c,sc*.8)); }
 if(L==7){ float a=fb(u,7.,1.),b=fb(u+.3,18.,4.); vec4 v=vor(u,26.,2.); return vec2(.5+a*.7+b*.45-(1.-smoothstep(.0,.4,v.x))*.22*step(.5,v.z),clamp(.5+a*1.3+b*.6,0.,1.)); }
 if(L==8){ float y=u.y*7.,bd=abs(fract(y+.5)-.5); float ln=smoothstep(.035,.0,bd)*.35; vec4 v=vor(u,24.,3.); float pit=v.z>.72?smoothstep(.26,.0,v.x):0.; float c=abs(n(u+n(u,6.,2.)*.05,4.,6.)); float cr=smoothstep(.012,.0,c)*smoothstep(-.05,.2,n(u,3.,9.)); float k=fb(u,5.,11.); return vec2(.6+k*.3+n(vec2(u.x,floor(y)/7.),20.,4.)*.12-ln-pit*.45-cr*.6+n(u,80.,5.)*.06,.5+k*.9+(h1(vec2(floor(y),1.),3.)-.5)*.22-cr*.35-pit*.2); }
 if(L==9){ vec4 v=vor(u,58.,1.); float cr=abs(n(u,14.,5.)); return vec2(.5+min(v.x,.5)*.3+fb(u,9.,2.)*.5-smoothstep(.05,.0,cr)*.12,.5+fb(u,6.,4.)*1.1); }
 if(L==10){ float w=n(u,4.,1.); vec2 p=u+vec2(n(u,3.,2.),n(u,3.,3.))*.07; float a=1.-abs(n(p,5.,4.))*2.,b=1.-abs(n(p+.3,11.,5.))*2.,c=n(p,23.,6.),d=n(p,47.,7.); return vec2(a*a*.45+b*b*.26+c*.17+d*.09,.5+w); }
 vec2 p=u+vec2(n(u,5.,2.),n(u,5.,3.))*.06; vec4 a=vor(p,9.,1.),b=vor(p+.4,21.,2.),c=vor(p,47.,3.); float l=max(max(smoothstep(.2,.02,a.y-a.x),smoothstep(.2,.02,b.y-b.x)*.75),smoothstep(.25,.02,c.y-c.x)*.5); return vec2(l*.6,clamp(l*(.75+n(u,4.,6.)*1.3),0.,1.)); }
void main(){ float K[12]=float[12](.055,.075,.05,.075,.05,.02,.016,.035,.028,.022,.075,.03); float e=px; vec2 c=H(vUv); vec2 g=vec2(H(fract(vUv+vec2(e,0.))).x-H(fract(vUv-vec2(e,0.))).x,H(fract(vUv+vec2(0.,e))).x-H(fract(vUv-vec2(0.,e))).x)/(2.*e)*-K[L]; g/=sqrt(1.+dot(g,g)); gl_FragColor=vec4(g*.5+.5,clamp(c.x,0.,1.),clamp(c.y,0.,1.)); }`;

const TEX = {
  run(r, frag, uniforms, w, h, rt, vp) {
    const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
    const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); return { m, draw: () => { r.setRenderTarget(rt); r.render(s, c); r.setRenderTarget(null); }, dispose: () => { m.dispose(); q.geometry.dispose(); } };
  },
  bake(r, size) {
    const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), U = { L: { value: 0 }, px: { value: 1 / size } }, p = this.run(r, BAKE_GLSL, U, size, size, rt), n = size * size * 4, all = new Uint8Array(n * TL.N);
    for (let k = 0; k < TL.N; k++) { U.L.value = k; p.draw(); r.readRenderTargetPixels(rt, 0, 0, size, size, all.subarray(k * n, (k + 1) * n)); }
    rt.dispose(); p.dispose(); const t = new THREE.DataArrayTexture(all, size, size, TL.N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U_MAT.value = t;
  },
  /* 연기·흙기둥·불꽃: 입체 잡음을 비춰 그린 4×2 스프라이트 (rgb 밝기, a 농도) */
  sprites(r, S) {
    const N = 32, d = new Uint8Array(N * N * N), R = mulberry(77); for (let i = 0; i < d.length; i++) d[i] = R() * 255; const v = new THREE.Data3DTexture(d, N, N, N); v.format = THREE.RedFormat; v.wrapS = v.wrapT = v.wrapR = THREE.RepeatWrapping; v.magFilter = v.minFilter = THREE.LinearFilter; v.unpackAlignment = 1; v.needsUpdate = true;
    const rt = new THREE.WebGLRenderTarget(S * 4, S * 2, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), p = this.run(r, `precision highp float; precision highp sampler3D; varying vec2 vUv; uniform sampler3D V;
     float N(vec3 p){ return texture(V,p/32.).r; } float F(vec3 p){ return N(p)*.5+N(p*2.03+5.)*.27+N(p*4.1+9.)*.15+N(p*8.3)*.08; }
     float D(vec3 p,float s){ float r=length(p*vec3(1.,1.06,1.)); return clamp((1.02-r-(1.-F(p*3.1+s*7.))*.95+.12)*5.,0.,1.); }
     void main(){ vec2 g=vUv*vec2(4.,2.); float k=floor(g.x)+floor(g.y)*4.; vec2 q=fract(g)*2.-1.; vec4 o=vec4(0.); float r=length(q);
      if(k<3.5){ vec3 L=normalize(vec3(-.55,.8,.35)); float T=1.,I=0.; for(int i=0;i<20;i++){ vec3 p=vec3(q,1.-float(i)*.1); float d=D(p,k+1.); if(d>.01){ float s=0.; for(int j=1;j<4;j++) s+=D(p+L*float(j)*.17,k+1.); float a=1.-exp(-d*.42); I+=T*a*(.24+.95*exp(-s*.85)); T*=1.-a; } } o=vec4(vec3(I/max(1.-T,.001)),(1.-T)*smoothstep(1.,.82,r)); }
      else if(k<4.5){ float a=atan(q.y,q.x),c=F(vec3(q*9.,3.)),st=F(vec3(cos(a)*7.,sin(a)*7.,r*1.5)); float d=smoothstep(.02,.22,(1.-r)*(.35+st*1.1)-r*.32+(c-.5)*.55); o=vec4(vec3(.45+c*.75),d*smoothstep(1.,.8,r)); }
      else if(k<5.5){ o=vec4(vec3(1.),pow(max(0.,1.-r),2.2)+pow(max(0.,1.-r*2.6),2.)*.8); }
      else if(k<6.5){ vec2 p=vec2(q.x,q.y*.5+.5); float w=.16+.42*p.y*p.y+.1*(1.-p.y),f=F(vec3(p.x*9./(w*3.),p.y*5.,2.)),f2=F(vec3(p.x*22.,p.y*9.,6.)); float d=smoothstep(1.,.35,abs(p.x)/w)*smoothstep(1.,.45,p.y+(f-.5)*.9)*smoothstep(0.,.05,p.y); d*=smoothstep(.3,.62,f*.6+f2*.55); o=vec4(vec3(.62+f2*.6),d); }
      else { float f=F(vec3(q.x*4.,q.y*3.-1.,4.)),t=1.-r*1.05+(f-.5)*1.5-max(0.,q.y)*.25; float d=smoothstep(.0,.45,t); o=vec4(vec3(smoothstep(.1,.95,t)),d*smoothstep(1.,.75,r)); } gl_FragColor=clamp(o,0.,1.); }`, { V: { value: v } }, S * 4, S * 2, rt);
    p.draw(); v.dispose(); return rt.texture;
  },
  env(r) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: SKY_U(), vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d;' + SKY_GLSL + 'void main(){ vec3 v=normalize(d); vec3 c=skyC(v); c=mix(c,vec3(.19,.17,.135),smoothstep(.02,-.12,v.y)); gl_FragColor=vec4(c,1.); }' }))); const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, .01, .1, 200); g.dispose(); return t.texture; },
};
const SKY_U = () => ({ uNoise: { value: NOISE }, uTime: TIME, uFogC: { value: FOG.color }, uSun: U_SUN });
const SKY_GLSL = `
uniform sampler2D uNoise; uniform float uTime; uniform vec3 uFogC,uSun;
vec3 skyC(vec3 v){ float h=max(v.y,0.); vec2 p=v.xz/(h+.14),s=uSun.xz*.022; float t=uTime*.0006;
 float w=texture2D(uNoise,p*.019+t).g-.5; vec2 q=p*.030+w*.075+t; float a=texture2D(uNoise,q).r,b=texture2D(uNoise,p*.094-t*1.6+w*.12).r,c=texture2D(uNoise,p*.27+t*2.).g; float d=a*.6+b*.28+c*.12, d2=texture2D(uNoise,q+s).r*.6+b*.28+c*.12;
 float lit=clamp(.5+(d-d2)*3.4,0.,1.),th=smoothstep(.36,.68,d); vec3 col=mix(vec3(.46,.475,.47),vec3(.135,.15,.16),th); col=mix(col,vec3(.58,.565,.53),lit*(1.-th*.55)*.62); float g=max(dot(v,uSun),0.); col+=vec3(.55,.46,.33)*(pow(g,5.)*.34+pow(g,40.)*.4)*(1.-th*.45);
 vec3 hz=uFogC*(1.+.35*pow(g,3.)*vec3(1.15,1.,.8)); return mix(hz,col,smoothstep(.0,.30,h)); }`;

/* 그림자: 화소마다 돌린 원판 표본으로 부드럽게, 범위 끝에서는 서서히 사라진다 */
{ const C = THREE.ShaderChunk, a = '#if defined( SHADOWMAP_TYPE_PCF )', b = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', s = C.shadowmap_pars_fragment, i = s.indexOf(a), j = s.indexOf(b);
  C.shadowmap_pars_fragment = s.slice(0, i) + a + `
   { vec2 ts=shadowRadius/shadowMapSize; float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853; float su=0.; for(int k=0;k<7;k++){ float r=sqrt((float(k)+.5)/7.),t=an+float(k)*2.3999632; su+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*ts,shadowCoord.z); } vec2 e=abs(shadowCoord.xy-.5); shadow=mix(su/7.,1.,smoothstep(.40,.495,max(e.x,e.y))); }
  ` + s.slice(j); }

/* ── 공용 표면 재질: 정점 속성 mt가 질감 종류를 고른다 ── */
const MAT_V = '\nattribute float mt; varying vec3 vO,vON,vWo; varying float vMt,vSd;';
const MAT_F = `
uniform highp sampler2DArray uMat; varying vec3 vO,vON,vWo; varying float vMt,vSd; float gR,gM; vec2 gB,gX,gY;
vec4 mtx(float l,vec2 u){ return texture(uMat,vec3(u,l)); }
vec3 bumpN(vec3 N,vec2 g,vec2 a,vec2 b){ vec3 p=dFdx(-vViewPosition),q=dFdy(-vViewPosition),r=cross(q,N),s=cross(N,p),T=r*a.x+s*b.x,B=r*a.y+s*b.y; float m=max(dot(T,T),dot(B,B)); return m<=0.?N:normalize((T*g.x+B*g.y)*inversesqrt(m)+N); }
void surf(inout vec3 c,float M,vec3 O,vec3 ON){ int i=int(M+.5);
 const float tl[15]=float[15](0.,1.,2.,3.,4.,5.,6.,7.,8.,9.,6.,9.,2.,5.,9.),us[15]=float[15](.45,.5,.6,.5,2.7,1.15,.8,1.1,.42,6.,4.5,6.,1.3,3.4,1.),ro[15]=float[15](.95,.8,.95,.95,.93,.78,.62,.88,.93,.58,.40,.55,.9,.42,.8),me[15]=float[15](0.,0.,0.,0.,0.,0.,.25,.2,0.,0.,.9,0.,0.,0.,0.),bk[15]=float[15](1.,1.,1.,1.,.42,1.,.6,1.,1.,.4,.22,.4,1.2,.3,0.);
 vec3 a=abs(ON),dx=dFdx(O),dy=dFdy(O); vec2 u; if(a.y>a.x&&a.y>a.z){ u=O.xz; gX=dx.xz; gY=dy.xz; } else if(a.x>a.z){ u=O.zy; gX=dx.zy; gY=dy.zy; } else { u=O.xy; gX=dx.xy; gY=dy.xy; } if(i==5||i==13){ vec3 e=abs(O); if(i==13||a.y>.6){ u=u.yx; gX=gX.yx; gY=gY.yx; } }
 float s=us[i]; u=u*s+vSd; gX*=s; gY*=s; vec4 t=textureGrad(uMat,vec3(u,tl[i]),gX,gY); gB=(t.xy*2.-1.)*bk[i]; gR=ro[i]; gM=me[i];
 if(i==14) return; float cav=mix(.5,1.08,smoothstep(.12,.62,t.z));
 if(i==6){ c*=mix(.82,1.1,t.z); c=mix(c,vec3(.085,.05,.032),t.w*.8); gR=mix(gR,.8,t.w); }
 else if(i==10){ c*=mix(.85,1.15,t.z); c=mix(c,vec3(.33,.32,.30),t.w*.10); gR+=(t.z-.5)*.22; }
 else if(i==7){ c*=mix(vec3(.50,.47,.47),vec3(1.32,1.05,.86),t.w)*cav; gR=mix(.75,.95,t.w); }
 else if(i==4) c*=mix(.84,1.16,t.w)*mix(.62,1.03,smoothstep(.08,.5,t.z));
 else c*=mix(.62,1.4,t.w)*cav; }`;
function pbr(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uMat = U_MAT; s.uniforms.uNoise = { value: NOISE };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + MAT_V).replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=position; vON=normal; vMt=mt; vSd=0.;
      #ifdef USE_INSTANCING
       vSd=fract(dot(instanceMatrix[3].xz,vec2(.371,.713))); vWo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
       vWo=(modelMatrix*vec4(position,1.)).xyz;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + MAT_F + ' uniform sampler2D uNoise;').replace('#include <color_fragment>', `#include <color_fragment>
      surf(diffuseColor.rgb,vMt,vO,vON); { float n=texture2D(uNoise,vWo.xz*.09+vWo.y*.13).r; diffuseColor.rgb*=.78+n*.44;
      ${o.ao ? `diffuseColor.rgb*=mix(.42,1.,smoothstep(-.1,${o.ao.toFixed(2)},vO.y+n*.25));` : ''}
      float wt=(1.-smoothstep(.7,2.3,vWo.y+(n-.5)*1.4))*${o.dry ? '0.' : '1.'}; diffuseColor.rgb*=1.-wt*.42; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.045,.02),wt*smoothstep(.45,.62,n)*.65); gR=mix(gR,.3,wt*.75); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(normal,gB,gX,gY);');
    if (o.patch) o.patch(s);
  };
  m.customProgramCacheKey = () => 'pbr' + (o.ao || 0) + (o.dry ? 'd' : '') + (o.key || ''); return m;
}
