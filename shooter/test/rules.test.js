import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitEnemy, powerAt, rayCircle, traceShot, createArsenal, stepArsenal,
  waveSize, waveComposition, spawnOrder, isOutside,
} from '../js/rules.js';
import { CONFIG } from '../js/config.js';
import { mulberry32 } from './helpers.js';

const { auto, semi } = CONFIG.weapons;
const DT = 1 / 60;

// input 은 객체이거나 (프레임 번호) => 객체
function run(arsenal, input, seconds, cfg = CONFIG) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    events.push(...stepArsenal(arsenal, typeof input === 'function' ? input(i) : input, DT, cfg));
  }
  return events;
}
const count = (events, type) => events.filter(e => e.type === type).length;
const noAutoReload = { ...CONFIG, autoReload: false };

// ── 관통 ──
test('관통력이 충분하면 쓰러뜨리고, 소모량만큼 줄어든다', () => {
  assert.deepEqual(hitEnemy(4, 1, 0), { killed: true, power: 3, wound: 1 });
  assert.deepEqual(hitEnemy(4, 3, 0), { killed: true, power: 1, wound: 3 });
});

test('관통력이 모자라면 피해만 쌓이고 총알은 사라진다', () => {
  assert.deepEqual(hitEnemy(2, 3, 0), { killed: false, power: 0, wound: 2 });
});

test('누적 피해가 소모량에 닿으면 쓰러진다', () => {
  assert.equal(hitEnemy(2, 3, 2).killed, true);
  const first = hitEnemy(1, 2, 0);
  assert.equal(first.killed, false);
  assert.equal(hitEnemy(1, 2, first.wound).killed, true);
});

test('자동은 30m를 넘으면 관통력이 1로 줄고, 반자동은 줄지 않는다', () => {
  assert.equal(powerAt(auto, 2, 10), 2);
  assert.equal(powerAt(auto, 2, 30), 2);
  assert.equal(powerAt(auto, 2, 31), 1);
  assert.equal(powerAt(semi, 4, 100), 4);
});

test('광선은 앞에 있는 원만 맞힌다', () => {
  assert.ok(Math.abs(rayCircle(0, 0, 0, -1, 0, -10, 0.5) - 9.5) < 1e-9);
  assert.equal(rayCircle(0, 0, 0, -1, 0.6, -10, 0.5), null);
  assert.equal(rayCircle(0, 0, 0, -1, 0, 5, 0.5), null);
});

const dummy = (z, cost = 1, radius = 0.45) => ({ x: 0, z, cost, radius, wound: 0 });
const killedCount = r => r.hits.filter(h => h.killed).length;

test('반자동 한 발은 일렬의 농민병 4명까지 뚫는다', () => {
  const line = [-16, -8, -12, -10, -14].map(z => dummy(z));   // 순서가 섞여 있어도 가까운 순
  const r = traceShot(0, 0, 0, -1, semi, line);
  assert.equal(killedCount(r), 4);
  assert.equal(line.find(e => e.z === -16).wound, 0);
  assert.ok(Math.abs(r.length - 13.55) < 1e-9, '탄은 네 번째 적에서 멈춘다');
});

test('자동 한 발은 방패병에서 멈춰 뒤의 농민병을 지켜준다', () => {
  const shield = dummy(-8, 2, 0.6), peasant = dummy(-10);
  const r = traceShot(0, 0, 0, -1, auto, [peasant, shield]);
  assert.equal(r.hits.length, 1);
  assert.equal(r.hits[0].killed, true);
  assert.equal(peasant.wound, 0);
});

test('기병은 자동 2발에 쓰러진다', () => {
  const rider = dummy(-10, 3, 0.9);
  assert.equal(traceShot(0, 0, 0, -1, auto, [rider]).hits[0].killed, false);
  assert.equal(traceShot(0, 0, 0, -1, auto, [rider]).hits[0].killed, true);
});

