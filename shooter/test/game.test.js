import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/game.js';
import { CONFIG } from '../js/config.js';
import { mulberry32 } from './helpers.js';

const DT = 1 / 60;

function newGame(seed = 1) {
  const g = createGame({ rng: mulberry32(seed) });
  g.start();
  return g;
}
// 웨이브 등장 없이 원하는 적만 놓고 시험하는 상태
function arena(seed = 1) {
  const g = newGame(seed);
  g.wave.queue.length = 0;
  g.phase = 'rest';
  g.restLeft = Infinity;
  g.drainEvents();
  return g;
}
// input 은 객체이거나 (프레임 번호) => 객체. 그동안의 사건을 돌려준다
function run(g, seconds, input = {}) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    g.update(DT, typeof input === 'function' ? input(i) : input);
    events.push(...g.drainEvents());
  }
  return events;
}
function still(g, type, x, z) {
  const e = g.spawnEnemy(type, x, z);
  e.speed = 0;
  return e;
}
const has = (events, type) => events.some(e => e.type === type);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const semiMode = g => run(g, 0.6, i => ({ toggle: i === 0 }));

test('시작하면 웨이브 1, 50명', () => {
  const g = newGame();
  assert.equal(g.state, 'playing');
  assert.equal(g.wave.number, 1);
  assert.equal(g.wave.total, 50);
  assert.equal(g.player.hp, 100);
});

test('웨이브 1의 50명은 모두 정면 먼 곳에서 농민병으로 나온다', () => {
  const g = newGame();
  run(g, 3);
  assert.equal(g.enemies.length, 50);
  assert.ok(g.enemies.every(e => e.type === 'peasant'));
  assert.ok(g.enemies.every(e => e.z < -45), '모두 45m 이상 앞');
  const xs = g.enemies.map(e => e.x);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 40, '넓게 퍼져 있다');
});

test('동시에 살아 있는 적은 250명까지, 쓰러진 만큼 채운다', () => {
  const g = newGame();
  g.startWave(4);
  run(g, 9);
  assert.equal(g.enemies.length, 250);
  assert.equal(g.wave.queue.length, 750);
  for (let i = 0; i < 30; i++) g.killEnemy(g.enemies[0], 0, -1);
  run(g, 1.5);
  assert.equal(g.enemies.length, 250);
  assert.equal(g.wave.queue.length, 720);
  assert.equal(g.kills, 30);
});

test('정면의 농민병을 쏘면 처치 수가 오르고, 시체는 누워 있다가 가라앉아 사라진다', () => {
  const g = arena();
  still(g, 'peasant', 0, -10);
  const events = run(g, DT, { fire: true, firePressed: true });
  assert.ok(has(events, 'shot') && has(events, 'kill'));
  assert.equal(g.kills, 1);
  assert.equal(g.enemies.length, 0);
  assert.equal(g.corpses.length, 1);
  run(g, CONFIG.corpse.fall + CONFIG.corpse.lie);
  assert.equal(g.corpses.length, 1);
  run(g, CONFIG.corpse.sink + 0.2);
  assert.equal(g.corpses.length, 0);
});

test('바라보는 방향(yaw)으로 쏜다', () => {
  const g = arena();
  const right = still(g, 'peasant', 10, 0);
  run(g, DT, { yaw: Math.PI / 2, fire: true, firePressed: true });
  assert.equal(g.kills, 1);
  assert.equal(g.enemies.includes(right), false);
});

test('반자동은 일렬의 농민병 4명을 뚫는다', () => {
  const g = arena();
  semiMode(g);
  for (const z of [-8, -10, -12, -14, -16]) still(g, 'peasant', 0, z);
  run(g, DT, { firePressed: true, fire: true });
  assert.equal(g.kills, 4);
  assert.equal(g.enemies.length, 1);
});

test('자동 한 발은 방패병에서 멈춘다', () => {
  const g = arena();
  still(g, 'shield', 0, -8);
  still(g, 'peasant', 0, -10);
  run(g, DT, { fire: true, firePressed: true });
  assert.equal(g.kills, 1);
  assert.equal(g.enemies[0].type, 'peasant');
});

