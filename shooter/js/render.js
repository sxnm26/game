// 3D 화면: 카메라, 적, 병사, 효과
import * as THREE from 'three';
import { createScenery } from './scenery.js';
import { createEffects } from './effects.js';
import { createUnits } from './units.js';
import { createSoldier } from './soldier.js';
import { rayCircle } from './rules.js';

const lerp = (a, b, t) => a + (b - a) * t;
const MUZZLE_HEIGHT = 1.32;

export function createView(canvas, config) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  // 스타일 파일과 상관없이 화면 크기에 고정 (캔버스가 스스로 커지는 일이 없게)
  Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 900);
  const scenery = createScenery(scene, config.field);
  const units = createUnits(scene, config);
  const soldier = createSoldier(scene, config);
  const effects = createEffects(scene, config);

  // 조준선: 자동은 30m(강한 거리)까지
  const aimGeo = new THREE.PlaneGeometry(0.07, 1, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const alpha = new Float32Array(aimGeo.attributes.position.count * 4);
  for (let i = 0; i < aimGeo.attributes.position.count; i++) {
    const z = aimGeo.attributes.position.getZ(i);
    alpha.set([1, 0.93, 0.75, 0.5 * (1 - z * 0.85)], i * 4);
  }
  aimGeo.setAttribute('color', new THREE.BufferAttribute(alpha, 4));
  const aimLine = new THREE.Mesh(aimGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  scene.add(aimLine);

  const size = new THREE.Vector2();
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.getSize(size);
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 76 : 58;
      camera.updateProjectionMatrix();
    }
    effects.setPointScale((h * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));
  }

  let trauma = 0;
  let time = 0;
  let aimDist = 24;
  let stepTimer = 0;
  const landed = new WeakSet();
  const from = new THREE.Vector3(), to = new THREE.Vector3(), v = new THREE.Vector3();
  const shake = amount => { trauma = Math.min(1, trauma + amount); };

  function handle(events, game) {
    const p = game.player;
    for (const ev of events) {
      switch (ev.type) {
        case 'shot': {
          const semi = ev.mode === 'semi';
          soldier.kick(ev.mode);
          soldier.muzzleWorld(from);
          const reach = Math.max(1.4, ev.length);
          to.set(ev.x + ev.dx * reach, MUZZLE_HEIGHT, ev.z + ev.dz * reach);
          effects.muzzle(from, { x: ev.dx, z: ev.dz }, semi);
          effects.tracer(from, to, semi ? { width: 0.11, life: 0.14, color: '#fff0a8' } : { width: 0.055, life: 0.08, color: '#ffbe55' });
          shake(semi ? 0.24 : 0.11);
          break;
        }
        case 'hit':
          effects.dust(ev.x, 1.15, ev.z, ev.killed ? 6 : 3, { speed: 1.8, up: 1.6, size: 0.42, life: 0.45, tint: ev.kind === 'shield' ? '#efe3bd' : '#cfb689' });
          if (ev.kind === 'shield' || ev.kind === 'cavalry') effects.dust(ev.x, 1.2, ev.z, 4, { speed: 4, up: 2, size: 0.14, life: 0.25, tint: '#fff2b0', gravity: 8, grow: 0 });
          break;
        case 'playerHit':
          shake(0.28 + ev.amount / 40);
          effects.dust(p.x, 1.1, p.z, 6, { speed: 2, size: 0.4 });
          break;
        case 'shove':
          soldier.shove();
          effects.shoveRing(ev.x, ev.z, config.player.shoveRadius);
          shake(0.4);
          break;
        case 'dodge':
          effects.dust(p.x, 0.2, p.z, 14, { spread: 0.5, speed: 2, size: 0.7 });
          break;
        case 'volleyLaunch':
          effects.volleyArrows(ev.volley);
          break;
        case 'volleyImpact':
          for (const c of ev.volley.circles) effects.dust(c.x, 0.2, c.z, 14, { spread: ev.volley.radius * 0.7, speed: 1.4, size: 0.7 });
          if (ev.volley.circles.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 7)) shake(0.25);
          break;
        case 'oobArrow':
          effects.rainArrows(ev.x, ev.z);
          break;
      }
    }
  }

  // 쓰러지는 먼지, 말발굽 먼지, 달리기 먼지
  function ambientDust(game, dt) {
    for (const c of game.corpses) {
      if (c.t >= config.corpse.fall && !landed.has(c)) {
        landed.add(c);
        const big = c.type === 'cavalry' ? 2 : 1;
        effects.dust(c.x + c.dirX * 1.1, 0.15, c.z + c.dirZ * 1.1, 5 * big, { spread: 0.45 * big, speed: 1.3, up: 0.7, size: 0.75, life: 0.8 });
      }
    }
    for (const e of game.enemies) {
      if (e.type === 'cavalry' && e.moving > 0 && Math.random() < dt * 14) {
        effects.dust(e.x, 0.15, e.z, 1, { spread: 0.5, speed: 0.6, up: 0.8, size: 0.9, life: 0.9 });
      }
    }
    stepTimer -= dt;
    const p = game.player;
    if (p.running && game.state === 'playing' && stepTimer <= 0) {
      stepTimer = 0.14;
      effects.dust(p.x, 0.1, p.z, 2, { speed: 0.7, up: 0.5, size: 0.45, life: 0.45 });
    }
  }

  function updateCamera(game, yaw, pitch, dt) {
    const p = game.player;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw);
    trauma = Math.max(0, trauma - dt * 2.2);
    const amp = trauma * trauma * 0.45;
    const height = lerp(3.8, 10.5, pitch), back = lerp(7.4, 9.4, pitch);
    const ahead = lerp(22, 9, pitch) * (camera.aspect < 1 ? 0.55 : 1); // 세로 화면은 병사를 버튼 위로 올린다
    camera.position.set(
      p.x - fx * back + (Math.random() - 0.5) * amp,
      height + (Math.random() - 0.5) * amp,
      p.z - fz * back + (Math.random() - 0.5) * amp,
    );
    camera.lookAt(p.x + fx * ahead, 0.7, p.z + fz * ahead);
    camera.updateMatrixWorld();
  }

  function project(x, y, z) {
    v.set(x, y, z).project(camera);
    renderer.getSize(size);
    return {
      x: ((v.x + 1) / 2) * size.x,
      y: ((1 - v.y) / 2) * size.y,
      visible: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1,
    };
  }

  // 조준선 위의 첫 번째 적 위치를 조준점으로
  function aimInfo(game, yaw, dt) {
    const p = game.player;
    const dx = Math.sin(yaw), dz = -Math.cos(yaw);
    let nearest = Infinity;
    for (const e of game.enemies) {
      const t = rayCircle(p.x, p.z, dx, dz, e.x, e.z, e.radius);
      if (t !== null && t < nearest) nearest = t;
    }
    const weapon = config.weapons[game.arsenal.mode];
    const onTarget = nearest <= weapon.range;
    const target = onTarget ? Math.min(45, Math.max(5, nearest)) : 24;
    aimDist += (target - aimDist) * Math.min(1, dt * 12);
    const point = project(p.x + dx * aimDist, MUZZLE_HEIGHT, p.z + dz * aimDist);
    const spread = game.arsenal.mode === 'auto' ? weapon.spread + game.arsenal.bloom : weapon.spread;
    return { x: point.x, y: point.y, onTarget, spread };
  }

  return {
    handle,
    project,
    reset() {
      effects.clear();
      soldier.reset();
      trauma = 0;
    },
    render(game, dt, aim) {
      resize();
      time += dt;
      const simDt = aim.frozen ? 0 : dt;
      updateCamera(game, aim.yaw, aim.pitch, simDt);
      soldier.update(game, simDt);
      units.update(game.enemies, game.corpses, game.time);
      ambientDust(game, simDt);
      effects.update(simDt, time, game);
      scenery.update(time, camera);

      const p = game.player;
      const range = game.arsenal.mode === 'auto' ? config.weapons.auto.falloffStart : 60;
      aimLine.position.set(p.x + Math.sin(aim.yaw) * 1.3, 0.05, p.z - Math.cos(aim.yaw) * 1.3);
      aimLine.rotation.y = Math.PI - aim.yaw;
      aimLine.scale.z = range - 1.3;
      aimLine.visible = game.state === 'playing';

      const info = aimInfo(game, aim.yaw, dt);
      renderer.render(scene, camera);
      return info;
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...units.stats() }),
  };
}
