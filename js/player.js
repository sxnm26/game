'use strict';
/* 플레이어: 이동 · 자세 · 무기 · 부상 · 입력(키보드/마우스/터치). 장전·탄 걸림·턱 오르기·분대 이동·탄약 줍기는 저절로 된다 */
const WEAPONS = {
  garand: { n: 'M1 개런드', mag: 8, auto: 0, rpm: 340, dmg: 105, hip: .026, ads: .0011, rec: .03, rel: 2, snd: 'garand', zoom: .7, w: 1, ping: 1 },
  thompson: { n: 'M1A1 톰슨', mag: 30, auto: 1, rpm: 700, dmg: 52, hip: .036, ads: .0065, rec: .013, rel: 2.6, snd: 'smg', zoom: .82, w: .97 },
  bar: { n: 'M1918 BAR', mag: 20, auto: 1, rpm: 540, dmg: 100, hip: .045, ads: .0028, rec: .021, rel: 3, snd: 'bar', zoom: .74, w: .86 },
  kar98: { n: 'Kar98k', mag: 5, auto: 0, rpm: 52, dmg: 130, hip: .028, ads: .0009, rec: .04, rel: 2.8, snd: 'rifle', zoom: .68, w: 1, bolt: 1 },
  mp40: { n: 'MP40', mag: 32, auto: 1, rpm: 520, dmg: 48, hip: .034, ads: .006, rec: .011, rel: 2.5, snd: 'smg', zoom: .82, w: .98 },
};
const STH = [1.75, 1.15, .45], STE = [1.62, 1.02, .3];
const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, stance: 0, hgt: 1.75, eyeY: 1.6, hp: 100, bleed: 0, stam: 1, breath: 1, sup: 0, shock: 0, alive: false, boat: null, under: false, speed: 0, still: 0, cam: new THREE.Vector3(), who: null, guns: [], cur: 0, nades: 4, band: 3, squadCap: 4, xp: 0, rank: 0, kills: 0, saved: 0, shots: 0, hits: 0, mg: null, sections: 0, satchel: 0, hitFlash: 0 };
const In = { k: {}, fire: false, ads: false, mx: 0, my: 0, jx: 0, jy: 0, touch: false, act: false, locked: false, sens: 1, edge: 0 };