test('자동은 30m 밖의 농민병을 한 발에 1명만 쓰러뜨린다', () => {
  const far = [dummy(-35), dummy(-37)];
  assert.equal(killedCount(traceShot(0, 0, 0, -1, auto, far)), 1);
});

test('아무도 막지 않으면 탄 궤적은 사거리 끝까지 간다', () => {
  assert.equal(traceShot(0, 0, 0, -1, auto, []).length, auto.range);
  assert.equal(traceShot(0, 0, 0, -1, auto, [dummy(-8)]).length, auto.range);
});

test('사거리 밖의 적은 맞지 않는다', () => {
  assert.equal(traceShot(0, 0, 0, -1, auto, [dummy(-(auto.range + 5))]).hits.length, 0);
});

// ── 탄창과 연사 ──
test('자동은 누르고 있으면 초당 10발', () => {
  const a = createArsenal(CONFIG.weapons);
  assert.equal(count(run(a, { fire: true }, 1), 'shot'), 10);
  assert.equal(a.ammo.auto, 40);
});

test('자동 탄창은 50발이다', () => {
  const a = createArsenal(CONFIG.weapons);
  assert.equal(count(run(a, { fire: true }, 8, noAutoReload), 'shot'), 50);
  assert.equal(a.ammo.auto, 0);
});

test('탄창이 비면 자동 장전하고 다시 50발', () => {
  const a = createArsenal(CONFIG.weapons);
  const ev = run(a, { fire: true }, 5.0);
  assert.equal(count(ev, 'reload'), 1);
  const after = run(a, {}, 2.0);
  assert.equal(count(after, 'reloaded'), 1);
  assert.equal(a.ammo.auto, 50);
});

test('반자동은 누르고 있어도 1발만 나간다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  assert.equal(a.mode, 'semi');
  assert.equal(count(run(a, i => ({ fire: true, firePressed: i === 0 }), 1), 'shot'), 1);
});

test('반자동은 연타해도 초당 3발을 넘지 않는다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  assert.equal(count(run(a, { fire: true, firePressed: true }, 1), 'shot'), 3);
});

test('반자동은 발사 직전에 누른 입력을 잠깐 기억한다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  const early = run(a, i => ({ firePressed: i === 0 || i === 15 }), 1);
  assert.equal(count(early, 'shot'), 2);
  run(a, {}, 1);
  const tooEarly = run(a, i => ({ firePressed: i === 0 || i === 6 }), 1);
  assert.equal(count(tooEarly, 'shot'), 1);
});

test('탄창은 모드별로 따로 관리한다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, { fire: true }, 0.45);
  assert.equal(a.ammo.auto, 45);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  assert.equal(a.ammo.semi, 30);
  run(a, i => ({ firePressed: i === 0 || i === 30 }), 1);
  assert.equal(a.ammo.semi, 28);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  assert.equal(a.mode, 'auto');
  assert.equal(a.ammo.auto, 45);
});

test('모드 전환 0.5초 동안은 쏠 수 없다', () => {
  const a = createArsenal(CONFIG.weapons);
  const ev = run(a, i => ({ toggle: i === 0, firePressed: true, fire: true }), 0.48);
  assert.equal(count(ev, 'shot'), 0);
  assert.equal(count(run(a, { fire: true, firePressed: true }, 0.05), 'shot'), 1);
});

test('장전은 2초 걸리고 그동안 쏠 수 없다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, { fire: true }, 1);
  const ev = run(a, i => ({ reload: i === 0, fire: true }), 1.95);
  assert.equal(count(ev, 'reload'), 1);
  assert.equal(count(ev, 'shot'), 0);
  assert.equal(a.ammo.auto, 40);
  run(a, {}, 0.1);
  assert.equal(a.ammo.auto, 50);
});

