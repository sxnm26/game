// 먼지, 탄 궤적, 총구 불빛, 화살, 화살비 표시, 밀쳐내기 파동
import * as THREE from 'three';

const MAX_PARTICLES = 1600;
const MAX_ARROWS = 360;
const rand = (a, b) => a + Math.random() * (b - a);

function makeParticles(scene) {
  const geo = new THREE.BufferGeometry();
  const buffers = { position: 3, aColor: 3, aSize: 1, aAlpha: 1 };
  for (const [name, n] of Object.entries(buffers)) {
    geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * n), n).setUsage(THREE.DynamicDrawUsage));
  }
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { scale: { value: 500 } },
    vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; uniform float scale;
      varying float vAlpha; varying vec3 vColor;
      void main(){ vAlpha = aAlpha; vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vAlpha; varying vec3 vColor;
      void main(){ float a = smoothstep(0.5, 0.18, length(gl_PointCoord - 0.5)) * vAlpha; if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  const list = [];
  const color = new THREE.Color();

  return {
    material,
    clear() { list.length = 0; },
    emit(x, y, z, count, { spread = 0.3, speed = 1.6, up = 1.2, size = 0.55, life = 0.6, tint = '#cdb58a', gravity = 2, grow = 1.4 } = {}) {
      color.set(tint);
      for (let i = 0; i < count && list.length < MAX_PARTICLES; i++) {
        const a = rand(0, Math.PI * 2), s = rand(0.2, 1) * speed;
        const shade = rand(0.85, 1.1);
        list.push({
          x: x + rand(-spread, spread), y: y + rand(-spread, spread) * 0.5, z: z + rand(-spread, spread),
          vx: Math.cos(a) * s, vy: rand(0.2, 1) * up, vz: Math.sin(a) * s,
          size: size * rand(0.7, 1.3), life: life * rand(0.7, 1.2), age: 0, grow, gravity,
          r: color.r * shade, g: color.g * shade, b: color.b * shade,
        });
      }
    },
    update(dt) {
      const { position, aColor, aSize, aAlpha } = geo.attributes;
      const drag = Math.exp(-2.5 * dt);
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        p.vx *= drag; p.vz *= drag;
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.05, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const k = p.age / p.life;
        position.array[n * 3] = p.x; position.array[n * 3 + 1] = p.y; position.array[n * 3 + 2] = p.z;
        aColor.array[n * 3] = p.r; aColor.array[n * 3 + 1] = p.g; aColor.array[n * 3 + 2] = p.b;
        aSize.array[n] = p.size * (1 + p.grow * k);
        aAlpha.array[n] = (1 - k) * 0.85;
        list[n++] = p;
      }
      list.length = n;
      geo.setDrawRange(0, n);
      for (const attr of [position, aColor, aSize, aAlpha]) attr.needsUpdate = true;
    },
  };
}

function makeTracers(scene) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const pool = Array.from({ length: 36 }, () => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, age: 0, life: 0, width: 0 };
  });
  let next = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  return {
    clear() { pool.forEach(t => (t.mesh.visible = false)); },
    add(from, to, { width = 0.04, life = 0.07, color = '#ffd27a' } = {}) {
      const t = pool[next++ % pool.length];
      a.copy(from); b.copy(to);
      const len = Math.max(0.1, a.distanceTo(b));
      t.mesh.position.copy(a).lerp(b, 0.5);
      t.mesh.lookAt(b);
      t.mesh.scale.set(width, width, len);
      t.mesh.material.color.set(color);
      t.mesh.material.opacity = 1;
      t.mesh.visible = true;
      t.age = 0; t.life = life; t.width = width;
    },
    update(dt) {
      for (const t of pool) {
        if (!t.mesh.visible) continue;
        t.age += dt;
        const k = 1 - t.age / t.life;
        if (k <= 0) { t.mesh.visible = false; continue; }
        t.mesh.material.opacity = k;
        t.mesh.scale.x = t.mesh.scale.y = t.width * (0.4 + 0.6 * k);
      }
    },
  };
}

function flashTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,230,1)');
  grad.addColorStop(0.35, 'rgba(255,190,80,.9)');
  grad.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = grad;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const r = i % 2 ? 11 : 31, a = (i / 12) * Math.PI * 2;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeMuzzle(scene) {
  const material = new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), material);
  side.rotation.y = Math.PI / 2;
  side.position.z = 0.35;
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.6), material);
  flat.rotation.x = Math.PI / 2;
  flat.position.z = 0.35;
  group.add(front, side, flat);
  group.visible = false;
  const light = new THREE.PointLight('#ffb255', 0, 14, 1.6);
  scene.add(group, light);
  let left = 0;
  return {
    fire(pos, dir, big) {
      group.position.copy(pos);
      group.lookAt(pos.x + dir.x, pos.y, pos.z + dir.z);
      front.rotation.z = rand(0, Math.PI);
      group.scale.setScalar(big ? rand(0.95, 1.2) : rand(0.55, 0.8));
      group.visible = true;
      light.position.copy(pos);
      light.intensity = big ? 55 : 30;
      left = 0.05;
    },
    clear() { group.visible = false; light.intensity = 0; },
    update(dt) {
      if (left <= 0) return;
      left -= dt;
      if (left <= 0) this.clear();
    },
  };
}

function makeArrows(scene) {
  const shaft = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.95), new THREE.MeshLambertMaterial({ color: '#4a331f' }), MAX_ARROWS);
  const fletch = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.03, 0.22), new THREE.MeshLambertMaterial({ color: '#efe7d2' }), MAX_ARROWS);
  shaft.frustumCulled = fletch.frustumCulled = false;
  shaft.count = fletch.count = 0;
  scene.add(shaft, fletch);
  const list = [];
  const dummy = new THREE.Object3D(), dir = new THREE.Vector3();
  return {
    clear() { list.length = 0; shaft.count = fletch.count = 0; },
    add(from, to, dur, arc) {
      if (list.length >= MAX_ARROWS) list.shift();
      list.push({ from, to, dur, arc, t: 0 });
    },
    update(dt, onLand) {
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        const before = a.t;
        a.t += dt;
        if (a.t > a.dur + 2.2) continue;
        list[n] = a;
        const u = Math.max(0, Math.min(1, a.t / a.dur));
        dir.set(a.to.x - a.from.x, a.to.y - a.from.y + a.arc * 4 * (1 - 2 * u), a.to.z - a.from.z).normalize();
        dummy.position.set(
          a.from.x + (a.to.x - a.from.x) * u,
          a.from.y + (a.to.y - a.from.y) * u + a.arc * 4 * u * (1 - u),
          a.from.z + (a.to.z - a.from.z) * u,
        );
        if (u >= 1) {
          if (before < a.dur) onLand(a.to);
          dummy.position.addScaledVector(dir, -0.25); // 땅에 꽂힘
          dummy.position.y -= Math.max(0, a.t - a.dur - 1.4) * 0.6;
        }
        dummy.lookAt(dummy.position.x + dir.x, dummy.position.y + dir.y, dummy.position.z + dir.z);
        dummy.updateMatrix();
        shaft.setMatrixAt(n, dummy.matrix);
        dummy.position.addScaledVector(dir, -0.42);
        dummy.updateMatrix();
        fletch.setMatrixAt(n, dummy.matrix);
        n++;
      }
      list.length = n;
      shaft.count = fletch.count = n;
      shaft.instanceMatrix.needsUpdate = fletch.instanceMatrix.needsUpdate = true;
    },
  };
}

