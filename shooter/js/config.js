// ─────────────────────────────────────────────────────────────────────
//  게임의 주요 수치. 이 파일만 고치면 밸런스가 바뀝니다.
//  거리 m, 시간 초, 속도 m/s, 탄 퍼짐은 도(°) 단위입니다.
//  방향: -z 가 정면(적이 오는 지평선), +x 가 오른쪽입니다.
// ─────────────────────────────────────────────────────────────────────
export const CONFIG = {
  // 이동 구역 (가로 x, 세로 z). 경계에는 flagSpacing 간격으로 깃발
  field: { width: 80, depth: 40, flagSpacing: 8 },

  player: {
    hp: 100,
    radius: 0.5,
    walkSpeed: 5,
    runSpeed: 8.5,
    dodgeDistance: 4.5,   // 회피로 이동하는 거리
    dodgeTime: 0.28,      // 회피 시간 (이동안 무적)
    dodgeCooldown: 0.9,
    shoveRadius: 4,       // 밀쳐내기 범위
    shoveSpeed: 14,       // 밀려나는 초기 속도
    shoveStun: 0.8,       // 밀려난 적이 멈춰 있는 시간
    shoveCooldown: 5,
    meleeGrace: 0.25,     // 근접 공격을 맞은 직후의 짧은 무적 (한꺼번에 녹지 않게)
  },

  // 경계 밖: 화살이 쏟아짐. margin 이상은 더 나갈 수 없음
  outOfBounds: { grace: 0.5, interval: 0.25, damage: 5, margin: 8 },

  // 소총. power = 관통력, falloffStart 를 넘으면 관통력이 farPower 로 줄어듦
  weapons: {
    auto: {
      name: '자동', holdToFire: true, mag: 50, rate: 10, power: 2,
      falloffStart: 30, farPower: 1, range: 70,
      spread: 0.5, spreadPerShot: 0.35, spreadMax: 6, spreadRecover: 9,
    },
    semi: {
      name: '반자동', holdToFire: false, mag: 30, rate: 3, power: 4,
      falloffStart: Infinity, farPower: 4, range: 140,
      spread: 0.05, spreadPerShot: 0, spreadMax: 0.05, spreadRecover: 0,
    },
  },
  switchTime: 0.5,
  reloadTime: 2,
  autoReload: true,       // 탄창이 비면 자동으로 장전

  // 적. cost = 총알이 뚫을 때 소모하는 관통력
  enemies: {
    peasant: { name: '농민병', cost: 1, speed: 4.2, radius: 0.45, damage: 4, reach: 1.2, windup: 0.45, cooldown: 0.9 },
    shield: { name: '방패병', cost: 2, speed: 2.1, radius: 0.6, damage: 5, reach: 1.3, windup: 0.6, cooldown: 1.2 },
    archer: { name: '궁수', cost: 1, speed: 3.2, radius: 0.45, damage: 3, reach: 1.2, windup: 0.5, cooldown: 1.2, range: 48 },
    cavalry: { name: '기병', cost: 3, speed: 10, radius: 0.9, damage: 15, reach: 1.5, turnRate: 1.8 },
  },

  // 궁수의 화살비: delay 동안 바닥에 떨어질 곳을 표시
  volley: { interval: 4.5, delay: 1.8, radius: 2.6, damage: 12, archersPerCircle: 8, maxCircles: 6, scatter: 7 },

  waves: {
    sizes: [50, 150, 400, 1000],   // 이후에는 직전 웨이브 × growth
    growth: 1.35,
    unlock: { shield: 2, archer: 3, cavalry: 4 },
    ratio: { shield: 0.15, archer: 0.08, cavalry: 0.05 },
    maxAlive: 250,
    restTime: 5,
    spawnRate: 40,                 // 초당 최대 등장 수
    spawnZ: [-95, -70],            // 등장 위치 (정면 지평선)
    spawnX: 42,
  },

  // 쓰러진 적: 넘어짐 → 누워 있음 → 땅속으로 가라앉음
  corpse: { fall: 0.45, lie: 1.8, sink: 1.6, max: 220 },
};