test('모드를 바꾸면 장전이 취소된다', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, { fire: true }, 1);
  run(a, i => ({ reload: i === 0 }), 1);
  run(a, i => ({ toggle: i === 0 }), 3);
  run(a, i => ({ toggle: i === 0 }), 1);
  assert.equal(a.mode, 'auto');
  assert.equal(a.ammo.auto, 40);
});

test('가득 찬 탄창은 장전하지 않는다', () => {
  const a = createArsenal(CONFIG.weapons);
  assert.equal(count(run(a, i => ({ reload: i === 0 }), 0.1), 'reload'), 0);
});

test('빈 탄창에서 방아쇠를 당기면 empty (자동 장전이 꺼진 경우)', () => {
  const a = createArsenal(CONFIG.weapons);
  run(a, { fire: true }, 8, noAutoReload);
  assert.equal(count(run(a, i => ({ fire: true, firePressed: i === 0 }), 0.5, noAutoReload), 'empty'), 1);
});

test('자동은 쏠수록 퍼지고, 쉬면 돌아온다. 반자동은 퍼지지 않는다', () => {
  const a = createArsenal(CONFIG.weapons);
  const shots = run(a, { fire: true }, 2).filter(e => e.type === 'shot');
  assert.ok(shots.at(-1).spread > shots[0].spread + 3);
  assert.ok(shots.at(-1).spread <= auto.spreadMax);
  run(a, {}, 1);
  assert.equal(run(a, { fire: true }, DT).find(e => e.type === 'shot').spread, auto.spread);
  run(a, i => ({ toggle: i === 0 }), 0.6);
  const s = run(a, i => ({ firePressed: i % 30 === 0 }), 3).filter(e => e.type === 'shot');
  assert.ok(s.every(e => e.spread === semi.spread));
});

// ── 웨이브 ──
test('웨이브 인원은 50 → 150 → 400 → 1000, 이후 계속 늘어난다', () => {
  const sizes = [1, 2, 3, 4, 5, 6, 7].map(n => waveSize(n, CONFIG.waves));
  assert.deepEqual(sizes.slice(0, 4), [50, 150, 400, 1000]);
  assert.ok(sizes[4] > 1000 && sizes[5] > sizes[4] && sizes[6] > sizes[5]);
});

test('방패병은 2, 궁수는 3, 기병은 4웨이브부터. 농민병이 가장 많다', () => {
  const c = n => waveComposition(n, CONFIG.waves);
  assert.deepEqual(c(1), { peasant: 50, shield: 0, archer: 0, cavalry: 0 });
  assert.ok(c(2).shield > 0 && c(2).archer === 0 && c(2).cavalry === 0);
  assert.ok(c(3).archer > 0 && c(3).cavalry === 0);
  assert.ok(c(4).cavalry > 0);
  for (const n of [1, 2, 3, 4, 5, 9]) {
    const w = c(n);
    assert.equal(w.peasant + w.shield + w.archer + w.cavalry, waveSize(n, CONFIG.waves));
    assert.ok(w.peasant > w.shield + w.archer + w.cavalry);
  }
});

test('등장 순서는 섞이되 기병은 웨이브 후반에 나온다', () => {
  const comp = waveComposition(4, CONFIG.waves);
  const order = spawnOrder(comp, mulberry32(7));
  assert.equal(order.length, 1000);
  for (const type of Object.keys(comp)) assert.equal(order.filter(t => t === type).length, comp[type]);
  assert.ok(order.indexOf('cavalry') >= 400, `첫 기병 위치 ${order.indexOf('cavalry')}`);
  const head = order.slice(0, 200);
  assert.ok(head.includes('shield') && head.includes('archer') && head.includes('peasant'));
});

test('경계 판정: 가로 80m, 세로 40m', () => {
  assert.equal(isOutside(0, 0, CONFIG.field), false);
  assert.equal(isOutside(39.9, 19.9, CONFIG.field), false);
  assert.equal(isOutside(40.1, 0, CONFIG.field), true);
  assert.equal(isOutside(0, -20.1, CONFIG.field), true);
});
