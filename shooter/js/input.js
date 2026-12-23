// 키보드·마우스·터치 입력. 조준(yaw/pitch)도 여기서 관리한다.
const MOUSE_SENS = 0.0023;
const TOUCH_SENS = 0.0055;
const PITCH_SENS = 0.0018;
const STICK_RADIUS = 54;
const DEFAULT_PITCH = 0.36;

const KEY_ACTIONS = { KeyB: 'toggle', KeyR: 'reload', KeyF: 'shove', Space: 'dodge' };
const HELD_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'];
const BUTTON_ACTIONS = { btnDodge: 'dodge', btnShove: 'shove', btnReload: 'reload', btnMode: 'toggle' };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createInput({ canvas, isPlaying, onPause, onTouch }) {
  const aim = { yaw: 0, pitch: DEFAULT_PITCH };
  const held = new Set();
  let pressed = {};
  let mouseDown = false;
  let edge = 0;          // 포인터 잠금이 없을 때 화면 끝에서 회전
  let wasLocked = false;
  let skipMove = false;  // 잠금 직후 첫 이동은 튀는 값일 수 있어 버린다
  let stick = null;      // {id, ox, oy, x, y, run}
  let look = null;       // {id, x, y}
  let trigger = null;    // 사격 버튼을 누른 손가락 {id, x, y}
  const stickEl = document.getElementById('stick');
  const knob = stickEl.firstElementChild;
  const fireButton = document.getElementById('btnFire');

  function turn(dx, dy, sens) {
    aim.yaw += dx * sens;
    aim.pitch = clamp(aim.pitch + dy * PITCH_SENS, 0, 1);
  }

  function lock() {
    if (!canvas.requestPointerLock) return;
    try {
      canvas.requestPointerLock()?.catch?.(() => {});
    } catch { /* 잠금이 막힌 환경에서는 잠금 없이 조준 */ }
  }
  function unlock() {
    wasLocked = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function releaseTouch() {
    stick = look = trigger = null;
    stickEl.style.left = stickEl.style.top = '';
    knob.style.transform = '';
    stickEl.classList.remove('run');
    fireButton.classList.remove('active');
  }
  function release() {
    held.clear();
    pressed = {};
    mouseDown = false;
    edge = 0;
    releaseTouch();
  }

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (isPlaying()) onPause(); return; }
    if (e.code === 'KeyP' && !e.repeat) { onPause(true); return; }
    if (!isPlaying()) return;
    const action = KEY_ACTIONS[e.code];
    if (action || HELD_KEYS.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (action) pressed[action] = true;
    else held.add(e.code);
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', release);
  window.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && wasLocked && isPlaying()) onPause(); // Esc 로 잠금이 풀리면 일시정지
    if (locked && !wasLocked) skipMove = true;
    wasLocked = locked;
  });

  function moveStick(x, y) {
    let dx = x - stick.ox, dy = y - stick.oy;
    const len = Math.hypot(dx, dy);
    stick.run = len >= STICK_RADIUS * 0.97;
    if (len > STICK_RADIUS) { dx *= STICK_RADIUS / len; dy *= STICK_RADIUS / len; }
    const dead = len < STICK_RADIUS * 0.14;
    stick.x = dead ? 0 : dx / STICK_RADIUS;
    stick.y = dead ? 0 : -dy / STICK_RADIUS;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    stickEl.classList.toggle('run', stick.run);
  }

  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') {
      if (!isPlaying() || e.target !== canvas) return;
      if (e.button === 0) { mouseDown = true; pressed.fire = true; }
      if (!document.pointerLockElement) lock();
      e.preventDefault();
      return;
    }
    onTouch();
    if (!isPlaying()) return;
    const button = e.target.closest?.('.tbtn');
    if (button) {
      if (button === fireButton) {
        trigger = { id: e.pointerId, x: e.clientX, y: e.clientY };
        pressed.fire = true;
        button.classList.add('active');
      } else if (BUTTON_ACTIONS[button.id]) {
        pressed[BUTTON_ACTIONS[button.id]] = true;
      }
      return;
    }
    if (e.clientX < window.innerWidth * 0.45 && !stick) {
      stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, run: false };
      stickEl.style.left = `${e.clientX}px`;
      stickEl.style.top = `${e.clientY}px`;
    } else if (!look) {
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  });

  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      if (!isPlaying()) return;
      const dx = e.movementX || 0, dy = e.movementY || 0;
      // 한 번에 250px 이상은 손동작이 아니라 브라우저의 튀는 값 (조준·가장자리 회전 모두 무시).
      // 마우스 고정을 요청할 때 (0,0) 으로 튀는 값이 오면 시점이 왼쪽으로 돌던 원인이었다.
      const spike = Math.abs(dx) >= 250 || Math.abs(dy) >= 250;
      if (skipMove) skipMove = false;
      else if (!spike) turn(dx, dy, MOUSE_SENS);
      edge = spike || document.pointerLockElement ? 0 : e.clientX < window.innerWidth * 0.03 ? -1 : e.clientX > window.innerWidth * 0.97 ? 1 : 0;
      return;
    }
    if (stick && e.pointerId === stick.id) { moveStick(e.clientX, e.clientY); return; }
    for (const finger of [look, trigger]) {
      if (finger && e.pointerId === finger.id) {
        turn(e.clientX - finger.x, e.clientY - finger.y, TOUCH_SENS);
        finger.x = e.clientX;
        finger.y = e.clientY;
      }
    }
  });
  document.documentElement.addEventListener('pointerleave', () => (edge = 0));

  function end(e) {
    if (e.pointerType === 'mouse') { if (e.button === 0) mouseDown = false; return; }
    if (stick?.id === e.pointerId) {
      stick = null;
      stickEl.style.left = stickEl.style.top = '';
      knob.style.transform = '';
      stickEl.classList.remove('run');
    }
    if (look?.id === e.pointerId) look = null;
    if (trigger?.id === e.pointerId) { trigger = null; fireButton.classList.remove('active'); }
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  document.getElementById('btnPause').addEventListener('click', () => onPause());

  return {
    aim,
    lock,
    unlock,
    release,
    reset() {
      release();
      aim.yaw = 0;
      aim.pitch = DEFAULT_PITCH;
    },
    // consume: 이번에 한 번 눌린 동작을 읽고 비운다
    read(consume, dt) {
      if (edge && !document.pointerLockElement) aim.yaw += edge * 2.2 * dt;
      let moveX = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      let moveY = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
      let run = held.has('ShiftLeft') || held.has('ShiftRight');
      if (stick) { moveX += stick.x; moveY += stick.y; run ||= stick.run; }
      const state = { moveX, moveY, run, yaw: aim.yaw, fire: mouseDown || !!trigger };
      if (consume) {
        const { fire, ...actions } = pressed;
        Object.assign(state, actions, { firePressed: !!fire });
        pressed = {};
      }
      return state;
    },
  };
}
