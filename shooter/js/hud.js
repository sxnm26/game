// 화면 위 표시 (DOM)
import { isOutside } from './rules.js';

const UNLOCK = {
  shield: '방패병 등장! 방패는 관통력을 2 소모합니다',
  archer: '궁수 등장! 바닥의 붉은 표시를 벗어나세요',
  cavalry: '기병 등장! 좌우 측면을 조심하세요',
};

export function createHud(config) {
  const $ = id => document.getElementById(id);
  const el = {
    health: document.querySelector('.health'), ammoBox: document.querySelector('.ammo'),
    hpFill: $('hpFill'), hpText: $('hpText'), waveNum: $('waveNum'), remain: $('remain'), kills: $('killCount'),
    mode: $('modeName'), ammo: $('ammoNow'), max: $('ammoMax'), reloadState: $('reloadState'), reloadFill: $('reloadFill'),
    dodge: $('cdDodge'), shove: $('cdShove'), crosshair: $('crosshair'), banner: $('banner'), warning: $('warning'),
    lockHint: $('lockHint'), vignette: $('vignette'), hitDirs: $('hitDirs'), threats: $('threats'),
    btnShove: $('btnShove'), btnDodge: $('btnDodge'), btnReload: $('btnReload'), btnMode: $('btnMode'),
  };
  const text = (node, value) => { const v = String(value); if (node.textContent !== v) node.textContent = v; };
  const toggle = (node, cls, on) => node.classList.toggle(cls, !!on);

  let hurt = 0, marker = 0, bannerLeft = 0, restSecond = -1;
  const arrows = [];
  const tags = [];

  function banner(title, sub = '', seconds = 2.4) {
    text(el.banner.children[0], title);
    text(el.banner.children[1], sub);
    el.banner.classList.add('show');
    bannerLeft = seconds;
  }

  function hitDirection(game, x, z) {
    const p = game.player;
    const angle = Math.atan2(x - p.x, -(z - p.z));
    if (Math.cos(angle - p.yaw) > 0.6) return; // 앞쪽 공격자는 화면에 보이므로 표시하지 않는다
    // 비슷한 방향의 표시가 남아 있으면 겹쳐 쌓지 않고 이어 간다
    const same = arrows.find(a => Math.cos(a.angle - angle) > 0.8);
    if (same) {
      Object.assign(same, { angle, left: 0.9 });
      return;
    }
    const node = document.createElement('div');
    node.className = 'hitdir';
    el.hitDirs.append(node);
    arrows.push({ node, angle, left: 0.9 });
  }

  function handle(events, game) {
    for (const ev of events) {
      if (ev.type === 'waveStart') {
        restSecond = -1;
        banner(`웨이브 ${ev.number}`, ev.number === 1 ? '정면에서 적이 몰려옵니다' : UNLOCK[ev.unlocked] || `대군 ${game.wave.total.toLocaleString()}명`, 2.8);
      } else if (ev.type === 'playerHit') {
        hurt = Math.min(1, hurt + 0.3 + ev.amount / 40);
        if (ev.x !== undefined && ev.source !== 'volley') hitDirection(game, ev.x, ev.z); // 화살비는 위에서 온다
      } else if (ev.type === 'hit' && ev.killed) {
        marker = 0.09;
      } else if (ev.type === 'empty') {
        banner('', '탄창이 비었습니다 — R 로 장전', 1);
      }
    }
  }

  function threats(game, view, yaw) {
    const p = game.player;
    let n = 0;
    const w = window.innerWidth, h = window.innerHeight;
    for (const e of game.enemies) {
      if (n >= 4 || e.type !== 'cavalry' || Math.hypot(e.x - p.x, e.z - p.z) > 34) continue;
      if (view.project(e.x, 1.5, e.z).visible) continue;
      let tag = tags[n];
      if (!tag) {
        tag = tags[n] = document.createElement('div');
        tag.className = 'threat';
        el.threats.append(tag);
      }
      const angle = Math.atan2(e.x - p.x, -(e.z - p.z)) - yaw;
      const sx = Math.sin(angle), cy = Math.cos(angle);
      tag.style.left = `${w / 2 + sx * w * 0.41}px`;
      tag.style.top = `${h / 2 - cy * h * 0.33}px`;
      tag.textContent = sx < -0.3 ? '◀ 기병' : sx > 0.3 ? '기병 ▶' : '▼ 기병';
      tag.hidden = false;
      n++;
    }
    for (let i = n; i < tags.length; i++) tags[i].hidden = true;
  }

  function update(game, view, aim, dt, yaw, playing) {
    const p = game.player, a = game.arsenal, weapon = config.weapons[a.mode];
    el.hpFill.style.transform = `scaleX(${p.hp / config.player.hp})`;
    text(el.hpText, Math.ceil(p.hp));
    toggle(el.health, 'low', p.hp > 0 && p.hp <= 30);
    text(el.waveNum, game.wave.number || 1);
    text(el.remain, (game.wave.queue.length + game.enemies.length).toLocaleString());
    text(el.kills, game.kills.toLocaleString());

    text(el.mode, weapon.name);
    text(el.ammo, a.ammo[a.mode]);
    text(el.max, weapon.mag);
    toggle(el.ammoBox, 'empty', a.ammo[a.mode] <= weapon.mag * 0.16);
    let state = '', progress = 0;
    if (a.switchLeft > 0) { state = '전환 중'; progress = 1 - a.switchLeft / config.switchTime; }
    else if (a.reloadLeft > 0) { state = '장전 중…'; progress = 1 - a.reloadLeft / config.reloadTime; }
    else if (a.ammo[a.mode] === 0) state = '장전 필요';
    text(el.reloadState, state);
    el.reloadFill.style.transform = `scaleX(${progress})`;

    toggle(el.dodge, 'cool', p.dodgeCd > 0);
    toggle(el.shove, 'cool', p.shoveCd > 0);
    text(el.shove, p.shoveCd > 0 ? `밀치기 ${Math.ceil(p.shoveCd)}` : '밀치기');
    text(el.btnShove, p.shoveCd > 0 ? Math.ceil(p.shoveCd) : '밀치기');
    toggle(el.btnShove, 'cool', p.shoveCd > 0);
    toggle(el.btnDodge, 'cool', p.dodgeCd > 0);
    toggle(el.btnReload, 'active', a.reloadLeft > 0);
    text(el.btnMode, a.mode === 'auto' ? '자동' : '반자동');

    el.crosshair.style.left = `${aim.x}px`;
    el.crosshair.style.top = `${aim.y}px`;
    el.crosshair.style.setProperty('--gap', `${4 + aim.spread * 3.5}px`);
    toggle(el.crosshair, 'target', aim.onTarget);
    marker = Math.max(0, marker - dt);
    toggle(el.crosshair, 'hit', marker > 0);
    el.crosshair.hidden = !playing;

    toggle(el.warning, 'show', playing && isOutside(p.x, p.z, config.field));
    el.lockHint.hidden = !playing || !!document.pointerLockElement;

    hurt = Math.max(0, hurt - dt * 1.6);
    el.vignette.style.opacity = Math.max(hurt, p.hp > 0 && p.hp <= 30 ? 0.35 : 0).toFixed(3);
    for (let i = arrows.length - 1; i >= 0; i--) {
      const arrow = arrows[i];
      arrow.left -= dt;
      if (arrow.left <= 0) { arrow.node.remove(); arrows.splice(i, 1); continue; }
      arrow.node.style.transform = `rotate(${arrow.angle - yaw}rad)`;
      arrow.node.style.opacity = Math.min(1, arrow.left * 2);
    }

    if (playing) threats(game, view, yaw);
    else tags.forEach(t => (t.hidden = true));

    if (game.phase === 'rest' && game.state === 'playing') {
      const second = Math.ceil(game.restLeft);
      if (second !== restSecond) {
        restSecond = second;
        banner(`웨이브 ${game.wave.number} 격퇴!`, `다음 웨이브까지 ${second}`, 1.2);
      }
    }
    if (bannerLeft > 0) {
      bannerLeft -= dt;
      if (bannerLeft <= 0) el.banner.classList.remove('show');
    }
  }

  return {
    handle,
    update,
    reset() {
      hurt = marker = bannerLeft = 0;
      restSecond = -1;
      arrows.splice(0).forEach(a => a.node.remove());
      tags.forEach(t => (t.hidden = true));
      el.banner.classList.remove('show');
    },
  };
}