const Player = {
  nadeList: [], recoil: 0, recY: 0, hitFlash: 0, noHit: 0, hitT: 0, threatT: 0, swx: 0, swy: 0, squadN: 0, adsK: 0, bob: 0, fcd: 0, rel: 0, relT: 0, jam: 0, act: null, actK: 0, cook: 0, thr: 0, sw: 0, mgHeat: 0, warn: [],
  init(scene) {
    this.scene = scene; this.nadeM = new THREE.InstancedMesh(nadeUS(new GB()).build(), World.cmat, 40); this.nadeM.count = 0; this.nadeM.frustumCulled = false; this.nadeM.castShadow = true; scene.add(this.nadeM); VM.init(scene); this.bind();
  },
  reset() { Object.assign(P, { hp: 100, bleed: 0, stam: 1, breath: 1, sup: 0, shock: 0, alive: true, stance: 0, vx: 0, vy: 0, vz: 0, still: 0, nades: 4, band: 3, mg: null, pitch: 0, cur: 0 }); P.guns = [this.gun('garand', 9)]; this.rel = this.jam = this.cook = this.hitFlash = this.hitT = this.threatT = this.noHit = this.recoil = this.recY = this.actK = this.stH = this.hop = this.blk = this.lv = 0; this.act = null; this.grounded = true; this.equip(0); },
  gun(id, mags) { const W = WEAPONS[id]; return { id, W, am: W.mag, res: W.mag * mags, dirt: .05 }; },

  equip(i) { const g = P.guns[i]; if (!g) return; P.cur = i; this.rel = 0; this.jam = 0; this.sw = .45; VM.equip(g.id); SND.play('cloth', .3); },

  /* ── 입력 ── */
  bind() {
    const cv = G.cv, K = In.k; addEventListener('keydown', e => { if (e.repeat) return; if (G.state === 'play' && ['Space', 'Tab', 'Quote', 'Slash'].includes(e.code)) e.preventDefault(); K[e.code] = true; if (G.state === 'play' && P.alive) { if (e.code === 'KeyC') this.stance(true); else this.key(e.code); } if (e.code === 'Escape' || e.code === 'KeyP') G.pause(); }); addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'KeyG') this.release(); if (e.code === 'KeyC') this.stance(false); }); addEventListener('blur', () => { for (const k in K) K[k] = false; In.fire = In.ads = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('mousedown', e => { if (In.touch || G.state !== 'play') return; if (!document.pointerLockElement) G.lock(); if (e.button === 0) In.fire = true; if (e.button === 2) In.ads = true; }); addEventListener('mouseup', e => { if (e.button === 0) In.fire = false; if (e.button === 2) In.ads = false; });
    addEventListener('mousemove', e => { if (In.touch || G.state !== 'play' || performance.now() - (In.lockAt || 0) < 350) return; In.mx += clamp(e.movementX, -160, 160); In.my += clamp(e.movementY, -160, 160); const u = e.clientX / innerWidth; In.edge = document.pointerLockElement ? 0 : u < .06 ? -1 : u > .94 ? 1 : 0; });
    document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (In.locked && !l && G.state === 'play') G.pause(); In.locked = l; In.lockAt = performance.now(); });
    /* 터치: 왼쪽 = 이동 스틱, 오른쪽 = 시점, 버튼은 사격·조준·수류탄·자세·행동뿐 */
    let js = null, look = null; const stick = document.getElementById('stick'), nub = document.getElementById('nub');
    cv.addEventListener('touchstart', e => { e.preventDefault(); G.setTouch(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && !js) { js = { id: t.identifier, x: t.clientX, y: t.clientY }; stick.style.display = 'block'; stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; } else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (js && t.identifier === js.id) { let dx = (t.clientX - js.x) / 55, dy = (t.clientY - js.y) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } In.jx = dx; In.jy = dy; In.run = l > 1.5 && dy < -.6; nub.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; } else if (look && t.identifier === look.id) { In.mx += (t.clientX - look.x) * 2.1; In.my += (t.clientY - look.y) * 2.1; look.x = t.clientX; look.y = t.clientY; } } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (js && t.identifier === js.id) { js = null; In.jx = In.jy = 0; In.run = false; stick.style.display = 'none'; nub.style.transform = ''; } if (look && t.identifier === look.id) look = null; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    const down = { fire: () => { In.fire = true; }, ads: () => { In.ads = !In.ads; }, act: () => { K.KeyF = true; }, nade: () => { if (P.alive) this.key('KeyG'); }, stance: () => this.stance(true), load: () => { if (P.alive) this.reload(); }, pause: () => G.pause() }, upf = { fire: () => { In.fire = false; }, act: () => { K.KeyF = false; }, nade: () => this.release(), stance: () => this.stance(false) };
    for (const b of document.querySelectorAll('[data-t]')) {
      const k = b.dataset.t; let drag = null; b.addEventListener('touchstart', e => { e.preventDefault(); G.setTouch(); b.classList.add('on'); const t = e.changedTouches[0]; if (k === 'fire' || k === 'ads') drag = { id: t.identifier, x: t.clientX, y: t.clientY }; if (G.state === 'play') down[k](); }, { passive: false });
      b.addEventListener('touchmove', e => { e.preventDefault(); if (drag) for (const t of e.changedTouches) if (t.identifier === drag.id) { In.mx += (t.clientX - drag.x) * 1.8; In.my += (t.clientY - drag.y) * 1.8; drag.x = t.clientX; drag.y = t.clientY; } }, { passive: false });
      const up = e => { e.preventDefault(); b.classList.remove('on'); drag = null; if (upf[k]) upf[k](); }; b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); if (k === 'pause') b.addEventListener('click', () => G.pause());
    }
  },
  key(c) {
    if (c === 'Space') this.jump(); else if (c === 'KeyR') this.reload(); else if (c === 'KeyM') G.mute();
    else if (c === 'KeyG') { if (P.nades > 0 && this.thr <= 0 && !P.boat && !P.mg && !this.cook) { this.cook = .001; SND.play('pin', .6); } else if (P.boat) G.tip('배 안에서는 던질 수 없다'); else if (P.nades <= 0) G.tip('수류탄이 없다. 쓰러진 병사 위를 지나가면 줍는다'); }
  },
  /* 자세 버튼: 짧게 = 앉기/서기, 길게 = 엎드리기 */
  stance(d) { if (!P.alive || P.mg) return; if (d) { this.stH = .32; this.stD = false; } else { if (!this.stD && this.stH > 0) { P.stance = P.stance ? P.stance - 1 : 1; SND.play('cloth', .3); } this.stH = 0; } },
  leaveMg() { if (P.mg) { P.mg.user = null; P.mg = null; } },
  hopOff() { const b = P.boat, s = Math.sign(this.bx) || 1; P.boat = null; P.x = b.x + s * 2.6; P.y += .9; P.vy = 1.5; SND.play('splash', 1); G.left(); G.shoutRaw('옆으로! 옆으로 뛰어내려!'); },
  jump() {
    if (P.mg) { this.leaveMg(); return; } if (P.boat) { if (P.boat.st !== 'in' && Math.abs(this.bx) > .75) this.hopOff(); return; }
    if (P.stance) { P.stance--; return; } if (this.grounded && P.stam > .12) { P.vy = 3.5; P.stam -= .08; this.grounded = false; this.mantle = .45; }
  },

  /* ── 피격 ── */
  hurt(d, dx, dz, src) {
    if (!P.alive || G.god || d < .5 || G.state !== 'play') return; if (P.boat || P.z < -18 && G.t < G.safeT + 6) d *= .4; P.hp -= d; P.bleed = Math.min(5, P.bleed + d * (src === 'blast' ? .018 : .032)); this.hitFlash = 1; P.sup = Math.min(1, P.sup + .4); this.hitDir = Math.atan2(-dx, -dz); this.hitT = 1.3; this.noHit = 0; SND.play('hurt', 1); this.recoil += .05; this.recY += rand(-.05, .05); this.last = src; if (this.act && this.act.hold) this.actK = 0;
    if (P.hp <= 0) { P.hp = 0; P.alive = false; if (P.mg) { P.mg.user = null; P.mg = null; } G.onDeath(src); }
  },
  stun(k) { if (!P.alive || G.god) return; if (k > .25) { P.shock = Math.min(1, P.shock + k * .85); const g = P.guns[P.cur]; g.dirt = Math.min(1, g.dirt + k * .14); } P.sup = Math.min(1, P.sup + k * .5); },
  nearMiss(d, ox, oz, x, y, z) { P.sup = Math.min(1, P.sup + .075 * (1 - d / 2.8)); this.noHit = Math.min(this.noHit, 2); this.threat = Math.atan2(ox - P.x, oz - P.z); this.threatT = 1; if ((this.ck = (this.ck || 0) - 1) < 0) { this.ck = 2; SND.at(chance(.6) ? 'crack' : 'whiz', x, y, z, .85, 1, 5); } },

  /* ── 저절로 이루어지는 분대 행동 ── */
  gather() { // 가까운 병사들이 따라붙는다
    let n = 0; for (const a of Battle.ag) if (a.on && a.st === ST.FOLLOW) n++; if (n >= P.squadCap || G.phase < PH.BEACH || G.phase > PH.BUNKER || P.z < 4) return; const c = []; Battle.each(P.x, P.z, 13, (a, d) => { if (a.side === US && [ST.MOVE, ST.COVER, ST.PINNED, ST.ASSAULT, ST.HOLD, ST.CLIMB].includes(a.st)) c.push([d, a]); }); c.sort((a, b) => a[0] - b[0]);
    for (const [, a] of c) { if (n >= P.squadCap) break; if (a.cov) { a.cov.n--; a.cov = null; } if (a.hold) { a.hold.u = null; a.hold = null; } a.st = ST.FOLLOW; a.slot = n++; a.who = newName(); a.t = 0; } if (n && !this.gt) { this.gt = 1; G.log('근처 병사들이 당신을 따라온다'); }
  },
  /* 철조망을 뚫거나 절벽을 오를 때 아군이 엄호 사격과 연막을 맡는다 */
  support() {
    const put = G.phase === PH.BREACH && G.bs === 'put' && P.z > 146.5; if (!put && !(G.phase === PH.BLUFF && this.exposed > 0)) return;
    if (!(this.cc > 0) && !Battle.coverOrder) { let g = null, d = 1e9; for (const m of Battle.mgs) if (m.a && !m.usable) { const q = hyp(m.x - P.x, m.z - P.z); if (q < d) { d = q; g = m; } } let n = 0; Battle.each(P.x, P.z, 48, a => { if (a.side === US && a.look & 7) n++; }); if (g && n > 2) { this.cc = 17; Battle.coverOrder = { g, t: 9, n }; G.shoutRaw(pick(['하사: 엄호 사격! 저 기관총을 눌러!', '하사: 모두 쏴! 머리를 못 들게 해!'])); } }
    if (put && !(this.smT > 0)) { this.smT = 24; for (const s of [-5, 3]) FX.smoke(P.x + s, World.h(P.x + s, 165) + .2, 165); G.shoutRaw('공병: 연막 던졌다! 지금 가!'); }
  },
  /* 함포: 돌격해 오는 적이 가장 몰린 곳을 부른다 */
  navalAim() { const L = Battle.ag.filter(a => a.on && a.st === ST.CHARGE && hyp(a.x - P.x, a.z - P.z) > 27); let b = null, m = 2; for (let i = 0; i < Math.min(14, L.length); i++) { const a = L[i * 7919 % L.length]; let n = 0; for (const c of L) if (hyp(c.x - a.x, c.z - a.z) < 10) n++; if (n > m) { m = n; b = a; } } return b; },
  naval() { const a = this.navalAim(); if (!a || this.nc > 0) return; this.nc = 45; G.shoutRaw('구축함, 여기는 도그 그린! 좌표에 포격 요청!', true); Battle.naval(a.x, a.z - 3); },

  /* ── 상호작용 (F 길게) ── */
  findAct() {
    const near = (x, z, r) => hyp(x - P.x, z - P.z) < r, band = { t: '붕대 감기', hold: 1.5, heal: true, f: () => { P.band--; P.bleed = 0; P.hp = Math.min(95, P.hp + 45); SND.play('cloth', .8); } }; if (P.boat || P.under) return null;
    if (P.bleed > .3 && P.band > 0) return band; if (G.phase === PH.COUNTER && !(this.nc > 0) && (P.mg || G.usedMg) && this.navalAim()) return { t: '함포 요청', hold: .02, f: () => this.naval() }; if (P.mg) return null;
    const m = G.missionAct(near); if (m) return m; if ((P.bleed > .03 || P.hp < 55) && P.band > 0) return band; let w = null; Battle.each(P.x, P.z, 1.9, a => { if (a.side === US && a.st === ST.WOUND) w = a; }); if (w) return { t: '부상병 살리기', hold: 1.6, heal: true, f: () => { if (w.st !== ST.WOUND) return; Battle.revive(w); Battle.stats.saved++; P.saved++; G.addXp(60, '전우를 살렸다'); w.t = 3; P.sup = 0; } };
    for (const g of Battle.mgs) if (g.usable && near(g.x, g.z, 2)) return { t: 'MG42 잡기', hold: .02, f: () => { P.mg = g; g.user = P; G.usedMg = true; this.lv = 0; P.yaw = g.yaw; P.pitch = 0; P.stance = 0; In.ads = false; } };
    /* 특별한 무기만, 멈춰 섰을 때 바꿔 들 수 있다 */
    if (P.speed < 1) for (const c of Battle.corpses) if (!c.loot && near(c.x, c.z, 1.5)) { const id = c.ger ? (c.l & LOOK.SMG ? 'mp40' : null) : c.l & LOOK.SMG ? 'thompson' : c.l & LOOK.BAR ? 'bar' : null; if (id && id !== P.guns[0].id) return { t: `무기 바꾸기: ${WEAPONS[id].n}`, hold: .4, f: () => { c.loot = 1; P.guns[0] = this.gun(id, 5); this.equip(0); } }; } return null;
  },
  /* 쓰러진 병사 곁을 지나면 탄약을 줍는다 */
  scavenge() {
    const g = P.guns[0], ger = g.id === 'mp40' || g.id === 'kar98' ? 1 : 0; if (g.res > g.W.mag * 6 && P.nades > 2 && P.band > 1) return; for (const c of Battle.corpses) if (!c.loot && hyp(c.x - P.x, c.z - P.z) < 1.7) { c.loot = 1; const L = []; if (g.res <= g.W.mag * 6 && c.ger === ger) { g.res += g.W.mag * 3; L.push('탄약'); } if (P.nades < 4 && chance(.6)) { P.nades++; L.push('수류탄'); } if (P.band < 3 && chance(.5)) { P.band++; L.push('붕대'); } if (L.length) { G.log(L.join(', ') + ' 수습'); SND.play('clipin', .5); return; } }  },

  /* ── 사격 ── */
  shoot() {
    const g = P.guns[P.cur], W = g.W; if (this.fcd > 0 || this.rel > 0 || this.sw > 0 || this.cook || this.thr > 0) return; if (P.boat && P.boat.st === 'in') { G.tip('아직 쏘지 마라. 상륙을 기다려라'); this.fcd = .5; return; } if (this.jam) { SND.play('dry', .6); this.fcd = .3; return; } if (g.am <= 0) { SND.play('dry', .6); this.fcd = .25; if (g.res > 0) this.reload(); else G.tip('탄약이 없다. 쓰러진 병사 곁을 지나가면 줍는다'); return; } if (P.under) return;
    if (chance(g.dirt * g.dirt * .06)) { this.jam = 1; SND.play('dry', .8); return; } g.am--; this.fcd = 60 / W.rpm; g.dirt = Math.min(1, g.dirt + .0015); SND.play(W.snd, .85, rand(.97, 1.03)); if (W.ping && g.am === 0) SND.play('ping', .5); if (W.bolt && g.am > 0) FX.q.push({ t: .35, f: () => SND.play('bolt', .5) });
    const k = this.adsK, st = [1, .72, .45][P.stance], spr = lerp(W.hip, W.ads, k) * (1 + P.sup * 1.3 + P.speed * .22) * lerp(1, st, .6), cp = Math.cos(P.pitch), c = P.cam, sx = Math.sin(P.yaw), cx = Math.cos(P.yaw); let dx = sx * cp + gauss() * spr, dy = Math.sin(P.pitch) + gauss() * spr, dz = cx * cp + gauss() * spr; const L = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= L; dy /= L; dz /= L;
    this.bullet(c.x, c.y, c.z, dx, dy, dz, W.dmg, g.am % 5 === 0 && W.auto); const mz = VM.muzzle(G.cam); FX.muzzle(mz.x, mz.y, mz.z, dx, dy, dz); VM.kick = 1; const r = W.rec * st * (1 + P.sup * .4); this.recoil += r; this.recY += rand(-.4, .4) * r;
  },
  bullet(x, y, z, dx, dy, dz, dmg, tr) { P.shots++; const h = Battle.fire(x, y, z, dx, dy, dz, US, { dmg, src: 'player', tracer: tr, sup: .5 }); if (h) { P.hits++; this.hm = .16; this.hmk = h.st === ST.DEAD || h.hp <= 0; } },
  reload() { const g = P.guns[P.cur]; if (P.mg) return; if (this.jam) { if (this.rel <= 0) { this.rel = this.relT = .9; this.clr = true; SND.play('bolt', .8); } return; } if (this.rel > 0 || g.am >= g.W.mag || g.res <= 0) return; this.rel = this.relT = g.W.rel * (P.stance === 2 ? 1.2 : 1) * (1 + P.sup * .25); this.clr = false; SND.play('cloth', .5); FX.q.push({ t: this.rel * .55, f: () => { if (this.rel > 0) SND.play('clipin', .8); } }); FX.q.push({ t: this.rel * .86, f: () => { if (this.rel > 0) SND.play('bolt', .7); } }); },
  release() { if (this.cook > 0 && P.alive) { P.nades--; this.throwN(Math.max(.25, 4.4 - this.cook), false); } this.cook = 0; },
  throwN(fuse, smoke) { this.thr = .55; const c = P.cam, cp = Math.cos(P.pitch + .2), v = P.stance === 2 ? 11 : 17; this.addNade({ x: c.x, y: c.y - .05, z: c.z, vx: Math.sin(P.yaw) * cp * v + P.vx * .5, vy: Math.sin(P.pitch + .2) * v, vz: Math.cos(P.yaw) * cp * v + P.vz * .5, fuse, src: 'player', smoke }); SND.play('cloth', .7); if (!smoke && chance(.5)) G.shoutRaw(pick(['수류탄 투척!', '수류탄 나간다!']), true); },
  addNade(n) { if (this.nadeList.length < 38) this.nadeList.push(n); },
  updateNades(dt) {
    const M = new THREE.Matrix4(); let k = 0; this.warn.length = 0; for (let i = 0; i < this.nadeList.length; i++) {
      const n = this.nadeList[i]; n.fuse -= dt; n.vy -= 9.8 * dt; const L = Math.sqrt(n.vx * n.vx + n.vy * n.vy + n.vz * n.vz) * dt; if (L > .01) { const ix = n.vx * dt / L, iy = n.vy * dt / L, iz = n.vz * dt / L, h = World.rayCols(n.x, n.y, n.z, ix, iy, iz, L + .06, true); if (h < L + .05) { const c = World.hitCol, rx = n.x - c.x, rz = n.z - c.z, lx = Math.abs(rx * c.c - rz * c.s) / c.hx, lz = Math.abs(rx * c.s + rz * c.c) / c.hz, ly = Math.abs(n.y - c.y) / c.hy; if (ly > lx && ly > lz) n.vy *= -.3; else { n.vx *= -.3; n.vz *= -.3; } n.vx *= .7; n.vz *= .7; } else { n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; } }
      const g = World.groundAt(n.x, n.z, n.y); if (n.y < g + .05) { n.y = g + .05; const e = 1, sx = World.h(n.x - e, n.z) - World.h(n.x + e, n.z), sz = World.h(n.x, n.z - e) - World.h(n.x, n.z + e); n.vy = Math.abs(n.vy) > 2 ? -n.vy * .25 : 0; n.vx = n.vx * .5 + sx * .6; n.vz = n.vz * .5 + sz * .6; }
      if (n.fuse <= 0) { this.nadeList.splice(i--, 1); if (n.smoke) { FX.smoke(n.x, n.y, n.z); SND.at('splash', n.x, n.y, n.z, .8); } else Battle.explode(n.x, n.y + .15, n.z, 2.9, n.src === 'player' ? 'player' : n.src === 'us' ? 'us' : 'gren'); continue; }
      if (n.src === 'ge' && hyp(n.x - P.x, n.z - P.z) < 9) this.warn.push(n); M.makeRotationX(n.fuse * 9); M.setPosition(n.x, n.y, n.z); this.nadeM.setMatrixAt(k++, M);
    } this.nadeM.count = k; this.nadeM.instanceMatrix.needsUpdate = true;
  },

  /* ── 매 프레임 ── */
  update(dt, rdt) {
    const K = In.k, sens = .0021 * In.sens * lerp(1, .55, this.adsK) * (1 - P.shock * .3); P.yaw -= In.mx * sens + In.edge * rdt * 1.6; P.pitch = clamp(P.pitch - In.my * sens, -1.45, 1.45); this.dx = In.mx * sens; this.dy = In.my * sens; In.mx = In.my = 0; for (const k of ['fcd', 'sw', 'thr', 'cc', 'nc', 'smT', 'hm', 'hitT', 'threatT']) if (this[k] > 0) this[k] -= dt; this.hitFlash = Math.max(0, this.hitFlash - dt * 2); this.noHit = (this.noHit || 0) + dt;
    const g = P.guns[P.cur], W = g.W; let f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - In.jy, s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + In.jx; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } if (P.mg) { this.lv = Math.hypot(f, s) > .6 ? (this.lv || 0) + dt : 0; if (this.lv > .3) this.leaveMg(); f = s = 0; } if (this.act && this.actK > 0 && this.act.heal) f = s = 0;
    if (this.stH > 0 && (this.stH -= rdt) <= 0) { this.stD = true; P.stance = P.stance === 2 ? 0 : 2; SND.play('cloth', .5); }
    const depth = World.wave(P.x, P.z, TIME.value) - P.y, wd = P.boat ? 0 : clamp(depth, 0, 2), wantRun = (K.ShiftLeft || K.ShiftRight || In.run) && f > .3 && !In.ads && this.rel <= 0; if (wantRun && P.stance && P.stam > .2) P.stance = 0; const run = wantRun && P.stance === 0 && P.stam > .02 && !this.tired;
    let sp = [2.9, 1.75, .85][P.stance]; if (run) sp = 5.5; if (In.ads) sp *= .6; sp *= W.w * (P.hp < 35 ? .8 : 1) * (1 - Math.min(.62, wd * .46)) * (1 - P.shock * .35); if (P.under) sp *= 1.3;
    if (run && l > .1) { P.stam -= dt * .08 * (1 + wd); if (P.stam <= .02) this.tired = true; } else P.stam = Math.min(1, P.stam + dt * (P.speed < .3 ? .17 : .09)); if (P.stam > .28) this.tired = false;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), ax = (sy * f - cy * s) * sp, az = (cy * f + sy * s) * sp, ac = this.grounded ? 11 : 2; P.vx = damp(P.vx, ax, ac, dt); P.vz = damp(P.vz, az, ac, dt); P.speed = hyp(P.vx, P.vz); P.still = P.speed > .8 ? 0 : P.still + dt;
    if (P.boat) { const b = P.boat; this.bx = clamp((this.bx || 0) + P.vx * dt, -1.35, 1.35); this.bz = clamp(this.bz + P.vz * dt, -3.6, b.ramp > .8 ? 9 : 3.9); if (b.st === 'in' && this.bz > -.6) this.bz = -.6; P.x = b.x + this.bx; P.z = b.z + this.bz; P.y = b.y - .5 - Math.max(0, this.bz - 4.9) * .3; this.grounded = true; this.hop = b.st !== 'in' && Math.abs(this.bx) > 1.3 && P.vx * this.bx > .8 ? (this.hop || 0) + dt : 0; if (this.hop > .2) this.hopOff(); else if (this.bz > 6.6) { P.boat = null; P.vy = 0; G.left(); SND.play('splash', .9); } }
    else {
      const ox = P.x, oz = P.z; P.x += P.vx * dt; P.z += P.vz * dt; for (const bt of Battle.boats) if (Math.abs(bt.x - P.x) < 2.3 && Math.abs(bt.z - P.z) < 5.6) { P.x = bt.x + Math.sign(P.x - bt.x || 1) * 2.3; } for (const t of Battle.tanks) if (t.on) World.push(t.box, P, .4, P.hgt); World.resolve(P, .34, P.hgt);
      if (World.wireAt(P.x, P.z) && !World.wireAt(ox, oz)) { P.z = oz; P.x = World.wireAt(P.x, oz) ? ox : P.x; P.vz = 0; if (G.t - (this.wt || 0) > 5) { this.wt = G.t; G.tip('철조망이 막고 있다. 폭약통으로 뚫어야 한다'); } }
      const lim = G.phase < PH.BUNKER ? [-205, 205, -75, 262] : [-205, 205, -10, G.phase === PH.COUNTER ? 300 : 285]; P.x = clamp(P.x, lim[0], lim[1]); P.z = clamp(P.z, lim[2], lim[3]);
      let gd = World.groundAt(P.x, P.z, P.y); const mv = hyp(P.x - ox, P.z - oz); if (gd > P.y + .05 && mv > 1e-4 && (gd - P.y) / mv > 1.35 && this.grounded) { const gx = World.groundAt(P.x, oz, P.y), gz = World.groundAt(ox, P.z, P.y); if ((gx - P.y) / (Math.abs(P.x - ox) + 1e-4) < 1.35) P.z = oz; else if ((gz - P.y) / (Math.abs(P.z - oz) + 1e-4) < 1.35) P.x = ox; else { P.x = ox; P.z = oz; } gd = World.groundAt(P.x, P.z, P.y); }
      /* 턱이나 낮은 장애물에 막히면 저절로 넘는다 */
      const bl = this.grounded && !P.stance && f > .5 && hyp(P.x - ox, P.z - oz) < sp * dt * .35; this.blk = bl ? (this.blk || 0) + dt : 0; if (this.blk > .16) { const h = World.h(P.x + sy * .8, P.z + cy * .8) - P.y, h2 = World.groundAt(P.x + sy * .75, P.z + cy * .75, P.y + .75) - P.y; if (h > .25 && h < 2.1 || h2 > .3 && h2 < 1.25) { this.blk = 0; P.vy = 3.7; this.grounded = false; this.mantle = .5; } }
      if (this.mantle > 0) { this.mantle -= dt; const h = World.h(P.x + sy * .7, P.z + cy * .7); if (h > P.y + .25 && h < P.y + 2.1 && f > 0) { P.vy = Math.max(P.vy, 3.6); P.x += sy * dt * 2.2; P.z += cy * dt * 2.2; this.mantle = Math.max(this.mantle, .1); } }
      const buoy = depth > 1.25 ? (K.Space ? 12.8 : P.stance ? 8.2 : 11.6) : depth > .6 ? 3 : 0; P.vy -= (9.8 - buoy) * dt; if (depth > .8) P.vy *= Math.exp(-dt * 3); P.y += P.vy * dt; if (P.y <= gd) { if (P.vy < -9) this.hurt((-P.vy - 8) * 7, 0, 0, 'fall'); P.y = damp(P.y < gd - .5 ? gd - .2 : P.y, gd, 22, dt); if (gd - P.y < .02) P.y = gd; P.vy = 0; this.grounded = true; } else if (P.y > gd + .12 && P.vy < -.2 || P.vy > .5) { this.grounded = false; if (P.vy <= 0 && P.y < gd + .35) { P.y = damp(P.y, gd, 14, dt); this.grounded = true; P.vy = -.5; } }
      for (const m of World.mines) if (m.live && hyp(m.x - P.x, m.z - P.z) < .62) { m.live = false; Battle.explode(m.x, m.y + .1, m.z, 3, 'mine'); World.mineMesh.setMatrixAt(m.i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    }
    /* 자세 · 시점 */
    P.hgt = damp(P.hgt, STH[P.stance], 8, dt); this.eye = damp(this.eye ?? 1.6, STE[P.stance], 8, dt); this.bob += P.speed * dt * (run ? 1.55 : 1.9); const bb = this.grounded ? Math.min(1, P.speed / 5) : 0;
    P.eyeY = P.y + this.eye; P.cam.set(P.x, P.eyeY + Math.abs(Math.sin(this.bob)) * .05 * bb, P.z); if (P.mg) { const m = P.mg; P.cam.set(m.x - Math.sin(P.yaw) * .62, m.y + .13, m.z - Math.cos(P.yaw) * .62); P.x = m.x - Math.sin(P.yaw) * .75; P.z = m.z - Math.cos(P.yaw) * .75; P.eyeY = P.cam.y; const off2 = angDiff(P.yaw, m.yaw); P.yaw = m.yaw + clamp(off2, -m.arc, m.arc); P.pitch = clamp(P.pitch, -.45, .3); m.aim = P.yaw; m.mesh.rotation.y = m.aim; m.mesh.rotation.x = -P.pitch; }
    const wv = World.wave(P.cam.x, P.cam.z, TIME.value), was = P.under; P.under = !P.boat && World.h(P.x, P.z) < -.3 && P.cam.y < wv; if (was !== P.under) SND.play('splash', .7); if (P.under) { P.breath -= dt / 15; if (P.breath <= 0) { P.breath = .05; this.hurt(14, 0, 0, 'drown'); } } else P.breath = Math.min(1, P.breath + dt * .5); if (depth > .25 && P.stance === 2 && P.speed < 4) g.dirt = Math.min(1, g.dirt + dt * .006);
    if (this.grounded && P.speed > .6) { const st = Math.floor(this.bob / Math.PI); if (st !== this.ls) { this.ls = st; SND.play(depth > .1 ? 'splash' : 'step', depth > .1 ? .3 : .22 * (P.stance ? .5 : 1), rand(.85, 1.15)); if (depth > .1 && !P.under && !P.boat) FX.impact(P.x + sy * .5, 0, P.z + cy * .5, 'water'); } } if (P.stance === 2 && P.speed > .3 && P.z > 0) g.dirt = Math.min(1, g.dirt + dt * .008);
    /* 부상 */
    if (P.bleed > .03) { P.hp -= P.bleed * dt; P.bleed = Math.max(0, P.bleed - dt * .012); if (P.hp <= 0) { this.last = 'bleed'; this.hurt(9, 0, 0, 'bleed'); } } else if (this.noHit > 7 && P.hp < 60) P.hp += dt * 2.4; P.sup = Math.max(0, P.sup - dt * (.17 + (this.squadN || 0) * .012)); P.shock = Math.max(0, P.shock - dt * .19);
    this.hb = (this.hb || 0) - dt; if ((P.hp < 40 || P.sup > .75) && this.hb < 0) { this.hb = P.hp < 25 ? .62 : .82; SND.play('heart', .7, 1, true); } this.br = (this.br || 0) - dt; if (P.stam < .4 && this.br < 0 && !P.under) { this.br = 1.35; SND.play('breath', .5); }
    /* 상호작용 */
    if ((this.at = (this.at || 0) - dt) < 0 || !this.act) { this.at = .12; const n = this.findAct(); if (!n || !this.act || n.t !== this.act.t) this.actK = 0; this.act = n; } if (this.act && K.KeyF && !this.fl) { this.actK += dt / this.act.hold; if (this.actK >= 1) { const a = this.act; this.actK = 0; this.act = null; this.fl = true; a.f(); } } else this.actK = 0; if (!K.KeyF) this.fl = false;
    if ((this.scT = (this.scT || 0) - dt) < 0) { this.scT = .35; this.scavenge(); this.support(); if ((this.gaT = (this.gaT || 0) - 1) < 0) { this.gaT = 5; this.gather(); } }
    /* 빈 총은 저절로 장전하고, 걸린 탄도 저절로 뺀다 */
    if (this.rel <= 0 && !P.mg && !P.boat && this.fcd <= .05 && this.sw <= 0 && !this.cook && (this.jam || g.am === 0 && g.res > 0)) { if ((this.arT = (this.arT || 0) + dt) > .25) { this.arT = 0; if (this.jam) G.tip('탄이 걸렸다. 약실을 비우는 중'); this.reload(); } } else this.arT = 0;
    if (In.touch) this.assist(dt);
    /* 무기 */
    const canAds = In.ads && this.rel <= 0 && !run && this.sw <= 0 && !this.cook && this.thr <= 0 && !P.mg; this.adsK = damp(this.adsK, canAds ? 1 : 0, 12 * W.w, dt); if (this.rel > 0) { this.rel -= dt; if (this.rel <= 0) { if (this.clr) { this.jam = 0; this.clr = false; g.dirt *= .55; if (g.am > 0) g.am--; } else { const n = g.id === 'garand' ? Math.min(8, g.res) : Math.min(W.mag - g.am, g.res); if (g.id === 'garand') { g.res += 0; g.am = n; } else g.am += n; g.res -= n; } } }
    if (this.cook) { this.cook += dt; if (this.cook > 4.4) { this.cook = 0; P.nades--; Battle.explode(P.x, P.eyeY - .3, P.z + .3, 2.9, 'gren'); } }
    if (P.mg) { const m = P.mg; m.over = Math.max(0, (m.over || 0) - dt * .22); if (m.lockT > 0) m.lockT -= dt; m.firing = false; if (In.fire && !(m.lockT > 0)) { this.ma = (this.ma || 0) + dt * 18; m.firing = true; while (this.ma > 1) { this.ma--; m.over += .0125; const cp = Math.cos(P.pitch), dx = Math.sin(P.yaw) * cp + gauss() * .006, dy = Math.sin(P.pitch) + gauss() * .006, dz = Math.cos(P.yaw) * cp + gauss() * .006; this.bullet(m.x, m.y + .05, m.z, dx, dy, dz, 90, chance(.3)); FX.muzzle(m.x + dx * .85, m.y, m.z + dz * .85, dx, dy, dz); this.recoil += .002; } if (m.over > 1) { m.lockT = 3.2; G.tip('총열 과열!'); } } SND.mgLoop(m.id, m.firing, m.x, m.y, m.z); }
    else if (In.fire && !run) { if (W.auto || !this.held) this.shoot(); this.held = true; } if (!In.fire) this.held = false;
    /* 반동 회복 · 흔들림 */
    const ry = this.recoil * Math.min(1, dt * 14); P.pitch = clamp(P.pitch + ry * .75, -1.45, 1.45); P.yaw += this.recY * Math.min(1, dt * 14) * .75; this.recoil -= ry; this.recY *= 1 - Math.min(1, dt * 14); const sw = (.0012 + P.sup * .006 + (1 - P.stam) * .003 + (P.hp < 50 ? .002 : 0)) * (P.stance === 2 ? .4 : P.stance ? .7 : 1); this.swx = Math.sin(TIME.value * 1.3) * sw + Math.sin(TIME.value * 3.1) * sw * .5; this.swy = Math.cos(TIME.value * 1.7) * sw + Math.sin(TIME.value * 4.3) * sw * .4; if (this.adsK > .5) { P.yaw += this.swx * dt * 2.4; P.pitch += this.swy * dt * 2.4; }
    if ((this.sq = (this.sq || 0) - dt) < 0) { this.sq = .4; this.squadN = 0; for (const a of Battle.ag) if (a.on && a.st === ST.FOLLOW) a.slot = this.squadN++; this.cover(); }
  },
  /* 터치 조준 보조: 조준선 가까이에 적이 있으면 살짝 끌어당긴다 */
  assist(dt) {
    if ((this.aaT = (this.aaT || 0) - dt) < 0) { this.aaT = .15; let b = null, bs = .085; const c = P.cam; if (this.adsK > .3 || In.fire) Battle.each(P.x, P.z, 75, (a, d) => { if (a.side !== GE || a.st === ST.DEAD || d < 2) return; const e = Math.abs(angDiff(Math.atan2(a.x - c.x, a.z - c.z), P.yaw)); if (e < bs && World.los(c.x, c.y, c.z, a.x, a.y + 1.1, a.z)) { bs = e; b = a; } }); this.aa = b; }
    const a = this.aa; if (!a || !a.on || a.st === ST.DEAD) return; const c = P.cam, k = Math.min(1, dt * 3.2), h = a.y + CLIP_H[a.clip] * .62; P.yaw += angDiff(Math.atan2(a.x - c.x, a.z - c.z), P.yaw) * k; P.pitch += (Math.atan2(h - c.y, hyp(a.x - c.x, a.z - c.z)) - P.pitch) * k;
  },
  cover() { let e = 0, n = 0; for (const m of Battle.mgs) { if (!m.a || m.sup > 1.15 || m.swap || m.user) continue; const d = hyp(m.x - P.x, m.z - P.z); if (d > 260 || Math.abs(angDiff(Math.atan2(P.x - m.x, P.z - m.z), m.yaw)) > m.arc) continue; n++; if (!FX.blocked(m.x, m.y, m.z, P.x, P.y + P.hgt * .6, P.z) && World.los(P.x, P.y + P.hgt * .75, P.z, m.x, m.y + .1, m.z - .9)) e++; } this.exposed = e; this.guns = n; },

  view(cam, dt) {
    const sh = FX.shake + P.shock * .25, t = TIME.value; cam.position.copy(P.cam); if (P.boat) { cam.position.x += Math.sin(t * 9) * .008; cam.position.y += Math.sin(t * 13) * .008; } cam.rotation.order = 'YXZ'; cam.rotation.set(P.pitch + (Math.sin(t * 47) * .5 + Math.sin(t * 29)) * sh * .014 + (P.boat ? -P.boat.pitch * .6 : 0), P.yaw + Math.PI + Math.sin(t * 37) * sh * .012, Math.sin(t * 41) * sh * .02 + (P.boat ? P.boat.roll : 0) + Math.sin(this.bob) * .004 * Math.min(1, P.speed));
    const g = P.guns[P.cur], base = cam.aspect < 1 ? 82 : 68, fov = lerp(base, base * g.W.zoom, this.adsK) + (P.speed > 4.4 ? 3 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = damp(cam.fov, fov, 14, dt); cam.updateProjectionMatrix(); }
    VM.update(cam, dt);
  },
};
