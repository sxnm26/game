// 하늘, 조명, 벌판, 경계 깃발, 풀, 먼 언덕
import * as THREE from 'three';

const HORIZON = '#e9d3a8';
const SKY_TOP = '#6f93c4';

// 같은 화면이 나오도록 고정 난수를 쓴다
function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function speckleTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, size, size);
  const rnd = seeded(5);
  for (let i = 0; i < 5200; i++) {
    const v = 190 + Math.floor(rnd() * 66);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(rnd() * size, rnd() * size, 2, 2 + rnd() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { top: { value: new THREE.Color(SKY_TOP) }, horizon: { value: new THREE.Color(HORIZON) } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vDir;
        void main(){ float h = normalize(vDir).y; gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 0.42, h)), 1.0);
        #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -1;
  return sky;
}

function makeGround(field) {
  const geo = new THREE.PlaneGeometry(700, 700, 140, 140);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color('#7f8a4a');
  const dry = new THREE.Color('#9a9050');
  const dirt = new THREE.Color('#9b7f55');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const a = Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.sin(z * 0.083 - x * 0.021);
    const b = Math.sin(x * 0.19 - z * 0.13) * Math.sin(z * 0.11 + x * 0.05);
    c.copy(grass).lerp(dry, Math.max(0, a)).lerp(dirt, Math.max(0, b * 0.9 - 0.15));
    if (Math.abs(x) <= field.width / 2 && Math.abs(z) <= field.depth / 2) c.lerp(dirt, 0.28);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const map = speckleTexture();
  map.repeat.set(90, 90);
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, vertexColors: true }));
}

function makeBorder(field) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#f4e3bd', transparent: true, opacity: 0.45, depthWrite: false });
  const w = field.width, d = field.depth;
  for (const [sx, sz, x, z] of [[w, 0.22, 0, -d / 2], [w, 0.22, 0, d / 2], [0.22, d, -w / 2, 0], [0.22, d, w / 2, 0]]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.02, z);
    group.add(line);
  }
  return group;
}

function makeFlags(field) {
  const spots = [];
  const hw = field.width / 2, hd = field.depth / 2;
  for (let x = -hw; x <= hw + 0.01; x += field.flagSpacing) spots.push([x, -hd], [x, hd]);
  for (let z = -hd + field.flagSpacing; z < hd - 0.01; z += field.flagSpacing) spots.push([-hw, z], [hw, z]);

  const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 2.7, 0.12), new THREE.MeshLambertMaterial({ color: '#5a3e25' }), spots.length);
  const clothGeo = new THREE.PlaneGeometry(1, 0.55, 4, 1);
  clothGeo.translate(0.5, 0, 0); // 깃대를 축으로 펄럭인다
  const cloth = new THREE.InstancedMesh(clothGeo, new THREE.MeshLambertMaterial({ color: '#c43325', side: THREE.DoubleSide }), spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z], i) => poles.setMatrixAt(i, m.makeTranslation(x, 1.35, z)));
  poles.frustumCulled = cloth.frustumCulled = false;

  const q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  function wave(t) {
    spots.forEach(([x, z], i) => {
      e.set(0, -0.35 + Math.sin(t * 3.1 + i * 1.7) * 0.28, Math.sin(t * 4.3 + i) * 0.06);
      cloth.setMatrixAt(i, m.compose(p.set(x, 2.38, z), q.setFromEuler(e), s));
    });
    cloth.instanceMatrix.needsUpdate = true;
  }
  wave(0);
  return { meshes: [poles, cloth], wave };
}

function makeGrass() {
  const count = 3200;
  const geo = new THREE.ConeGeometry(0.09, 0.36, 3);
  geo.translate(0, 0.16, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), count);
  const rnd = seeded(11);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  const tones = ['#6d7a38', '#848a40', '#9a9348', '#5f7034'];
  for (let i = 0; i < count; i++) {
    const s = 0.5 + rnd() * 0.9;
    m.makeScale(s, s, s).setPosition((rnd() - 0.5) * 150, 0, 40 - rnd() * 150);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(tones[Math.floor(rnd() * tones.length)]));
  }
  mesh.renderOrder = 3; // 풀은 병사 윤곽을 만드는 가림막으로 치지 않는다
  return mesh;
}

function makeHills() {
  const group = new THREE.Group();
  const rnd = seeded(23);
  const colors = ['#71795a', '#62705c', '#837d5c'];
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2 + rnd() * 0.1;
    const dist = 215 + rnd() * 80;
    const radius = 28 + rnd() * 34, height = 9 + rnd() * 22;
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 6 + Math.floor(rnd() * 3)),
      new THREE.MeshLambertMaterial({ color: colors[i % 3], flatShading: true }),
    );
    hill.position.set(Math.sin(angle) * dist, height / 2 - 1.5, Math.cos(angle) * dist);
    hill.rotation.y = rnd() * Math.PI;
    group.add(hill);
  }
  return group;
}

export function createScenery(scene, field) {
  scene.background = new THREE.Color(HORIZON);
  scene.fog = new THREE.Fog(HORIZON, 85, 300);
  const sky = makeSky();
  const hemi = new THREE.HemisphereLight('#dce8ff', '#7a6342', 1.7);
  const sun = new THREE.DirectionalLight('#ffe2b4', 1.7);
  sun.position.set(-40, 70, 35);
  const flags = makeFlags(field);
  scene.add(sky, hemi, sun, makeGround(field), makeBorder(field), ...flags.meshes, makeGrass(), makeHills());

  return {
    update(time, camera) {
      sky.position.copy(camera.position);
      flags.wave(time);
    },
  };
}
