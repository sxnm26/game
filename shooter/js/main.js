// 화면 전환, 게임 루프, 기록 저장
import { CONFIG } from './config.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id);
const BEST_KEY = 'ildangcheon.best';
const MAX_STEP = 1 / 60;

const game = createGame({ config: CONFIG });
if (location.hash === '#debug') window.__game = game;

const hud = createHud(CONFIG);
const audio = createAudio();
let screen = 'start'; // start | playing | paused | over
let touchMode = false;
let view = null;
let best = loadBest();
let overTimer = 0;

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest() {
  try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* 저장이 막힌 환경 */ }
}
const showBest = () => ($('startBest').textContent = best.toLocaleString());
showBest();

// 아티팩트 뷰어에서 새 버전이 올라와 새로고침될 때 기록을 이어받는다
const restore = data => { if (data?.best > best) { best = data.best; showBest(); } };
window.claude?.hot?.snapshot?.(() => ({ best }));
if (window.claude?.hot?.ready) window.claude.hot.ready(restore);
else restore(window.claude?.hot?.data);

function show(name) {
  screen = name;
  $('start').hidden = name !== 'start';
  $('pause').hidden = name !== 'paused';
  $('over').hidden = true;
  $('hud').hidden = name !== 'playing' && name !== 'over';
  $('touch').hidden = !(touchMode && name === 'playing');
}

function enableTouch() {
  if (touchMode) return;
  touchMode = true;
  document.body.classList.add('touch');
  $('touch').hidden = screen !== 'playing';
}
if (window.matchMedia('(pointer: coarse)').matches) enableTouch();

const input = createInput({
  canvas: $('view'),
  isPlaying: () => screen === 'playing',
  onPause: toggle => {
    if (screen === 'playing') pause();
    else if (toggle && screen === 'paused') resume();
  },
  onTouch: enableTouch,
});

function start() {
  if (!view) return;
  audio.unlock();
  input.reset();
  game.start();
  hud.reset();
  view.reset();
  show('playing');
  if (!touchMode) input.lock();
}
function pause() {
  input.release();
  input.unlock();
  show('paused');
}
function resume() {
  audio.unlock();
  show('playing');
  if (!touchMode) input.lock();
}
function finish(result) {
  const record = result.kills > best;
  if (record) { best = result.kills; saveBest(); showBest(); }
  $('overKills').textContent = String(result.kills);
  $('bestKills').textContent = String(best);
  $('overWave').textContent = String(result.wave);
  $('newBest').hidden = !record;
  input.release();
  input.unlock();
  show('over');
  overTimer = 1.1; // 쓰러지는 모습을 보여준 뒤 결과 화면
}

function bind(id, fn) {
  $(id).addEventListener('click', e => {
    e.currentTarget.blur(); // Space 가 버튼을 다시 누르지 않게
    fn();
  });
}
bind('startBtn', start);
bind('restartBtn', start);
bind('pauseRestartBtn', start);
bind('resumeBtn', resume);
bind('soundBtn', () => {
  audio.setMuted(!audio.muted);
  $('soundBtn').textContent = audio.muted ? '소리 켜기' : '소리 끄기';
});
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'playing') pause(); });

function dispatch(events) {
  view.handle(events, game);
  hud.handle(events, game);
  audio.handle(events);
  const over = events.find(e => e.type === 'gameOver');
  if (over) finish(over);
}

// 시작 화면 뒤에서 행진하는 대군
function makeBackdrop() {
  const list = [];
  for (let i = 0; i < 170; i++) {
    const type = i % 11 === 0 ? 'shield' : i % 17 === 5 ? 'archer' : i % 29 === 7 ? 'cavalry' : 'peasant';
    list.push({
      type, x: (Math.random() - 0.5) * 70, z: -14 - Math.random() * 45, heading: 0, speed: 1.6, moving: 1.6,
      variant: Math.random(), phase: Math.random() * 6, radius: CONFIG.enemies[type].radius,
      flash: 0, stun: 0, cooldown: 0, release: 0, state: 'move', ready: false,
    });
  }
  return list;
}
const backdrop = makeBackdrop();
let backdropTime = 0;

let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (screen === 'start') {
    backdropTime += dt;
    for (const e of backdrop) {
      e.z += e.speed * dt * 0.5;
      if (e.z > -12) e.z -= 46;
    }
    view.render({ ...game, enemies: backdrop, corpses: [], volleys: [], time: backdropTime }, dt, { yaw: Math.sin(backdropTime * 0.12) * 0.12, pitch: 0.3 });
    return;
  }

  if (screen === 'playing' || screen === 'over') {
    const steps = Math.ceil(dt / MAX_STEP - 0.01);
    for (let i = 0; i < steps; i++) {
      game.update(dt / steps, screen === 'playing' ? input.read(i === 0, dt / steps) : {});
      const events = game.drainEvents();
      if (events.length) dispatch(events);
    }
  }
  if (screen === 'over' && overTimer > 0) {
    overTimer -= dt;
    if (overTimer <= 0) { $('over').hidden = false; $('hud').hidden = true; }
  }

  const { yaw, pitch } = input.aim;
  const aim = view.render(game, dt, { yaw, pitch, frozen: screen === 'paused' });
  hud.update(game, view, aim, screen === 'paused' ? 0 : dt, yaw, screen === 'playing');
  audio.update(game, dt, screen === 'playing');
}

try {
  const { createView } = await import('./render.js');
  view = createView($('view'), CONFIG);
  if (location.hash === '#debug') window.__view = view;
  $('startBtn').disabled = false;
  $('startBtn').textContent = '전투 시작';
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  $('startBtn').textContent = '3D를 불러오지 못했습니다';
  document.querySelector('#start .lead').textContent = 'Three.js를 받지 못했거나 WebGL을 쓸 수 없는 환경입니다. 네트워크를 확인하고 새로고침해 주세요.';
}