function makeMarkers(scene, radius) {
  const ringGeo = new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const flat = opacity => new THREE.MeshBasicMaterial({ color: '#d8301c', transparent: true, opacity, depthWrite: false });
  const pool = Array.from({ length: 18 }, () => {
    const ring = new THREE.Mesh(ringGeo, flat(0.9));
    const disc = new THREE.Mesh(discGeo, flat(0.34));
    ring.scale.setScalar(radius);
    ring.visible = disc.visible = false;
    scene.add(ring, disc);
    return { ring, disc };
  });
  return {
    update(volleys, time) {
      let n = 0;
      for (const v of volleys) {
        const k = Math.min(1, v.t / v.delay);
        for (const c of v.circles) {
          const m = pool[n++];
          if (!m) return;
          m.ring.visible = m.disc.visible = true;
          m.ring.position.set(c.x, 0.06, c.z);
          m.disc.position.set(c.x, 0.05, c.z);
          m.disc.scale.setScalar(radius * (0.12 + 0.88 * k));
          m.ring.material.opacity = 0.6 + Math.sin(time * 18) * 0.3;
        }
      }
      for (; n < pool.length; n++) pool[n].ring.visible = pool[n].disc.visible = false;
    },
  };
}

function makeShoveRing(scene) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#fff1d0', transparent: true, depthWrite: false }),
  );
  ring.visible = false;
  scene.add(ring);
  let age = 0, radius = 4;
  return {
    start(x, z, r) { ring.position.set(x, 0.12, z); radius = r; age = 0; ring.visible = true; },
    clear() { ring.visible = false; },
    update(dt) {
      if (!ring.visible) return;
      age += dt;
      const k = age / 0.3;
      if (k >= 1) { ring.visible = false; return; }
      ring.scale.setScalar(0.6 + (radius - 0.6) * (1 - (1 - k) * (1 - k)));
      ring.material.opacity = 0.85 * (1 - k);
    },
  };
}

export function createEffects(scene, config) {
  const particles = makeParticles(scene);
  const tracers = makeTracers(scene);
  const muzzle = makeMuzzle(scene);
  const arrows = makeArrows(scene);
  const markers = makeMarkers(scene, config.volley.radius);
  const shove = makeShoveRing(scene);
  const point = (x, y, z) => ({ x, y, z });

  return {
    tracer: tracers.add,
    muzzle: muzzle.fire,
    dust: particles.emit,
    shoveRing(x, z, r) {
      shove.start(x, z, r);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        particles.emit(x + Math.cos(a) * r * 0.55, 0.25, z + Math.sin(a) * r * 0.55, 1, { speed: 3, up: 1, size: 0.9, spread: 0.2 });
      }
    },
    // 궁수 → 표시한 원으로 날아가는 화살
    volleyArrows(volley) {
      for (const c of volley.circles) {
        for (let i = 0; i < 16; i++) {
          const o = volley.origins[Math.floor(Math.random() * volley.origins.length)] || c;
          const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * volley.radius;
          const dur = volley.delay * rand(0.94, 1.02);
          arrows.add(point(o.x + rand(-0.3, 0.3), 1.6, o.z), point(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r), dur, rand(9, 13));
        }
      }
    },
    // 경계 밖: 하늘에서 쏟아지는 화살
    rainArrows(x, z) {
      for (let i = 0; i < 6; i++) {
        const tx = x + rand(-2.6, 2.6), tz = z + rand(-2.6, 2.6);
        arrows.add(point(tx + rand(-2, 2), rand(11, 15), tz - rand(4, 7)), point(tx, 0, tz), rand(0.28, 0.45), 0);
      }
    },
    update(dt, time, game) {
      particles.update(dt);
      tracers.update(dt);
      muzzle.update(dt);
      shove.update(dt);
      arrows.update(dt, p => particles.emit(p.x, 0.1, p.z, 1, { speed: 0.6, up: 0.6, size: 0.4, life: 0.4 }));
      markers.update(game.volleys, time);
    },
    setPointScale(scale) { particles.material.uniforms.scale.value = scale; },
    clear() {
      particles.clear();
      tracers.clear();
      muzzle.clear();
      arrows.clear();
      shove.clear();
      markers.update([], 0);
    },
  };
}
