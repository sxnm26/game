// 화면과 무관한 게임 규칙 (관통, 탄창, 웨이브)

const EPS = 1e-9;

// ── 관통 ────────────────────────────────────────────────
// power: 총알의 남은 관통력, cost: 적의 소모량, wound: 그 적에 쌓인 피해
export function hitEnemy(power, cost, wound = 0) {
  if (power >= cost) return { killed: true, power: power - cost, wound: cost };
  const total = wound + power;
  return { killed: total >= cost, power: 0, wound: Math.min(total, cost) };
}

export function powerAt(weapon, power, distance) {
  return distance > weapon.falloffStart ? Math.min(power, weapon.farPower) : power;
}

// XZ 평면에서 광선(방향은 단위 벡터)과 원의 교차. 진입 거리, 없으면 null
export function rayCircle(ox, oz, dx, dz, cx, cz, r) {
  const px = cx - ox, pz = cz - oz;
  const along = px * dx + pz * dz;
  const side2 = px * px + pz * pz - along * along;
  if (side2 > r * r) return null;
  const half = Math.sqrt(r * r - side2);
  if (along + half < 0) return null;
  return Math.max(0, along - half);
}

// 총알 한 발. targets 의 wound 를 갱신하고 {hits, length(탄 궤적 길이)} 를 돌려준다
export function traceShot(ox, oz, dx, dz, weapon, targets) {
  const found = [];
  for (const enemy of targets) {
    const t = rayCircle(ox, oz, dx, dz, enemy.x, enemy.z, enemy.radius);
    if (t !== null && t <= weapon.range) found.push({ enemy, t });
  }
  found.sort((a, b) => a.t - b.t);

  const hits = [];
  let power = weapon.power;
  let length = weapon.range;
  for (const { enemy, t } of found) {
    power = powerAt(weapon, power, t);
    const result = hitEnemy(power, enemy.cost, enemy.wound);
    enemy.wound = result.wound;
    power = result.power;
    hits.push({ enemy, t, killed: result.killed });
    if (power <= 0) {
      length = t;
      break;
    }
  }
  return { hits, length };
}

// ── 탄창 · 연사 · 장전 · 모드 전환 ──────────────────────
const SHOT_BUFFER = 0.12; // 반자동: 발사 직전 입력을 기억하는 시간

export function createArsenal(weapons) {
  return {
    mode: 'auto',
    ammo: { auto: weapons.auto.mag, semi: weapons.semi.mag },
    cooldown: 0,
    switchLeft: 0,
    reloadLeft: 0,
    bloom: 0,   // 연사로 늘어난 퍼짐(도)
    buffer: 0,
  };
}

// input: {fire, firePressed, reload, toggle}. 이번 프레임의 사건 목록을 돌려준다
export function stepArsenal(a, input, dt, cfg) {
  const events = [];

  if (input.toggle && a.switchLeft <= 0) {
    a.mode = a.mode === 'auto' ? 'semi' : 'auto';
    a.switchLeft = cfg.switchTime;
    a.reloadLeft = 0; // 전환하면 장전 취소
    a.bloom = 0;
    a.buffer = 0;
    events.push({ type: 'switch', mode: a.mode });
  }

  const w = cfg.weapons[a.mode];
  if (a.switchLeft > 0) {
    a.switchLeft -= dt;
    if (a.switchLeft < EPS) a.switchLeft = 0;
  }

  if (a.reloadLeft > 0) {
    a.reloadLeft -= dt;
    if (a.reloadLeft < EPS) {
      a.reloadLeft = 0;
      a.ammo[a.mode] = w.mag;
      events.push({ type: 'reloaded', mode: a.mode });
    }
  } else if (a.switchLeft <= 0 && a.ammo[a.mode] < w.mag && (input.reload || (cfg.autoReload && a.ammo[a.mode] === 0))) {
    a.reloadLeft = cfg.reloadTime;
    events.push({ type: 'reload', mode: a.mode });
  }

  if (input.firePressed && !w.holdToFire) a.buffer = SHOT_BUFFER;
  const wants = w.holdToFire ? input.fire || input.firePressed : a.buffer > 0;
  const blocked = a.switchLeft > 0 || a.reloadLeft > 0;

  if (!input.fire) a.bloom = Math.max(0, a.bloom - w.spreadRecover * dt);

  a.cooldown = Math.max(a.cooldown - dt, -dt);
  if (wants && !blocked && a.cooldown <= EPS) {
    if (a.ammo[a.mode] > 0) {
      a.ammo[a.mode]--;
      events.push({ type: 'shot', mode: a.mode, spread: Math.min(w.spreadMax, w.spread + a.bloom) });
      a.bloom = Math.min(w.spreadMax - w.spread, a.bloom + w.spreadPerShot);
      // 누르고 있을 때는 남은 시간을 이월해 초당 발사 수를 정확히 지킨다
      a.cooldown = (a.cooldown > -dt + EPS ? a.cooldown : 0) + 1 / w.rate;
      a.buffer = 0;
    } else if (input.firePressed) {
      events.push({ type: 'empty' });
    }
  }
  a.buffer = Math.max(0, a.buffer - dt);
  return events;
}

// ── 웨이브 ──────────────────────────────────────────────
export function waveSize(n, waves) {
  const { sizes, growth } = waves;
  if (n <= sizes.length) return sizes[n - 1];
  let size = sizes[sizes.length - 1];
  for (let i = sizes.length; i < n; i++) size = Math.round((size * growth) / 50) * 50;
  return size;
}

export function waveComposition(n, waves) {
  const total = waveSize(n, waves);
  const comp = { peasant: 0, shield: 0, archer: 0, cavalry: 0 };
  for (const type of ['shield', 'archer', 'cavalry']) {
    if (n >= waves.unlock[type]) comp[type] = Math.round(total * waves.ratio[type]);
  }
  comp.peasant = total - comp.shield - comp.archer - comp.cavalry;
  return comp;
}

// 종류를 고르게 섞은 등장 순서. 기병은 웨이브 후반부에만
export function spawnOrder(comp, rng) {
  const list = [];
  for (const [type, n] of Object.entries(comp)) {
    const [from, to] = type === 'cavalry' ? [0.5, 1] : [0, 1];
    for (let i = 0; i < n; i++) list.push({ type, at: from + ((to - from) * (i + rng())) / n });
  }
  return list.sort((a, b) => a.at - b.at).map(item => item.type);
}

export function isOutside(x, z, field) {
  return Math.abs(x) > field.width / 2 || Math.abs(z) > field.depth / 2;
}