test('가까이 온 농민병은 준비 동작 뒤에 4의 피해를 준다', () => {
  const g = arena();
  g.spawnEnemy('peasant', 0, -1.2);
  run(g, 0.2);
  assert.equal(g.player.hp, 100);
  const events = run(g, 0.5);
  assert.equal(g.player.hp, 96);
  assert.ok(events.some(e => e.type === 'playerHit' && e.source === 'melee'));
});

test('회피는 빠르게 4.5m 이동하고 그동안 무적이다', () => {
  const g = arena();
  const events = run(g, DT, { dodge: true });
  assert.ok(has(events, 'dodge'));
  g.damagePlayer(30, 'volley');
  assert.equal(g.player.hp, 100);
  run(g, 0.4);
  assert.ok(Math.abs(g.player.z - 4.5) < 0.2, `입력이 없으면 뒤로: z=${g.player.z}`);
  g.damagePlayer(30, 'volley');
  assert.equal(g.player.hp, 70);
});

test('밀쳐내기는 주변 적을 밀어내고 5초 동안 다시 못 쓴다', () => {
  const g = arena();
  const near = [[0, -2], [2, 0], [-2, 0], [1.4, -1.4]].map(([x, z]) => g.spawnEnemy('peasant', x, z));
  const events = run(g, DT, { shove: true });
  assert.ok(has(events, 'shove'));
  run(g, 0.6);
  for (const e of near) assert.ok(dist(e, g.player) > 3.8, `밀려난 거리 ${dist(e, g.player).toFixed(2)}`);
  assert.equal(g.kills, 0);
  assert.equal(has(run(g, DT, { shove: true }), 'shove'), false);
  run(g, CONFIG.player.shoveCooldown);
  assert.equal(has(run(g, DT, { shove: true }), 'shove'), true);
});

test('달리면 더 빠르고, 달리면서 장전할 수 있다', () => {
  const g = arena();
  run(g, 1, { moveY: 1 });
  assert.ok(Math.abs(g.player.z + 5) < 0.15, `걷기 z=${g.player.z}`);
  g.player.z = 0;
  run(g, 1, { moveY: 1, run: true });
  assert.ok(Math.abs(g.player.z + 8.5) < 0.15, `달리기 z=${g.player.z}`);
  run(g, 1, { fire: true });
  run(g, 2.1, i => ({ reload: i === 0, moveY: -1, run: true }));
  assert.equal(g.arsenal.ammo.auto, CONFIG.weapons.auto.mag);
});

test('yaw 를 기준으로 좌우 이동한다', () => {
  const g = arena();
  run(g, 1, { yaw: 0, moveX: 1 });
  assert.ok(g.player.x > 4.5);
  run(g, 1, { yaw: Math.PI, moveX: 1 });
  assert.ok(Math.abs(g.player.x) < 0.5, '뒤를 보면 오른쪽이 반대');
});

test('경계를 넘으면 화살이 쏟아져 피해를 입고, 돌아오면 멈춘다', () => {
  const g = arena();
  g.player.x = 41;
  const events = run(g, 2);
  assert.ok(g.player.hp < 100);
  assert.ok(has(events, 'oobArrow'));
  g.player.x = 0;
  const hp = g.player.hp;
  run(g, 2);
  assert.equal(g.player.hp, hp);
});

test('경계 밖으로 끝없이 나갈 수는 없다', () => {
  const g = arena();
  g.player.hp = 1e9;
  run(g, 20, { moveX: 1, run: true });
  assert.equal(g.player.x, CONFIG.field.width / 2 + CONFIG.outOfBounds.margin);
});

test('체력이 0이 되면 끝나고 더 진행되지 않는다', () => {
  const g = arena();
  const e = g.spawnEnemy('peasant', 0, -30);
  g.damagePlayer(100, 'volley');
  assert.equal(g.state, 'over');
  assert.ok(has(g.drainEvents(), 'gameOver'));
  const z = e.z;
  run(g, 1, { moveY: 1, fire: true });
  assert.equal(e.z, z);
  assert.equal(g.player.z, 0);
  assert.equal(g.arsenal.ammo.auto, 50);
});

test('웨이브를 모두 쓰러뜨리면 5초 쉬고 다음 웨이브(150명)', () => {
  const g = newGame();
  run(g, 3);
  while (g.enemies.length) g.killEnemy(g.enemies[0], 0, -1);
  const events = run(g, DT);
  assert.ok(has(events, 'waveClear'));
  assert.equal(g.phase, 'rest');
  run(g, 4.8);
  assert.equal(g.wave.number, 1);
  run(g, 0.4);
  assert.equal(g.wave.number, 2);
  assert.equal(g.wave.total, 150);
});

