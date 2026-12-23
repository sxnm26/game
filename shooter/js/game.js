// 전투 시뮬레이션 (3D 화면과 무관). 좌표: -z 정면, +x 오른쪽
// 화면·소리는 game.drainEvents() 로 받은 사건을 보고 연출한다.
import { CONFIG } from './config.js';
import { traceShot, createArsenal, stepArsenal, waveSize, waveComposition, spawnOrder, isOutside } from './rules.js';

const CELL = 2; // 이웃 탐색용 격자 크기(m)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const weight = e => (e.type === 'cavalry' ? 4 : e.type === 'shield' ? 1.5 : 1);

export function createGame({ config = CONFIG, rng = Math.random } = {}) {
  const { field, player: P, outOfBounds: OOB, enemies: TYPES, volley: VOLLEY, waves: WAVES, corpse: CORPSE } = config;
  const limitX = field.width / 2 + OOB.margin;
  const limitZ = field.depth / 2 + OOB.margin;
  const rand = (a, b) => a + rng() * (b - a);
  const grid = new Map();

  let nextId = 1;
  let spawnCredit = 0;
  let volleyTimer = 1.5;
  let squad = null; // 방패병이 한 줄로 모이는 자리

  const game = {
    state: 'ready', // ready | playing | over
    phase: 'wave',  // wave | rest
    time: 0,
    restLeft: 0,
    kills: 0,
    wave: { number: 0, total: 0, queue: [] },
    player: newPlayer(),
    arsenal: createArsenal(config.weapons),
    enemies: [],
    corpses: [],
    volleys: [],
    events: [],
  };

  function newPlayer() {
    return {
      x: 0, z: 0, vx: 0, vz: 0, yaw: 0, hp: P.hp, moving: false, running: false,
      dodgeLeft: 0, dodgeCd: 0, dodgeX: 0, dodgeZ: 0, shoveCd: 0, grace: 0, oobTime: 0, oobTick: 0,
    };
  }

  const emit = (type, data = {}) => game.events.push({ ...data, type });

  function drainEvents() {
    const out = game.events;
    game.events = [];
    return out;
  }

  // ── 시작 · 웨이브 ─────────────────────────────────────
  function start() {
    Object.assign(game, {
      state: 'playing', time: 0, kills: 0,
      enemies: [], corpses: [], volleys: [], events: [],
      player: newPlayer(), arsenal: createArsenal(config.weapons),
    });
    volleyTimer = 1.5;
    startWave(1);
  }

  function startWave(n) {
    game.wave = { number: n, total: waveSize(n, WAVES), queue: spawnOrder(waveComposition(n, WAVES), rng) };
    game.phase = 'wave';
    game.restLeft = 0;
    spawnCredit = 0;
    squad = null;
    const unlocked = Object.keys(WAVES.unlock).find(type => WAVES.unlock[type] === n);
    emit('waveStart', { number: n, unlocked });
  }

  function spawnEnemy(type, x, z) {
    const base = TYPES[type];
    const enemy = {
      id: nextId++, type, x, z, kx: 0, kz: 0, heading: 0,
      speed: base.speed * rand(0.9, 1.1), radius: base.radius, cost: base.cost, wound: 0,
      state: type === 'cavalry' ? 'flank' : 'move', timer: 0, cooldown: 0, stun: 0, flash: 0,
      lane: x, approach: rand(-1, 1), passed: false, ready: false, release: 0,
      side: x >= 0 ? 1 : -1, flank: rand(22, 32), flankZ: rand(-6, 4),
      moving: 0, phase: rand(0, Math.PI * 2), variant: rng(),
    };
    game.enemies.push(enemy);
    return enemy;
  }

  // 대기열에서 한 명을 정면 지평선에 내보낸다
  function spawnNext() {
    const type = game.wave.queue.shift();
    const [farZ, nearZ] = WAVES.spawnZ;
    const half = WAVES.spawnX;
    let x = rand(-half, half);
    let z = rand(farZ, nearZ);
    if (type === 'shield') {
      if (!squad || squad.count >= squad.size) squad = { x: rand(-half + 8, half - 8), size: 5 + Math.floor(rng() * 4), count: 0 };
      x = squad.x + (squad.count - (squad.size - 1) / 2) * 1.35;
      z = nearZ + rand(-0.4, 0.4);
      squad.count++;
    } else if (type === 'peasant' && squad && rng() < 0.35) {
      x = squad.x + rand(-4, 4); // 방패 뒤를 따라간다
      z = nearZ - rand(2, 9);
    } else if (type === 'archer') {
      x = rand(-half * 0.8, half * 0.8);
      z = farZ + rand(-8, 4);
    } else if (type === 'cavalry') {
      x = (rng() < 0.5 ? -1 : 1) * rand(half * 0.85, half + 12);
      z = nearZ + rand(-10, 5);
    }
    spawnEnemy(type, x, z);
  }

  function updateWave(dt) {
    if (game.phase === 'rest') {
      game.restLeft -= dt;
      if (game.restLeft <= 0) startWave(game.wave.number + 1);
      return;
    }
    const { queue, number } = game.wave;
    spawnCredit = Math.min(spawnCredit + WAVES.spawnRate * dt, WAVES.spawnRate / 4);
    while (spawnCredit >= 1 && queue.length && game.enemies.length < WAVES.maxAlive) {
      spawnNext();
      spawnCredit -= 1;
    }
    if (!queue.length && !game.enemies.length) {
      game.phase = 'rest';
      game.restLeft = WAVES.restTime;
      emit('waveClear', { number });
    }
  }

  // ── 플레이어 ──────────────────────────────────────────
  function updatePlayer(dt, input) {
    const p = game.player;
    if (input.yaw !== undefined) p.yaw = input.yaw;
    const fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw); // 바라보는 방향
    let mx = input.moveX || 0, my = input.moveY || 0;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const wx = -fz * mx + fx * my;
    const wz = fx * mx + fz * my;

    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    p.shoveCd = Math.max(0, p.shoveCd - dt);
    p.grace = Math.max(0, p.grace - dt);

    if (input.dodge && p.dodgeCd <= 0) {
      const len = Math.hypot(wx, wz);
      p.dodgeX = len > 0.1 ? wx / len : -fx; // 입력이 없으면 뒤로
      p.dodgeZ = len > 0.1 ? wz / len : -fz;
      p.dodgeLeft = P.dodgeTime;
      p.dodgeCd = P.dodgeCooldown;
      emit('dodge');
    }

    const oldX = p.x, oldZ = p.z;
    if (p.dodgeLeft > 0) {
      const step = Math.min(dt, p.dodgeLeft);
      const speed = P.dodgeDistance / P.dodgeTime;
      p.x += p.dodgeX * speed * step;
      p.z += p.dodgeZ * speed * step;
      p.dodgeLeft -= step;
      if (p.dodgeLeft < 1e-9) p.dodgeLeft = 0;
    } else {
      const speed = input.run ? P.runSpeed : P.walkSpeed;
      p.x += wx * speed * dt;
      p.z += wz * speed * dt;
    }
    p.x = clamp(p.x, -limitX, limitX);
    p.z = clamp(p.z, -limitZ, limitZ);
    p.vx = (p.x - oldX) / dt;
    p.vz = (p.z - oldZ) / dt;
    p.moving = Math.hypot(p.vx, p.vz) > 0.5;
    p.running = p.moving && !!input.run;

    if (input.shove && p.shoveCd <= 0) shove(fx, fz);

    for (const ev of stepArsenal(game.arsenal, input, dt, config)) {
      if (ev.type === 'shot') fire(ev);
      else emit(ev.type, { mode: ev.mode });
    }
    updateOutOfBounds(dt);
  }

  function shove(fx, fz) {
    const p = game.player;
    p.shoveCd = P.shoveCooldown;
    for (const e of game.enemies) {
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
      if (d > P.shoveRadius + e.radius) continue;
      const speed = P.shoveSpeed * (e.type === 'cavalry' ? 0.6 : 1);
      e.kx = (d > 0.01 ? dx / d : fx) * speed;
      e.kz = (d > 0.01 ? dz / d : fz) * speed;
      e.stun = P.shoveStun;
      if (e.type === 'cavalry') { e.state = 'pass'; e.timer = 0.8; }
      else if (e.state === 'windup') e.state = 'move';
    }
    emit('shove', { x: p.x, z: p.z });
  }

  function fire(shot) {
    const p = game.player;
    const angle = p.yaw + ((rng() + rng() - 1) * shot.spread * Math.PI) / 180;
    const dx = Math.sin(angle), dz = -Math.cos(angle);
    const { hits, length } = traceShot(p.x, p.z, dx, dz, config.weapons[shot.mode], game.enemies);
    emit('shot', { mode: shot.mode, x: p.x, z: p.z, dx, dz, length });
    for (const { enemy, t, killed } of hits) {
      emit('hit', { kind: enemy.type, x: p.x + dx * t, z: p.z + dz * t, dx, dz, killed });
      if (killed) {
        killEnemy(enemy, dx, dz);
      } else {
        enemy.flash = 0.12;
        enemy.kx += dx * 2.5;
        enemy.kz += dz * 2.5;
      }
    }
  }

  function killEnemy(enemy, dirX, dirZ) {
    const i = game.enemies.indexOf(enemy);
    if (i < 0) return;
    game.enemies[i] = game.enemies[game.enemies.length - 1];
    game.enemies.pop();
    game.kills++;
    const len = Math.hypot(dirX, dirZ) || 1;
    game.corpses.push({
      type: enemy.type, x: enemy.x, z: enemy.z, heading: enemy.heading, variant: enemy.variant,
      dirX: dirX / len, dirZ: dirZ / len, t: 0,
    });
    if (game.corpses.length > CORPSE.max) game.corpses.shift();
    emit('kill', { kind: enemy.type, x: enemy.x, z: enemy.z });
  }

  function damagePlayer(amount, source, x, z) {
    const p = game.player;
    if (game.state !== 'playing' || p.dodgeLeft > 0) return false;
    if (source === 'melee') {
      if (p.grace > 0) return false;
      p.grace = P.meleeGrace;
    }
    p.hp = Math.max(0, p.hp - amount);
    emit('playerHit', { amount, source, x, z });
    if (p.hp <= 0) {
      game.state = 'over';
      emit('gameOver', { kills: game.kills, wave: game.wave.number });
    }
    return true;
  }

  function updateOutOfBounds(dt) {
    const p = game.player;
    if (!isOutside(p.x, p.z, field)) {
      p.oobTime = 0;
      p.oobTick = 0;
      return;
    }
    p.oobTime += dt;
    if (p.oobTime < OOB.grace) return;
    p.oobTick -= dt;
    if (p.oobTick <= 0) {
      p.oobTick += OOB.interval;
      damagePlayer(OOB.damage, 'arrows');
      emit('oobArrow', { x: p.x, z: p.z });
    }
  }

  // ── 적 ────────────────────────────────────────────────
  const cellKey = (i, j) => (i + 512) * 4096 + (j + 512);

  function buildGrid() {
    grid.clear();
    for (const e of game.enemies) {
      const key = cellKey(Math.floor(e.x / CELL), Math.floor(e.z / CELL));
      const list = grid.get(key);
      if (list) list.push(e);
      else grid.set(key, [e]);
    }
  }

  function forNear(x, z, reach, fn) {
    const x1 = Math.floor((x + reach) / CELL), z1 = Math.floor((z + reach) / CELL);
    for (let i = Math.floor((x - reach) / CELL); i <= x1; i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= z1; j++) {
        const list = grid.get(cellKey(i, j));
        if (list) for (const e of list) fn(e);
      }
    }
  }

  function face(e, dx, dz, dt) {
    const diff = Math.atan2(dx, dz) - e.heading;
    e.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 10);
  }

  // 바로 앞에 방패병이 있으면 앞지르지 않고 뒤에 붙어 간다
  function coverSpeed(e, speed) {
    let result = speed;
    forNear(e.x, e.z + 1.5, 1.5, other => {
      const ahead = other.z - e.z;
      if (other.type === 'shield' && ahead > 0 && ahead < 3 && Math.abs(other.x - e.x) < 1.1) {
        result = Math.min(result, other.moving);
      }
    });
    return result;
  }

  function updateFoot(e, dt) {
    const p = game.player;
    const cfg = TYPES[e.type];
    const dx = p.x - e.x, dz = p.z - e.z;
    const dist = Math.hypot(dx, dz);
    if (dz < -1.5) e.passed = true; // 플레이어를 지나쳤다
    else if (dz > 3) e.passed = false;
    const reach = cfg.reach + P.radius;

    if (e.state === 'windup') {
      e.timer -= dt;
      face(e, dx, dz, dt);
      if (e.timer <= 0) {
        if (dist < reach + 0.5) damagePlayer(cfg.damage, 'melee', e.x, e.z);
        e.state = 'move';
        e.cooldown = cfg.cooldown;
      }
      return;
    }
    if (dist < reach) {
      e.ready = false;
      face(e, dx, dz, dt);
      if (e.cooldown <= 0) {
        e.state = 'windup';
        e.timer = cfg.windup;
      }
      return;
    }
    if (e.type === 'archer') {
      e.ready = dist <= cfg.range && dist > 6 && !e.passed;
      if (e.ready) {
        face(e, dx, dz, dt);
        return;
      }
    }

    let tx = dx, tz = dz;
    if (!e.passed && dist > 2.6) {
      if (dz > 25) { // 멀리서는 넓게 퍼진 채 전진
        const lane = p.x + e.lane * Math.min(1, dz / 55);
        tx = clamp((lane - e.x) / 12, -0.7, 0.7);
        tz = 1;
      } else {       // 가까워지면 정면 반원 안의 자기 자리로
        const a = e.approach * 1.4;
        tx = p.x + Math.sin(a) * 1.2 - e.x;
        tz = p.z - Math.cos(a) * 1.2 - e.z;
      }
    }
    const len = Math.hypot(tx, tz) || 1;
    let speed = e.speed * (dist > 45 ? 1.3 : 1);
    if (e.type !== 'shield' && !e.passed && dist > 18) speed = coverSpeed(e, speed);
    e.x += (tx / len) * speed * dt;
    e.z += (tz / len) * speed * dt;
    e.moving = speed;
    face(e, tx, tz, dt);
  }

  // 기병: 옆으로 돌아간 뒤(flank) 돌진(charge), 지나치면(pass) 다시 돌아온다
  function updateCavalry(e, dt) {
    const p = game.player;
    const cfg = TYPES.cavalry;
    const dx = p.x - e.x, dz = p.z - e.z;
    let tx = dx, tz = dz, turn = cfg.turnRate;

    if (e.state === 'flank') {
      tx = p.x + e.side * e.flank - e.x;
      tz = p.z + e.flankZ - e.z;
      turn *= 1.6;
      if (Math.hypot(tx, tz) < 6 || e.z > p.z - 12) e.state = 'charge';
    } else if (e.state === 'pass') {
      e.timer -= dt;
      if (e.timer <= 0) e.state = 'charge';
    }
    if (e.state !== 'pass') {
      const diff = Math.atan2(tx, tz) - e.heading;
      e.heading += clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), -turn * dt, turn * dt);
    }
    e.x += Math.sin(e.heading) * e.speed * dt;
    e.z += Math.cos(e.heading) * e.speed * dt;
    e.moving = e.speed;

    if (e.state === 'charge' && Math.hypot(p.x - e.x, p.z - e.z) < cfg.reach + P.radius) {
      damagePlayer(cfg.damage, 'cavalry', e.x, e.z);
      e.state = 'pass';
      e.timer = 1.1;
    }
  }

  function updateEnemies(dt) {
    const decay = Math.exp(-6 * dt);
    for (const e of game.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      e.cooldown = Math.max(0, e.cooldown - dt);
      e.release = Math.max(0, e.release - dt);
      if (e.kx || e.kz) { // 밀려남
        e.x += e.kx * dt;
        e.z += e.kz * dt;
        e.kx *= decay;
        e.kz *= decay;
        if (Math.abs(e.kx) + Math.abs(e.kz) < 0.05) e.kx = e.kz = 0;
      }
      if (e.stun > 0) {
        e.stun -= dt;
        e.moving = 0;
        e.ready = false;
        continue;
      }
      e.moving = 0;
      if (e.type === 'cavalry') updateCavalry(e, dt);
      else updateFoot(e, dt);
    }
  }

  function shift(e, mx, mz, frontLimit) {
    const before = e.z;
    e.x += mx;
    e.z += mz;
    // 아직 지나치지 않은 적은 밀려도 플레이어 뒤로 넘어가지 않는다
    if (!e.passed && e.type !== 'cavalry' && before <= frontLimit && e.z > frontLimit) e.z = frontLimit;
  }

  function separate(dt) {
    const p = game.player;
    const frontLimit = p.z + 0.2; // 옆까지만 — 등 뒤에 쌓이면 카메라를 가린다
    for (const a of game.enemies) {
      forNear(a.x, a.z, a.radius + 0.9, b => {
        if (b.id <= a.id) return;
        const dx = b.x - a.x, dz = b.z - a.z, min = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) return;
        const d = Math.sqrt(d2);
        const nx = d ? dx / d : 1, nz = d ? dz / d : 0;
        const over = min - d, wa = weight(a), wb = weight(b), total = wa + wb;
        shift(a, -nx * over * (wb / total), -nz * over * (wb / total), frontLimit);
        shift(b, nx * over * (wa / total), nz * over * (wa / total), frontLimit);
      });
    }
    if (p.dodgeLeft > 0) return; // 회피 중에는 적 사이를 빠져나간다
    let px = 0, pz = 0;
    forNear(p.x, p.z, P.radius + 1, e => {
      const dx = e.x - p.x, dz = e.z - p.z, min = e.radius + P.radius, d = Math.hypot(dx, dz);
      if (d >= min || d === 0) return;
      const over = min - d;
      shift(e, (dx / d) * over * 0.8, (dz / d) * over * 0.8, frontLimit);
      px -= (dx / d) * over * 0.2;
      pz -= (dz / d) * over * 0.2;
    });
    // 플레이어는 떠밀리지 않고, 무리 속으로 걸어 들어갈 때만 느려진다
    const mx = p.vx * dt, mz = p.vz * dt, moved = Math.hypot(mx, mz);
    if (moved > 0) {
      const ux = mx / moved, uz = mz / moved;
      const cut = Math.min(Math.max(0, -(px * ux + pz * uz)), moved * 0.7);
      p.x -= ux * cut;
      p.z -= uz * cut;
    }
  }

  // ── 궁수의 화살비 ─────────────────────────────────────
  function launchVolley(archers) {
    const p = game.player;
    const n = clamp(Math.ceil(archers.length / VOLLEY.archersPerCircle), 1, VOLLEY.maxCircles);
    const circles = [];
    for (let i = 0; i < n; i++) {
      let x = p.x + p.vx * VOLLEY.delay * 0.4; // 첫 번째는 플레이어를 겨냥
      let z = p.z + p.vz * VOLLEY.delay * 0.4;
      if (i > 0) {
        const r = VOLLEY.radius + Math.sqrt(rng()) * VOLLEY.scatter, a = rand(0, Math.PI * 2);
        x = p.x + Math.cos(a) * r;
        z = p.z + Math.sin(a) * r;
      }
      circles.push({ x: clamp(x, -limitX, limitX), z: clamp(z, -limitZ, limitZ) });
    }
    const origins = [];
    for (let i = 0; i < Math.min(archers.length, 8 * n); i++) {
      const a = archers[Math.floor(rng() * archers.length)];
      origins.push({ x: a.x, z: a.z });
    }
    for (const a of archers) a.release = 0.5;
    const volley = { t: 0, delay: VOLLEY.delay, radius: VOLLEY.radius, circles, origins };
    game.volleys.push(volley);
    emit('volleyLaunch', { volley });
  }

  function updateVolleys(dt) {
    const archers = game.enemies.filter(e => e.type === 'archer' && e.ready);
    if (archers.length) {
      volleyTimer -= dt;
      if (volleyTimer <= 0) {
        launchVolley(archers);
        volleyTimer = VOLLEY.interval;
      }
    } else {
      volleyTimer = Math.min(volleyTimer, 1.5);
    }
    const p = game.player;
    for (let i = game.volleys.length - 1; i >= 0; i--) {
      const v = game.volleys[i];
      v.t += dt;
      if (v.t < v.delay) continue;
      game.volleys.splice(i, 1);
      const struck = v.circles.find(c => Math.hypot(c.x - p.x, c.z - p.z) < v.radius + P.radius * 0.4);
      if (struck) damagePlayer(VOLLEY.damage, 'volley', struck.x, struck.z);
      emit('volleyImpact', { volley: v });
    }
  }

  function updateCorpses(dt) {
    const life = CORPSE.fall + CORPSE.lie + CORPSE.sink;
    for (const c of game.corpses) c.t += dt;
    while (game.corpses.length && game.corpses[0].t >= life) game.corpses.shift();
  }

  // input: {moveX, moveY, run, yaw, fire, firePressed, reload, toggle, dodge, shove}
  function update(dt, input = {}) {
    if (game.state !== 'playing') {
      updateCorpses(dt);
      return;
    }
    game.time += dt;
    updatePlayer(dt, input);
    if (game.state !== 'playing') return;
    updateWave(dt);
    buildGrid();
    updateEnemies(dt);
    separate(dt);
    updateVolleys(dt);
    updateCorpses(dt);
  }

  return Object.assign(game, { start, startWave, update, spawnEnemy, killEnemy, damagePlayer, drainEvents });
}
