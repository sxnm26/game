// 플레이어: 현대식 장비를 갖춘 블록 병사와 소총
import * as THREE from 'three';

const COLORS = {
  uniform: '#59633f', pants: '#4a5236', vest: '#33382a', pouch: '#3f4532', pack: '#3a3d2d',
  helmet: '#48523a', skin: '#d9a47c', boot: '#211f1b', gun: '#1b1c1f', metal: '#3a3d42', glass: '#1d2b33',
};

export function createSoldier(scene, config) {
  const materials = {};
  const material = key => (materials[key] ||= new THREE.MeshLambertMaterial({ color: COLORS[key] }));
  function box(parent, [w, h, d], color, [x, y, z]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  // from→to 를 잇는 막대 (팔)
  function limb(parent, from, to, thick, color) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const mesh = box(parent, [thick, thick, a.distanceTo(b)], color, [0, 0, 0]);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.sub(a).normalize());
    return mesh;
  }
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const root = group(scene);
  const fallPivot = group(root);
  const rollPivot = group(fallPivot, 0, 0.85, 0);
  const body = group(rollPivot, 0, -0.85, 0);

  const legs = [0.14, -0.14].map(x => {
    const leg = group(body, x, 0.8, 0);
    box(leg, [0.22, 0.62, 0.24], 'pants', [0, -0.31, 0]);
    box(leg, [0.24, 0.19, 0.32], 'boot', [0, -0.71, 0.03]);
    return leg;
  });
  box(body, [0.54, 0.6, 0.3], 'uniform', [0, 1.1, 0]);
  box(body, [0.6, 0.42, 0.38], 'vest', [0, 1.17, 0]);
  box(body, [0.56, 0.1, 0.34], 'boot', [0, 0.83, 0]);
  for (const x of [-0.18, 0, 0.18]) box(body, [0.13, 0.15, 0.07], 'pouch', [x, 0.99, 0.21]);
  box(body, [0.44, 0.5, 0.22], 'pack', [0, 1.17, -0.29]);
  box(body, [0.3, 0.16, 0.08], 'pouch', [0, 1.05, -0.43]);
  box(body, [0.025, 0.42, 0.025], 'gun', [0.16, 1.6, -0.34]); // 무전 안테나
  box(body, [0.3, 0.29, 0.3], 'skin', [0, 1.59, 0]);
  box(body, [0.37, 0.2, 0.39], 'helmet', [0, 1.76, -0.01]);
  box(body, [0.31, 0.08, 0.05], 'glass', [0, 1.63, 0.16]);

  // 팔 + 소총 (조준 자세). 오른손은 -x
  const aim = group(body, 0, 1.34, 0);
  const rifle = group(aim, -0.17, -0.02, 0.42);
  box(rifle, [0.09, 0.14, 0.44], 'gun', [0, 0, 0]);
  box(rifle, [0.08, 0.09, 0.26], 'metal', [0, 0, 0.33]);
  box(rifle, [0.045, 0.045, 0.3], 'gun', [0, 0.015, 0.6]);
  box(rifle, [0.08, 0.13, 0.24], 'gun', [0, -0.03, -0.32]);
  box(rifle, [0.06, 0.08, 0.18], 'metal', [0, 0.11, 0]);
  const magazine = box(rifle, [0.07, 0.22, 0.11], 'metal', [0, -0.16, 0.08]);
  magazine.rotation.x = -0.18;
  const muzzle = group(rifle, 0, 0.015, 0.78);
  limb(aim, [-0.32, 0.02, -0.02], [-0.19, -0.1, 0.34], 0.15, 'uniform');
  limb(aim, [0.3, 0, -0.02], [-0.13, -0.08, 0.7], 0.14, 'uniform');

  // 적 무리에 가려져도 위치가 보이도록 가려진 부분만 윤곽색으로 덧그린다.
  // 병사보다 먼저 그려야(renderOrder) 자기 몸에 가린 부분은 칠해지지 않고, 스텐실로 한 번만 칠한다.
  const silhouette = new THREE.MeshBasicMaterial({
    color: '#63d4ff', opacity: 0.65, blending: THREE.CustomBlending, fog: false,
    depthFunc: THREE.GreaterDepth, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  const parts = [];
  root.traverse(o => o.isMesh && parts.push(o));
  const ghosts = parts.map(part => {
    part.renderOrder = 2;
    const ghost = new THREE.Mesh(part.geometry, silhouette);
    ghost.renderOrder = 1;
    part.add(ghost);
    return ghost;
  });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#1d1408', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  shadow.position.y = 0.036;
  scene.add(shadow);

  let phase = 0, recoil = 0, shoveT = 1, deathT = 0;
  const axis = new THREE.Vector3(), tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  return {
    kick(mode) { recoil = mode === 'semi' ? 1.3 : 0.8; },
    shove() { shoveT = 0; },
    reset() { recoil = 0; shoveT = 1; deathT = 0; },
    muzzleWorld(target) {
      root.updateMatrixWorld(true);
      return muzzle.getWorldPosition(target);
    },
    update(game, dt) {
      const p = game.player;
      const a = game.arsenal;
      root.position.set(p.x, 0, p.z);
      root.rotation.y = Math.PI - p.yaw;
      for (const ghost of ghosts) ghost.visible = game.state === 'playing';
      shadow.position.set(p.x, 0.036, p.z);

      const speed = Math.hypot(p.vx, p.vz);
      const walking = p.moving && game.state === 'playing';
      phase += dt * Math.min(speed, 9) * 2.1;
      const swing = walking ? Math.sin(phase) * 0.7 : 0;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      body.rotation.x = walking && p.running ? 0.16 : 0;
      body.position.y = -0.85 + (walking ? Math.abs(Math.sin(phase)) * 0.05 : 0);

      recoil = Math.max(0, recoil - dt * 9);
      shoveT += dt;
      const push = shoveT < 0.25 ? Math.sin((shoveT / 0.25) * Math.PI) : 0;
      const reload = a.reloadLeft > 0 ? 1 - a.reloadLeft / config.reloadTime : -1;
      const lowered = a.switchLeft > 0 ? Math.sin((1 - a.switchLeft / config.switchTime) * Math.PI) : 0;
      const ease = Math.min(1, dt * 14);
      const tiltX = reload >= 0 ? -0.35 : lowered * 0.7;
      const tiltZ = reload >= 0 ? 0.55 : 0;
      aim.rotation.x += (tiltX - aim.rotation.x) * ease;
      aim.rotation.z += (tiltZ - aim.rotation.z) * ease;
      aim.position.z = -recoil * 0.07 + push * 0.45;
      magazine.visible = !(reload > 0.18 && reload < 0.62);

      // 회피: 구르기
      if (p.dodgeLeft > 0 && game.state === 'playing') {
        const u = 1 - p.dodgeLeft / config.player.dodgeTime;
        tmp.set(p.dodgeX, 0, p.dodgeZ).applyAxisAngle(up, -(Math.PI - p.yaw));
        axis.set(tmp.z, 0, -tmp.x).normalize();
        rollPivot.quaternion.setFromAxisAngle(axis, u * Math.PI * 2);
        rollPivot.position.y = 0.85 - Math.sin(u * Math.PI) * 0.3;
      } else {
        rollPivot.quaternion.identity();
        rollPivot.position.y = 0.85;
      }

      // 쓰러짐
      deathT = game.state === 'over' ? deathT + dt : 0;
      const fall = Math.min(1, deathT / 0.6);
      fallPivot.rotation.x = -(Math.PI / 2) * fall * fall;
      fallPivot.position.y = 0.2 * fall;
    },
  };
}