test('플레이어를 지나친 적은 뒤에서 돌아온다', () => {
  const g = arena();
  const e = g.spawnEnemy('peasant', 0, 12);
  run(g, 1);
  assert.ok(e.z < 10);
});

test('정면의 적은 플레이어 뒤로 돌아 들어가지 않는다', () => {
  const g = newGame(3);
  g.player.hp = 1e9;
  g.startWave(2);
  run(g, 45);
  const behind = g.enemies.filter(e => e.z > g.player.z + 0.3); // 등 뒤에 쌓이면 카메라를 가린다
  assert.equal(behind.length, 0, `뒤로 간 적 ${behind.length}`);
  assert.ok(g.enemies.some(e => dist(e, g.player) < 3), '그래도 가까이 도착한다');
});

test('가만히 서 있는 플레이어는 적 무리에 떠밀리지 않는다', () => {
  const g = newGame(3);
  g.player.hp = 1e9;
  g.startWave(2);
  run(g, 40);
  assert.equal(g.player.x, 0);
  assert.equal(g.player.z, 0);
});

test('적 무리 속으로 걸으면 느려지지만 빠져나갈 수는 있다', () => {
  const g = arena();
  g.player.hp = 1e9;
  for (let x = -3; x <= 3; x += 1) for (let z = -2; z >= -6; z -= 1) still(g, 'peasant', x, z);
  run(g, 1, { moveY: 1 });
  assert.ok(g.player.z < -1, `조금은 전진: ${g.player.z}`);
  assert.ok(g.player.z > -4, `무리 때문에 느려짐: ${g.player.z}`);
});

test('농민병은 방패병 뒤에 있으면 앞지르지 않는다', () => {
  const g = arena();
  const shield = g.spawnEnemy('shield', 0, -50);
  const peasant = g.spawnEnemy('peasant', 0, -52);
  run(g, 6);
  assert.ok(peasant.z < shield.z, `방패 ${shield.z.toFixed(1)} / 농민 ${peasant.z.toFixed(1)}`);
});

test('궁수는 떨어질 곳을 먼저 표시하고, 그 안에 남으면 피해를 준다', () => {
  const g = arena();
  for (let i = 0; i < 8; i++) g.spawnEnemy('archer', -7 + i * 2, -40);
  let events = [];
  for (let i = 0; i < 300 && !has(events, 'volleyLaunch'); i++) events = run(g, DT);
  assert.ok(has(events, 'volleyLaunch'), '화살비 시작');
  assert.ok(g.volleys[0].circles.some(c => dist(c, g.player) <= CONFIG.volley.radius));
  assert.equal(g.player.hp, 100, '표시만 하고 아직 피해 없음');
  run(g, CONFIG.volley.delay + 0.1);
  assert.equal(g.player.hp, 100 - CONFIG.volley.damage);
});

test('표시를 벗어나면 화살비를 피한다', () => {
  const g = arena();
  for (let i = 0; i < 8; i++) g.spawnEnemy('archer', -7 + i * 2, -40);
  let events = [];
  for (let i = 0; i < 300 && !has(events, 'volleyLaunch'); i++) events = run(g, DT);
  g.player.x = 30;
  g.player.z = 15;
  run(g, CONFIG.volley.delay + 0.1);
  assert.equal(g.player.hp, 100);
});

test('기병은 옆으로 돌아 측면에서 돌진한다', () => {
  const g = arena();
  g.player.hp = 1e9;
  const rider = g.spawnEnemy('cavalry', 30, -70);
  let approach = null, hit = false;
  for (let i = 0; i < 1200 && !hit; i++) {
    const events = run(g, DT);
    if (!approach && dist(rider, g.player) < 8) approach = { dx: rider.x - g.player.x, dz: rider.z - g.player.z };
    hit = events.some(e => e.type === 'playerHit' && e.source === 'cavalry');
  }
  assert.ok(approach, '가까이 왔다');
  assert.ok(Math.abs(approach.dx) > Math.abs(approach.dz), `측면 접근: ${JSON.stringify(approach)}`);
  assert.ok(hit, '부딪쳐 피해를 준다');
});
