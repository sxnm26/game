// 적과 시체를 InstancedMesh 하나(상자)로 그린다. 드로 콜: 적 1 + 그림자 1
import * as THREE from 'three';
import { MODELS, BANNER, VARIANTS, BANNER_COLORS } from './models.js';

const MAX_BOXES = 10000;
const MAX_SHADOWS = 520;
const WHITE = [1, 1, 1];

export function createUnits(scene, config) {
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX_BOXES);
  boxes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  boxes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_BOXES * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const shadows = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#1d1408', transparent: true, opacity: 0.3, depthWrite: false }),
    MAX_SHADOWS,
  );
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  boxes.frustumCulled = shadows.frustumCulled = false;
  scene.add(shadows, boxes);

  const rgbCache = new Map();
  const tmpColor = new THREE.Color();
  function rgb(hex) {
    let c = rgbCache.get(hex);
    if (!c) {
      tmpColor.set(hex);
      rgbCache.set(hex, (c = [tmpColor.r, tmpColor.g, tmpColor.b]));
    }
    return c;
  }

  // 부품 정의를 계산하기 좋은 형태로
  const compile = (parts, pivots) => parts.map(p => {
    const pivot = pivots[p.role] || null;
    return {
      role: p.role, color: p.color, pivot,
      sx: p.size[0], sy: p.size[1], sz: p.size[2],
      x: p.pos[0], y: p.pos[1], z: p.pos[2],
      dx: pivot ? p.pos[0] - pivot[0] : 0, dy: pivot ? p.pos[1] - pivot[1] : 0, dz: pivot ? p.pos[2] - pivot[2] : 0,
    };
  });
  const compiled = Object.fromEntries(Object.entries(MODELS).map(([type, m]) => [type, compile(m.parts, m.pivots)]));
  const bannerParts = compile(BANNER, {});

  const out = boxes.instanceMatrix.array;
  const outColor = boxes.instanceColor.array;
  let n = 0;
  const rot = new Float64Array(9); // 유닛 회전 (행 우선)
  let bx = 0, by = 0, bz = 0;
  const angles = { legL: 0, legR: 0, armO: 0, armW: 0, hlFL: 0, hlFR: 0, hlBL: 0, hlBR: 0, body: 0, horse: 0 };

  function writePart(p, color, whiten) {
    if (n >= MAX_BOXES) return;
    const angle = angles[p.role];
    let c = 1, s = 0, ox = p.x, oy = p.y, oz = p.z;
    if (angle !== 0 && p.pivot) {
      c = Math.cos(angle); s = Math.sin(angle);
      ox = p.pivot[0] + p.dx;
      oy = p.pivot[1] + c * p.dy - s * p.dz;
      oz = p.pivot[2] + s * p.dy + c * p.dz;
    }
    const r = rot, o = n * 16;
    const a = c * p.sy, b = s * p.sy, d = -s * p.sz, e = c * p.sz;
    out[o] = r[0] * p.sx; out[o + 1] = r[3] * p.sx; out[o + 2] = r[6] * p.sx; out[o + 3] = 0;
    out[o + 4] = r[1] * a + r[2] * b; out[o + 5] = r[4] * a + r[5] * b; out[o + 6] = r[7] * a + r[8] * b; out[o + 7] = 0;
    out[o + 8] = r[1] * d + r[2] * e; out[o + 9] = r[4] * d + r[5] * e; out[o + 10] = r[7] * d + r[8] * e; out[o + 11] = 0;
    out[o + 12] = r[0] * ox + r[1] * oy + r[2] * oz + bx;
    out[o + 13] = r[3] * ox + r[4] * oy + r[5] * oz + by;
    out[o + 14] = r[6] * ox + r[7] * oy + r[8] * oz + bz;
    out[o + 15] = 1;
    const k = n * 3;
    outColor[k] = color[0] + (WHITE[0] - color[0]) * whiten;
    outColor[k + 1] = color[1] + (WHITE[1] - color[1]) * whiten;
    outColor[k + 2] = color[2] + (WHITE[2] - color[2]) * whiten;
    n++;
  }

  function writeModel(type, variant, whiten) {
    const list = VARIANTS[type];
    const palette = list[Math.floor(variant * list.length) % list.length];
    for (const p of compiled[type]) {
      writePart(p, rgb(p.color[0] === '@' ? palette[p.color.slice(1)] : p.color), whiten);
    }
    if (type === 'peasant' && variant > 0.955) {
      const flag = BANNER_COLORS[Math.floor(variant * 1000) % BANNER_COLORS.length];
      for (const p of bannerParts) writePart(p, rgb(p.color === '@banner' ? flag : p.color), whiten);
    }
  }

  const m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4(), axis = new THREE.Vector3();
  function useMatrix(m) {
    const e = m.elements;
    rot[0] = e[0]; rot[1] = e[4]; rot[2] = e[8];
    rot[3] = e[1]; rot[4] = e[5]; rot[5] = e[9];
    rot[6] = e[2]; rot[7] = e[6]; rot[8] = e[10];
  }
  // Ry(heading) * Rx(-lean)
  function upright(heading, lean) {
    const c = Math.cos(heading), s = Math.sin(heading), cl = Math.cos(lean), sl = Math.sin(lean);
    rot[0] = c; rot[1] = -s * sl; rot[2] = s * cl;
    rot[3] = 0; rot[4] = cl; rot[5] = sl;
    rot[6] = -s; rot[7] = -c * sl; rot[8] = c * cl;
  }

  let shadowCount = 0;
  const shadowMatrix = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const sp = new THREE.Vector3(), ss = new THREE.Vector3();
  function shadow(x, z, sx, sz, heading) {
    if (shadowCount >= MAX_SHADOWS) return;
    q.setFromAxisAngle(up, heading);
    shadows.setMatrixAt(shadowCount++, shadowMatrix.compose(sp.set(x, 0.035, z), q, ss.set(sx, 1, sz)));
  }

  function alive(e, time) {
    const cfg = config.enemies[e.type];
    const walking = e.moving > 0.3;
    const phase = time * e.speed * 2.3 + e.phase;
    for (const k in angles) angles[k] = 0;
    let lift = 0;
    if (e.type === 'cavalry') {
      if (walking) {
        const g = phase * 0.55;
        angles.hlFL = Math.sin(g) * 0.75; angles.hlFR = Math.sin(g + 0.6) * 0.75;
        angles.hlBL = Math.sin(g + 2.3) * 0.75; angles.hlBR = Math.sin(g + 2.9) * 0.75;
        lift = Math.abs(Math.sin(g)) * 0.12;
      }
    } else {
      const swing = walking ? Math.sin(phase) * 0.65 : 0;
      angles.legL = swing; angles.legR = -swing;
      angles.armO = -swing * 0.55; angles.armW = swing * 0.25;
      if (e.state === 'windup') angles.armW = -1.1 * (1 - e.timer / cfg.windup);
      else if (e.cooldown > cfg.cooldown - 0.2) angles.armW = 1.25;
      if (e.type === 'archer' && e.ready) {
        angles.armO = -1.5;
        angles.armW = e.release > 0 ? -0.9 : -1.35;
      }
    }
    const lean = e.flash * 1.8 + (e.stun > 0 ? 0.28 : 0);
    upright(e.heading, lean);
    bx = e.x; by = lift; bz = e.z;
    writeModel(e.type, e.variant, Math.min(0.75, e.flash * 7));
    if (e.type === 'cavalry') shadow(e.x, e.z, 0.6, 1.3, e.heading);
    else shadow(e.x, e.z, e.radius * 1.05, e.radius * 1.05, 0);
  }

  function corpse(c) {
    const { fall, lie, sink } = config.corpse;
    const u = Math.min(1, c.t / fall);
    const tilt = (Math.PI / 2) * u * u;
    const sunk = Math.max(0, c.t - fall - lie) / sink;
    for (const k in angles) angles[k] = 0;
    if (c.type === 'cavalry') {
      // 말은 옆으로 쓰러진다
      const side = c.variant < 0.5 ? 1 : -1;
      useMatrix(m4.makeRotationY(c.heading).multiply(m4b.makeRotationZ(side * tilt)));
      by = Math.sin(tilt) * 0.34;
    } else {
      // 총알이 날아온 반대쪽(뒤)으로 넘어진다
      axis.set(c.dirZ, 0, -c.dirX);
      useMatrix(m4.makeRotationAxis(axis, tilt).multiply(m4b.makeRotationY(c.heading)));
      by = Math.sin(tilt) * 0.14;
      angles.armO = angles.armW = -0.6 * u;
      angles.legL = -0.25 * u; angles.legR = 0.15 * u;
    }
    bx = c.x + c.dirX * 0.6 * u;
    bz = c.z + c.dirZ * 0.6 * u;
    by -= sunk * 0.9;
    writeModel(c.type, c.variant, 0);
  }

  return {
    update(enemies, corpses, time) {
      n = 0;
      shadowCount = 0;
      for (const e of enemies) alive(e, time);
      for (const c of corpses) corpse(c);
      boxes.count = n;
      shadows.count = shadowCount;
      for (const [attr, size] of [[boxes.instanceMatrix, 16], [boxes.instanceColor, 3]]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, Math.max(1, n) * size);
        attr.needsUpdate = true;
      }
      shadows.instanceMatrix.needsUpdate = true;
    },
    stats: () => ({ boxes: n }),
  };
}
