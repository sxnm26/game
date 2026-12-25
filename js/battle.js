'use strict';
/* 대규모 전투 시뮬레이션. 모든 총알은 실제 광선으로 지형·장애물·사람과 충돌한다 */
const US = 0, GE = 1;
const ST = { FREE: 0, BOAT: 1, EXIT: 2, MOVE: 3, COVER: 4, PINNED: 5, CLIMB: 6, ASSAULT: 7, FOLLOW: 8, WOUND: 9, DEAD: 10, POST: 11, RUNPOST: 12, CHARGE: 13, MEDIC: 14, HOLD: 15 };
const PH = { BOAT: 0, BEACH: 1, BREACH: 2, BLUFF: 3, BUNKER: 4, COUNTER: 5, END: 6 };
const NAMES1 = ['존', '빌리', '프랭크', '토머스', '레이', '월터', '앨버트', '조지프', '해럴드', '어니스트', '클래런스', '유진', '랠프', '도널드', '새뮤얼', '빈센트', '로이', '칼', '허버트', '레너드', '찰리', '에드', '루이스', '앤서니'], NAMES2 = ['밀스', '파커', '도노반', '코왈스키', '헤이스', '로시', '베넷', '그린', '오코너', '슈미트', '워커', '하퍼', '브룩스', '캘러핸', '노바크', '터너', '리드', '맥그리거', '페리', '산토스', '왓슨', '모건', '클라크', '프라이스'], TOWNS = ['버지니아 로어노크', '아이오와 데번포트', '펜실베이니아 앨투나', '텍사스 애머릴로', '뉴욕 브루클린', '오하이오 데이턴', '메릴랜드 커벌랜드', '켄터키 렉싱턴', '매사추세츠 로웰', '일리노이 피오리아', '조지아 메이컨', '캔자스 위치토', '버지니아 린치버그', '미시간 플린트'];
const newName = () => ({ name: `${pick(NAMES1)} ${pick(NAMES2)}`, age: irand(18, 27), town: pick(TOWNS) });

const Battle = {
  ag: [], live: [0, 0], corpses: [], corpseI: 0, boats: [], mgs: [], tanks: [], shells: [], scale: 600, stats: { usDead: 0, geDead: 0, landed: 0, saved: 0 }, reserve: 60, coverOrder: null,
  GC: 5, GX: 104, GZ: 132,
  init(scene, scale, Q) {
    this.scene = scene; this.scale = scale; this.cap = Math.round(scale * 1.15) + 260; this.maxCorpse = Q.corpses; this.Q = Q;
    this.crowd = new Crowd(scene, this.cap + Q.corpses, Q);
    for (let i = 0; i < this.cap; i++) this.ag.push({ i, on: false, side: 0, st: 0, x: 0, y: 0, z: 0, tx: 0, tz: 0, yaw: 0, sp: 0, clip: 0, ct: 0, pf: 0, bl: 0, hp: 0, sup: 0, t: 0, cd: 0, cov: null, boat: null, lx: 0, lz: 0, post: null, gun: null, look: 0, tint: 0, wet: 0, scale: 1, lane: 0, tgt: null, role: 0, vx: 0, vy: 0, vz: 0, fly: false, pitch: 0, think: 0, path: 0, who: null, slot: 0, sx: 0, sz: 0, gren: 1, hold: null });
    this.free = this.ag.map(a => a.i).reverse(); this.head = new Int32Array(this.GX * this.GZ); this.next = new Int32Array(this.cap);
    /* 상륙정 */
    const h = new GB(), c = 0x8b979a, c2 = 0x758186, wd = { mt: MT.WOOD, c: 0x8a7050 }; h.set({ mt: MT.PAINT, c });
    for (const s of [-1, 1]) {
      h.rbox(.07, 2.1, 9.8, .02, { at: [s * 1.63, .1, -.1] }); h.rbox(.36, .1, 9.8, .04, { at: [s * 1.7, 1.15, -.1], c: c2 }); for (let k = 0; k < 11; k++) h.rbox(.075, 1.62, .085, .015, { at: [s * 1.56, .3, -4.4 + k * .9], c: c2 }); for (const y of [-.1, .42, .92]) h.rbox(.05, .13, 9.6, .012, { at: [s * 1.575, y, -.1], ...wd });
      for (let k = 0; k < 6; k++) { const z = -3.6 + k * 1.5; h.add(new THREE.TorusGeometry(.19, .07, 8, 16), { at: [s * 1.78, .35, z], rot: [0, Math.PI / 2, 0], mt: MT.LEATHER, c: 0x2b2a28 }); h.beam([s * 1.8, .54, z], [s * 1.74, 1.14, z], .012, .012, { round: 5, mt: MT.CLOTH, c: 0x9c8b66 }); }
      let p = null; for (let k = 0; k <= 20; k++) { const z = -4.6 + k * .46, q = [s * 1.5, .98 - Math.abs(Math.sin(k * Math.PI / 4)) * .09, z]; if (p) h.beam(p, q, .014, .014, { round: 6, mt: MT.CLOTH, c: 0xa8966e }); p = q; } h.slab([[4.82, -.6], [4.82, 1.25], [4.55, 1.25], [4.1, -.6]], .16, .02, { at: [s * 1.62, 0, 0], c: c2 }, 1);
      for (let k = 0; k < 5; k++) h.box(.01, .24, .035, { at: [s * 1.67, .72, 2.5 + k * .28], c: 0xdedccf, mt: MT.PAINT }); h.cyl(.36, .36, .5, 16, { at: [s * .95, 1.15, -4.5], c: c2 }); h.cyl(.3, .3, .02, 16, { at: [s * .95, 1.41, -4.5], c: 0x1b1d1d }); }
    for (let k = 0; k < 24; k++) h.rbox(3.2, .06, .37, .01, { at: [0, -.53, -4.8 + k * .4], ...wd, c: [0x7d674b, 0x6f5a40, 0x88704f][k % 3] }); for (let k = 0; k < 11; k++) h.rbox(3.1, .035, .05, .01, { at: [0, -.485, -4.2 + k * .8], ...wd, c: 0x5b4933 }); h.rbox(3.3, 2.1, .1, .02, { at: [0, .1, -5] }); h.rbox(1.5, 1.0, 1.7, .1, { at: [0, 0, -3.9], c: 0x7d888b }); h.rbox(3.2, .08, 1.3, .02, { at: [0, .93, -4.4], c: c2 }); h.rbox(1, .9, .06, .02, { at: [-.6, 1.6, -3.85], c: c2 }); h.add(new THREE.TorusGeometry(.2, .018, 8, 22), { at: [-.6, 1.62, -4.12], rot: [.3, 0, 0], ...wd }); h.beam([.4, .95, -4.6], [.4, 2.5, -4.6], .02, .028, { round: 8, c: 0x565e60 });
    h.add(surfG((u, v) => { const z = -5 + v * 9.8, a = (u - .5) * Math.PI, bow = sstep(.72, 1, v); return [-Math.sin(a) * 1.64, -.6 - Math.cos(a) * .72 * (1 - bow * .85), z]; }, 10, 8), { c: 0x59645f });
    const r = new GB(); r.set({ mt: MT.PAINT, c }); r.rbox(3.12, 2.15, .08, .02, { at: [0, 1.07, 0] }); for (let k = 0; k < 6; k++) r.rbox(3, .075, .08, .015, { at: [0, .2 + k * .36, -.07], c: c2 }); for (const x of [-1.2, -.4, .4, 1.2]) r.rbox(.09, 2.05, .06, .015, { at: [x, 1.07, -.06], c: c2 }); for (let k = 0; k < 9; k++) r.rbox(2.9, .03, .04, .008, { at: [0, .15 + k * .23, -.115], ...wd, c: 0x5e4c36 }); for (const s of [-1, 1]) r.add(new THREE.TorusGeometry(.07, .016, 6, 14), { at: [s * 1.45, 2.02, -.08], mt: MT.RUST, c: 0x8b6a52 });
    const m = World.cmat; this.hullM = new THREE.InstancedMesh(h.build(), m, 46); this.rampM = new THREE.InstancedMesh(r.build(), m, 46); const f = new GB(); f.set({ mt: MT.PAINT, c: 0x7f8b8e }); for (const s of [-1, 1]) f.box(.22, 2.1, 9.8, { at: [s * 1.63, .1, -.1] }); f.box(3.3, 2.1, .1, { at: [0, .1, -5] }); f.box(3.2, .9, 1.7, { at: [0, .5, -4.2], c: c2 }); f.box(3.2, .06, 9.6, { at: [0, -.53, 0], ...wd }); f.add(surfG((u, v) => { const z = -5 + v * 9.8, a = (u - .5) * Math.PI; return [-Math.sin(a) * 1.64, -.6 - Math.cos(a) * .72 * (1 - sstep(.72, 1, v) * .85), z]; }, 6, 4), { c: 0x59645f });
    this.hullF = new THREE.InstancedMesh(f.build(), m, 46); for (const q of [this.hullM, this.rampM, this.hullF]) { q.frustumCulled = false; q.castShadow = q !== this.hullF; q.receiveShadow = true; q.count = 0; scene.add(q); }
    this.mgGeo = mg42(new GB()).build(); this.mgMat = m;
    CASES.forEach((k, i) => this.addGun(k.x, k.floor + 1.42, k.z - 2.55, Math.PI, .85, { cas: i, gx: k.x, gz: k.z - 1.85, gy: k.floor + .1, hx: k.x + .9, hz: k.z - 1.2 }));
    NESTS.forEach((x, i) => { const z = World.crest(x) - 5, y = World.h(x, z); this.addGun(x, y + .82, z - 1.2, Math.PI, 1.0, { nest: i, gx: x, gz: z - .35, gy: y - .32, hx: x + .8, hz: z }); });
    for (const m of this.mgs) this.manGun(m, true);
    for (const p of World.posts) if (chance(.82)) this.postAt(p);
    for (let i = 0; i < 4; i++) this.tanks.push(this.mkTank());
  },
  addGun(x, y, z, yaw, arc, o) { const mesh = new THREE.Mesh(this.mgGeo, this.mgMat); mesh.position.set(x, y, z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); const g = { id: this.mgs.length, x, y, z, yaw, arc, aim: yaw, pit: 0, a: null, b: null, st: 'scan', t: rand(1, 4), heat: 0, sup: 0, tgt: null, ax: 0, ay: 0, az: 0, ex: 0, ez: 0, acc: 0, rounds: 0, dead: false, re: 0, mesh, firing: false, swap: false, usable: false, ...o }; this.mgs.push(g); return g; },

  /* ── 병사 생성 ── */
  spawn(side, x, z, st) {
    const i = this.free.pop(); if (i === undefined) return null; const a = this.ag[i];
    Object.assign(a, { on: true, side, st, x, z, y: World.h(x, z), tx: x, tz: z, yaw: side ? Math.PI : 0, sp: 0, clip: CLIP.RUN, ct: rand(1), pf: 0, bl: 0, hp: 100, sup: 0, t: 0, cd: rand(1, 4), cov: null, boat: null, post: null, gun: null, tint: Math.random() * .98, wet: 0, scale: rand(.95, 1.05), lane: x + rand(-8, 8), tgt: null, role: 0, vx: 0, vy: 0, vz: 0, fly: false, pitch: 0, think: rand(.4), path: 0, who: null, slot: 0, gren: 1, hold: null });
    const w = Math.random(); a.look = LOOK.HELMET | (chance(.72) ? LOOK.PACK : 0) | (w < .74 ? LOOK.RIFLE : w < .9 ? LOOK.SMG : LOOK.BAR);
    if (side === US) { if (w > .955) { a.role = 1; a.look = LOOK.HELMET | LOOK.PACK | LOOK.MEDIC; } else if (w > .935) a.look = LOOK.HELMET | LOOK.RIFLE | LOOK.RADIO; else if (w > .9) a.look = LOOK.HELMET | LOOK.BANGA; } else a.look = LOOK.HELMET | (chance(.3) ? LOOK.PACK : 0) | (w < .78 ? LOOK.RIFLE : LOOK.SMG);
    return a;
  },
  release(a) { if (!a.on) return; a.on = false; a.st = 0; if (a.cov) { a.cov.n--; a.cov = null; } if (a.post) { if (a.post.a === a) a.post.a = null; a.post = null; } if (a.gun) { if (a.gun.a === a) a.gun.a = null; if (a.gun.b === a) a.gun.b = null; a.gun = null; } if (a.hold) { a.hold.u = null; a.hold = null; } this.free.push(a.i); },
  clip(a, c, t) { if (a.clip === c) return; a.pf = clipFrame(a.clip, a.ct); a.bl = 1; a.clip = c; a.ct = t ?? (ONESHOT.has(c) ? 0 : rand(1)); },
  postAt(p) { const a = this.spawn(GE, p.x, p.z, ST.POST); if (!a) return; a.y = p.y; a.post = p; p.a = a; this.clip(a, CLIP.STAND); a.yaw = Math.PI; return a; },
  manGun(g, full) { const mk = (x, z, s) => { const a = this.spawn(GE, x, z, ST.POST); if (a) { a.y = g.gy; a.gun = g; g[s] = a; a.look = LOOK.HELMET; this.clip(a, s === 'a' ? CLIP.GUNNER : CLIP.KNEEL); } return a; }; mk(g.gx, g.gz, 'a'); if (full) mk(g.hx, g.hz, 'b'); },

  /* ── 공간 격자 ── */
  rebuild() {
    this.head.fill(-1); const { GC, GX, GZ } = this; this.live[0] = this.live[1] = 0; this.nWound = 0;
    for (const a of this.ag) if (a.on) { if (a.st === ST.DEAD) continue; if (a.st === ST.WOUND) this.nWound++; else this.live[a.side]++; const i = clamp((a.x + 260) / GC | 0, 0, GX - 1), j = clamp((a.z + 280) / GC | 0, 0, GZ - 1), k = j * GX + i; this.next[a.i] = this.head[k]; this.head[k] = a.i; }
  },
  each(x, z, r, f) { const { GC, GX, GZ } = this; for (let j = Math.max(0, (z - r + 280) / GC | 0); j <= Math.min(GZ - 1, (z + r + 280) / GC | 0); j++) for (let i = Math.max(0, (x - r + 260) / GC | 0); i <= Math.min(GX - 1, (x + r + 260) / GC | 0); i++) for (let k = this.head[j * GX + i]; k >= 0; k = this.next[k]) { const a = this.ag[k], dx = a.x - x, dz = a.z - z, d2 = dx * dx + dz * dz; if (d2 < r * r) f(a, Math.sqrt(d2)); } },
  rayAgents(ox, oy, oz, dx, dy, dz, max, side) {
    const { GC, GX, GZ } = this; let i = Math.floor((ox + 260) / GC), j = Math.floor((oz + 280) / GC), best = max; this.hitA = null; this.hitHead = false; const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = Math.abs(GC / dx), tdz = Math.abs(GC / dz), hl = dx * dx + dz * dz;
    let tx = dx ? ((dx > 0 ? (i + 1) * GC : i * GC) - 260 - ox) / dx : Infinity, tz = dz ? ((dz > 0 ? (j + 1) * GC : j * GC) - 280 - oz) / dz : Infinity, t = 0;
    while (t < best) {
      if (i >= 0 && j >= 0 && i < GX && j < GZ) for (let k = this.head[j * GX + i]; k >= 0; k = this.next[k]) {
        const a = this.ag[k]; if (a.side !== side) continue; const rx = a.x - ox, rz = a.z - oz, tc = (rx * dx + rz * dz) / (hl + 1e-9); if (tc < .3 || tc > best) continue; const ex = rx - dx * tc, ez = rz - dz * tc, low = a.clip === CLIP.PRONE || a.clip === CLIP.CRAWL || a.st === ST.WOUND, rr = low ? .42 : .27; if (ex * ex + ez * ez > rr * rr) continue;
        const y = oy + dy * tc - a.y, H = CLIP_H[a.clip]; if (y < 0 || y > H || (a.st === ST.WOUND && chance(.7))) continue; best = tc; this.hitA = a; this.hitHead = y > H - .27 && !low;
      }
      if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; } if (t === Infinity || i < -1 || j < -1 || i > GX || j > GZ) break;
    }
    return best;
  },
  aabb(ox, oy, oz, dx, dy, dz, x0, x1, y0, y1, z0, z1) { let a = 0, b = Infinity, t0, t1; t0 = (x0 - ox) / dx; t1 = (x1 - ox) / dx; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); t0 = (y0 - oy) / dy; t1 = (y1 - oy) / dy; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); t0 = (z0 - oz) / dz; t1 = (z1 - oz) / dz; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); return a <= b ? a : Infinity; },
  rayDyn(ox, oy, oz, dx, dy, dz, max) {
    let best = max;
    for (const b of this.boats) { const tc = (b.z - oz) / (dz || 1e-9); if (tc < 0 && Math.abs(b.z - oz) > 8) continue; const px = ox + dx * tc; if (Math.abs(px - b.x) > 6 && Math.abs(ox - b.x) > 6) continue; const x = ox - b.x, y = oy - b.y, z = oz - b.z; for (const s of [-1.62, 1.62]) best = Math.min(best, this.aabb(x, y, z, dx, dy, dz, s - .1, s + .1, -1, 1.15, -5, 4.8)); best = Math.min(best, this.aabb(x, y, z, dx, dy, dz, -1.6, 1.6, -1, 1.15, -5.1, -4.9)); if (b.ramp < .35) best = Math.min(best, this.aabb(x, y, z, dx, dy, dz, -1.6, 1.6, -.6, 1.65, 4.75, 4.95)); }
    for (const t of this.tanks) if (t.on) { const h = World.hitBox(t.box, ox, oy, oz, dx, dy, dz); if (h < best) best = h; }
    return best;
  },

  /* 총알 한 발. side = 쏜 쪽 */
  fire(ox, oy, oz, dx, dy, dz, side, o) {
    const max = 430; let t = World.rayTerrain(ox, oy, oz, dx, dy, dz, max), kind = t < max ? 'sand' : '', col = null; const tc = World.rayCols(ox, oy, oz, dx, dy, dz, t, false); if (tc < t) { t = tc; col = World.hitCol; kind = col && col.p === .72 || col && col.p === .4 ? 'metal' : 'stone'; }
    const td = this.rayDyn(ox, oy, oz, dx, dy, dz, t); if (td < t) { t = td; kind = 'metal'; }
    if (dy < 0) { const tw = -oy / dy; if (tw < t && World.h(ox + dx * tw, oz + dz * tw) < -.12) { t = Math.min(t, tw + 1.5); kind = 'water'; this.tw = tw; } }
    const ta = this.rayAgents(ox, oy, oz, dx, dy, dz, t, 1 - side); let hit = null, head = this.hitHead; if (ta < t) { t = ta; hit = this.hitA; kind = 'flesh'; }
    if (side === GE && P.alive) { // 플레이어: 명중 또는 스쳐감
      const rx = P.x - ox, rz = P.z - oz, cy = P.eyeY - .1, q = rx * dx + (cy - oy) * dy + rz * dz;
      if (q > .4 && q < t + 1.5) { const ex = rx - dx * q, ey = cy - oy - dy * q, ez = rz - dz * q, d = Math.sqrt(ex * ex + ey * ey + ez * ez); const hd = hyp(ex, ez), yy = oy + dy * q - P.y, low = P.stance === 2; if (q < t && hd < (low ? .4 : .28) && yy > -.05 && yy < P.hgt) { t = q; hit = null; kind = 'flesh'; Player.hurt(o.dmg * (yy > P.hgt - .26 && !low ? 1.5 : 1) * (P.under ? .12 : 1), dx, dz, o.src || 'bullet'); } else if (d < 2.6) Player.nearMiss(d, ox, oz, ox + dx * q, oy + dy * q, oz + dz * q); }
    }
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
    if (o.tracer) FX.tracer(ox, oy, oz, dx, dy, dz, t, side === GE); if (hit) this.hurt(hit, o.dmg * (head ? 3 : 1), dx, dz, o.src);
    if (kind && FX.near(x, z, 170)) { const wt = kind === 'water' ? this.tw : t, X = ox + dx * wt, Y = oy + dy * wt, ZZ = oz + dz * wt; if (t > 60) FX.q.push({ t: t / 700, f: () => { FX.impact(X, Y, ZZ, kind); if (FX.near(X, ZZ, 16)) SND.at(kind === 'water' ? 'splash' : kind === 'metal' ? 'hitmetal' : 'hitsand', X, Y, ZZ, kind === 'metal' ? .35 : .5, 1, 4); } }); else FX.impact(X, Y, ZZ, kind); }
    if (side === US) { this.each(x, z, 3, a => { if (a.side === GE) a.sup = Math.min(2.2, a.sup + (o.sup || .28)); }); for (const g of this.mgs) if (g.a && Math.abs(g.x - x) < 4 && z > g.z - 8 && z < g.z + 5 && Math.abs(g.y - y) < 4.5) g.sup = Math.min(2.6, g.sup + (o.sup || .1)); }
    else if (o.mg) { this.each(x, z, 2.6, a => { if (a.side === US) a.sup = Math.min(2, a.sup + .22); }); }
    this.hx = x; this.hy = y; this.hz = z; return hit;
  },
  hurt(a, dmg, dx, dz, src) {
    if (!a.on || a.st === ST.DEAD) return; if (a.god > 0) return; a.hp -= dmg; if (a.hp > 0) { a.sup = 1.5; return; }
    if (a.side === US && a.st !== ST.WOUND && a.st !== ST.BOAT && a.st !== ST.EXIT && src !== 'blast' && a.z > 2 && this.nWound < 46 && chance(.3)) { if (a.cov) { a.cov.n--; a.cov = null; } if (a.hold) { a.hold.u = null; a.hold = null; } a.st = ST.WOUND; a.hp = 40; a.t = rand(45, 100); a.wet = 7; this.clip(a, CLIP.WOUND); if (FX.near(a.x, a.z, 14) && chance(.6)) G.shout(a, pick(['위생병! 위생병!!', '맞았어... 나 맞았어!', '으아악, 다리가...!', '누가 좀 도와줘!', '엄마...'])); return; }
    this.kill(a, dx, dz, src);
  },
  kill(a, dx, dz, src) {
    this.stats[a.side ? 'geDead' : 'usDead']++; if (a.st === ST.FOLLOW && a.who) G.log(`${a.who.name} 전사`); if (a.cov) { a.cov.n--; a.cov = null; } if (a.post) { if (a.post.a === a) a.post.a = null; a.post = null; } if (a.gun) { const g = a.gun; if (g.a === a) { g.a = null; g.re = rand(4, 8); g.firing = false; } if (g.b === a) g.b = null; a.gun = null; } if (a.hold) { a.hold.u = null; a.hold = null; }
    a.st = ST.DEAD; a.t = 0; a.wet = 7; const f = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw); this.clip(a, a.clip === CLIP.WOUND || a.clip === CLIP.PRONE || a.clip === CLIP.CRAWL ? a.clip : src === 'blast' ? pick([CLIP.DIEB, CLIP.DIES]) : chance(.25) ? CLIP.DIES : f > 0 ? CLIP.DIEF : CLIP.DIEB); if (src === 'player' || src === 'playerblast') G.onKill(a, src);
  },
  explode(x, y, z, pow, src = 'shell', kind) {
    const g = World.h(x, z), water = g < -.35 && y < .8; kind = kind || (water ? 'water' : 'sand'); if (water) y = 0; FX.explode(x, y, z, pow, kind); const big = pow > 3.4; SND.at(FX.near(x, z, 130) ? (big ? 'boom' : 'gren') : 'boomfar', x, y, z, big ? 1.5 : 1, 1, big ? 30 : 18); if (!water && y - g < 1.4 && pow > 2) World.crater(x, z, pow * .5);
    const R = pow * 2.1, player = src === 'player' || src === 'playerblast';
    for (const a of this.ag) if (a.on && a.st !== ST.DEAD) { const ex = a.x - x, ez = a.z - z, ey = a.y + .7 - y, d = Math.sqrt(ex * ex + ez * ez + ey * ey); if (d > R) continue; if (player && a.side === US) { a.sup = 1.2; continue; } if (!player && src === 'us' && a.side === US) continue; const low = CLIP_H[a.clip] < .7, dm = 190 * (1 - d / R) * (low ? .5 : 1) * (water ? .6 : 1); a.sup = Math.min(2.4, a.sup + 1); if (dm > 8 && World.rayCols(x, y + .4, z, ex / d, ey / d, ez / d, d, true) >= d - .3) { const was = a.st; this.hurt(a, dm, ex / d, ez / d, player ? 'playerblast' : 'blast'); if (a.st === ST.DEAD && was !== ST.DEAD && d < R * .65) { a.fly = true; a.vx = ex / (d + .3) * rand(2, 5); a.vz = ez / (d + .3) * rand(2, 5); a.vy = rand(3, 7.5) * (1 - d / R * .5); } } }
    for (const m of this.mgs) if (hyp(m.x - x, m.z - z) < R && Math.abs(m.y - y) < 4) m.sup = Math.min(4, m.sup + 2.4 * (src === 'naval' ? 1.8 : 1));
    if (P.alive) { const ex = P.x - x, ey = P.eyeY - .3 - y, ez = P.z - z, d = Math.sqrt(ex * ex + ey * ey + ez * ez) + .01; if (d < R * 2.4) { let vis = 1; if (d > 1.4 && !World.los(x, y + .5, z, P.x, P.eyeY - .2, P.z)) vis = .18; if (d < R) Player.hurt(150 * (1 - d / R) * vis * (P.stance === 2 ? .55 : P.stance ? .8 : 1) * (P.under ? .7 : 1) * (player ? .75 : 1), ex / d, ez / d, 'blast'); Player.stun(clamp((1 - d / (R * 2.4)) * (big ? 1.5 : 1), 0, 1) * (vis < 1 ? .6 : 1)); } }
  },

  /* ── 매 프레임 ── */
  update(dt) {
    this.dt = dt; this.rebuild(); this.updateBoats(dt); this.updateGuns(dt); this.updateTanks(dt); this.updateShells(dt); this.director(dt); if (this.coverOrder) { const o = this.coverOrder; if ((o.t -= dt) < 0) this.coverOrder = null; else if (o.t < 8.2) o.g.sup = Math.min(2.6, o.g.sup + dt * Math.min(1.4, .3 + o.n * .05)); } /* 참여 인원이 많을수록 빨리 제압된다 */
    this.nClimb = 0; for (const a of this.ag) if (a.on && (a.st === ST.CLIMB || a.st === ST.ASSAULT)) this.nClimb++;
    for (const a of this.ag) if (a.on) this.agent(a, dt);
  },
  move(a, tx, tz, sp, dt, run) {
    let dx = tx - a.x, dz = tz - a.z; const d = hyp(dx, dz); if (d < .35) { a.sp = 0; return true; } dx /= d; dz /= d; dx += a.sx; dz += a.sz; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
    a.yaw += angDiff(Math.atan2(dx, dz), a.yaw) * Math.min(1, dt * 7); const g = World.h(a.x, a.z), w = -g + .1; if (w > .25) sp *= clamp(1 - (w - .2) * .62, .34, 1); const s2 = World.h(a.x + dx, a.z + dz) - g; if (s2 > .3) sp *= clamp(1.25 - s2, .4, 1); const st = sp * dt; const nx = a.x + dx * st, nz = a.z + dz * st; if (a.side === US && World.wireAt(nx, nz) && !World.wireAt(a.x, a.z)) return true; a.x = clamp(nx, -232, 232); a.z = nz; a.sp = sp;
    this.clip(a, w > .55 ? CLIP.WADE : a.sup > .9 || run === 2 ? CLIP.CROUCH : run === 1 ? CLIP.CHARGE : CLIP.RUN); return false;
  },
  ground(a, dt) { if (P.alive && !P.boat && !P.mg) { const dx = a.x - P.x, dz = a.z - P.z, d2 = dx * dx + dz * dz; if (d2 < .8 && d2 > 1e-4 && a.st !== ST.WOUND) { const d = Math.sqrt(d2), k = (.9 - d) * Math.min(1, dt * 10) / d; a.x += dx * k; a.z += dz * k; } } const g = World.h(a.x, a.z); let y = g; if (g < -1.25) y = Math.max(g, -1.32 + World.wave(a.x, a.z, TIME.value) * .7); a.y = damp(a.y, y, 14, dt); if (g < -.4) a.wet = Math.max(a.wet, Math.min(4, -g * 4 | 0)); const low = CLIP_H[a.clip] < .7; if (low) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); a.pitch = damp(a.pitch, -Math.atan2(World.h(a.x + s * .8, a.z + c * .8) - World.h(a.x - s * .8, a.z - c * .8), 1.6), 8, dt); } else a.pitch = damp(a.pitch, 0, 8, dt); },
  separate(a) { let sx = 0, sz = 0; this.each(a.x, a.z, 1.5, (b, d) => { if (b !== a && d > .01) { const f = (1.5 - d) / 1.5 / d; sx += (a.x - b.x) * f; sz += (a.z - b.z) * f; } }); a.sx = clamp(sx * .9, -1, 1); a.sz = clamp(sz * .6, -.7, .7); },
  /* 보이는 적 고르기 */
  seek(a, range, tries) {
    let best = null, bs = 1e9; const ey = a.y + (CLIP_H[a.clip] < .7 ? .45 : 1.35), foe = 1 - a.side;
    const test = t => { const d = hyp(t.x - a.x, t.z - a.z); if (d > range || d > bs) return; const h = t === P ? P.hgt * .75 : CLIP_H[t.clip] * .8; if (FX.blocked(a.x, ey, a.z, t.x, t.y + h, t.z) || !World.los(a.x, ey, a.z, t.x, t.y + h, t.z)) return; bs = d; best = t; };
    if (range < 90) { let n = 0; this.each(a.x, a.z, Math.min(range, 45), (b) => { if (b.side === foe && b.st !== ST.WOUND && n++ < 9) test(b); }); if (best) { if (foe === US && P.alive && chance(.4)) test(P); return best; } }
    for (let k = 0; k < tries; k++) { const b = this.ag[Math.random() * this.cap | 0]; if (b.on && b.side === foe && b.st < ST.WOUND || b.on && b.st > ST.DEAD && b.side === foe) if (b.st !== ST.BOAT) test(b); }
    if (foe === US && P.alive && !P.boat && G.t - G.phaseT > 4) { const d = hyp(P.x - a.x, P.z - a.z); if (chance(d < 40 ? .7 : .12 * G.dif.focus)) { bs = 1e9; const o = best; best = null; test(P); if (!best) best = o; } } return best;
  },
  shoot(a, t, spread) {
    const low = CLIP_H[a.clip] < .7, sy = a.y + (low ? .36 : a.clip === CLIP.KNEEL ? .98 : 1.4), s = Math.sin(a.yaw), c = Math.cos(a.yaw), ox = a.x + s * .8 - c * .1, oz = a.z + c * .8 + s * .1, isP = t === P, ty = t.y + (isP ? P.hgt * .7 : (CLIP_H[t.clip] || 1.2) * .62); let dx = t.x - ox, dy = ty - sy, dz = t.z - oz, wild = 1; if (isP) { if (G.t < (this.tokT || 0)) wild = 5; else this.tokT = G.t + G.dif.gap; } const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, e = spread * (1 + a.sup * .8) * (isP ? 1.7 * wild : 1); /* 플레이어에게 정조준하는 사수 수를 제한 */ dx = dx / L + gauss() * e; dy = dy / L + gauss() * e * .7; dz = dz / L + gauss() * e;
    this.fire(ox, sy, oz, dx, dy, dz, a.side, { dmg: a.side ? (isP ? 30 * G.dif.dmg : 70) : 70, src: 'npc', tracer: chance(.08), sup: this.coverOrder && a.side === US ? .36 : .1 }); FX.muzzle(ox, sy, oz, dx, dy, dz); const auto = a.look & (LOOK.SMG | LOOK.BAR); if (FX.near(ox, oz, 220)) SND.at(a.side ? (auto ? 'smg' : 'rifle') : (a.look & LOOK.BAR ? 'bar' : auto ? 'smg' : 'garand'), ox, sy, oz, .55, 1, 9);
  },
  grenade(a, t) { const d = hyp(t.x - a.x, t.z - a.z), v = Math.sqrt(d * 9.8) * 1.02, dx = (t.x - a.x) / d, dz = (t.z - a.z) / d; this.clip(a, CLIP.THROW); a.gren--; a.cd = 2; FX.q.push({ t: .5, f: () => { if (a.on && a.st !== ST.DEAD) Player.addNade({ x: a.x, y: a.y + 1.6, z: a.z, vx: dx * v * .7 + gauss(), vy: v * .7, vz: dz * v * .7 + gauss(), fuse: rand(2.6, 3.6), src: a.side ? 'ge' : 'us' }); } }); },

  agent(a, dt) {
    a.ct += dt * (a.sp > 0 ? clamp(a.sp / 3.6, .55, 1.4) : 1); if (a.bl > 0) a.bl = Math.max(0, a.bl - dt * 5.5); a.sup = Math.max(0, a.sup - dt * .28); if (a.god > 0) a.god -= dt; a.cd -= dt; const S = ST, C = CLIP;
    if ((a.think -= dt) < 0) { a.think = rand(.25, .45); if (a.sp > 0) this.separate(a); else a.sx = a.sz = 0; a.tick = true; } else a.tick = false;
    switch (a.st) {
      case S.BOAT: { const b = a.boat; a.x = b.x + a.lx; a.z = b.z + a.lz; a.y = b.y - .5; a.yaw = 0; a.wet = 1; if (b.st === 'unload') { a.st = S.EXIT; a.t = (3.6 - a.lz) * .42 + rand(.3); } return; }
      case S.EXIT: { const b = a.boat; if (!b || !b.on) { a.st = S.MOVE; a.boat = null; return; } if ((a.t -= dt) > 0) { a.x = b.x + a.lx; a.y = b.y - .5; return; } a.sp = 2.7; a.z += dt * (a.z - b.z > 5 ? 1.6 : 2.6); a.x += (b.x + a.lx * (a.z - b.z > 4 ? 2.2 : .8) - a.x) * dt * 1.5; this.clip(a, a.z - b.z > 5.6 ? C.WADE : C.CROUCH); a.y = damp(a.y, a.z - b.z > 6.6 ? Math.max(World.h(a.x, a.z), -1.3) : b.y - .5 - Math.max(0, a.z - b.z - 5) * .3, 12, dt); if (a.z - b.z > 8) { a.boat = null; a.st = S.MOVE; a.lane = clamp(a.x + rand(-14, 14), -200, 200); this.stats.landed++; } return; }
      case S.MOVE: {
        if (a.t <= 0 || a.t === undefined) { a.t = 99; if (a.cov) { a.cov.n--; a.cov = null; } if (a.z > 116) { a.tx = clamp(a.lane + rand(-9, 9), -215, 215); a.tz = 142.9 - Math.random() * 2.4; } else { const c = World.findCover(a.x, a.z, a.lane); if (c && chance(.88)) { a.cov = c; c.n++; a.tx = c.x + rand(-1, 1) * (c.cap > 4 ? 1.7 : c.cap > 1 ? .75 : .1); a.tz = c.z - Math.random() * .8; } else { a.tx = a.lane + rand(-5, 5); a.tz = Math.min(142, a.z + rand(9, 18)); } } }
        if (this.move(a, a.tx, a.tz, rand(3.9, 5) * (a.sup > 1.2 ? .75 : 1), dt)) { a.sp = 0; if (a.tz > 139) { a.st = S.PINNED; a.role2 = chance(.5); a.t = rand(3, 9); this.clip(a, a.role2 ? (chance(.5) ? C.KNEEL : C.PRONE) : C.COWER); a.tyaw = a.role2 ? rand(-.2, .2) : Math.PI + rand(-.5, .5); } else { a.st = S.COVER; a.t = (a.cov ? rand(1.6, 6) : rand(.8, 2)) + a.sup * 2; const wd = -World.h(a.x, a.z); this.clip(a, wd > .5 ? C.WADE : wd > .15 ? C.KNEEL : a.cov && a.cov.kind === 'tank' ? C.KNEEL : chance(.75) ? C.PRONE : C.KNEEL); } }
        else if (a.tick && a.sup > 1.4 && World.h(a.x, a.z) > 0 && chance(.12)) { a.st = S.COVER; a.t = rand(1, 3); this.clip(a, C.PRONE); a.sp = 0; if (a.cov) { a.cov.n--; a.cov = null; } } break;
      }
      case S.COVER: a.sp = 0; a.t -= dt; a.yaw += angDiff(0, a.yaw) * dt * 4; if (a.role === 1 && a.tick && this.medicSeek(a)) break; if (a.t < 0 && a.sup < 1.6) { a.st = S.MOVE; a.t = 0; } else if (a.cd < 0) { a.cd = rand(2.5, 6) * (this.coverOrder && this.inOrder(a) ? .22 : 1); if (a.look & 7 && FX.near(a.x, a.z, 220)) this.shootBluff(a); } break;
      case S.PINNED: a.sp = 0; a.t -= dt; a.yaw += angDiff(a.tyaw, a.yaw) * dt * 5; if (a.role === 1 && a.tick && this.medicSeek(a)) break;
        if (this.coverOrder && this.inOrder(a) && a.look & 7) { if (a.clip === C.COWER) { this.clip(a, C.KNEEL); a.tyaw = 0; a.role2 = true; } if (a.cd < 0) { a.cd = rand(.5, 1.3); this.shootBluff(a); } }
        else if (a.role2 && a.cd < 0 && a.look & 7) { a.cd = rand(2, 6); this.shootBluff(a); }
        if (a.t < 0) { a.t = rand(3, 8); if (chance(.25)) { a.role2 = !a.role2; a.tyaw = a.role2 ? 0 : Math.PI + rand(-.5, .5); this.clip(a, a.role2 ? (chance(.5) ? C.KNEEL : C.PRONE) : C.COWER); } if (World.gaps.length && G.phase >= PH.BLUFF && this.nClimb < this.scale * .3) { let g = null, bd = 110; for (const q of World.gaps) { const d = Math.abs(q.x - a.x); if (d < bd) { bd = d; g = q; } } if (g && chance(.75)) { a.st = S.CLIMB; a.lane = g.x + rand(-3.4, 3.4); a.path = 0; } } } break;
      case S.CLIMB: { const pz = [151, 164, 196, 214, World.crest(a.lane) - 3][a.path]; const tx = a.path === 0 ? a.lane : a.lane + Math.sin(a.i + a.path) * 1.5; if (this.move(a, tx, pz, a.sup > 1.3 ? 1.9 : 3.5, dt)) { a.path++; if (a.path > 4) { a.st = S.ASSAULT; a.t = 0; a.tgt = null; } } if (a.tick && a.cd < 0 && a.look & 7) { a.cd = rand(2, 5); const t = this.seek(a, 60, 2); if (t) this.shoot(a, t, .02); } break; }
      case S.ASSAULT: case S.HOLD: case S.CHARGE: this.assault(a, dt); break;
      case S.FOLLOW: this.follow(a, dt); break;
      case S.MEDIC: { const w = a.tgt; if (!w || !w.on || w.st !== S.WOUND) { a.tgt = null; a.st = a.z > 138 ? S.PINNED : S.COVER; a.t = 1; a.tyaw = 0; this.clip(a, C.KNEEL); break; } if (hyp(w.x - a.x, w.z - a.z) > 1.1) { this.move(a, w.x, w.z, 4.2, dt, 2); a.t = 4; } else { a.sp = 0; this.clip(a, C.HEAL); a.yaw = Math.atan2(w.x - a.x, w.z - a.z); if ((a.t -= dt) < 0) { if (chance(.75)) { this.revive(w); this.stats.saved++; } else this.kill(w, 0, 1, 'npc'); } } break; }
      case S.WOUND: a.sp = 0; if ((a.t -= dt) < 0) this.kill(a, 0, 1, 'npc'); if (World.h(a.x, a.z) < -.3) this.kill(a, 0, 1, 'npc'); break;
      case S.POST: this.german(a, dt); return;
      case S.RUNPOST: { const o = a.post || a.gun; if (!o) { a.st = S.CHARGE; break; } const x = a.post ? o.x : o.gx, z = a.post ? o.z : o.gz; if (this.move(a, x, z, 4.6, dt)) { a.st = S.POST; a.y = a.post ? o.y : o.gy; a.x = x; a.z = z; if (a.gun) { a.gun.a = a; this.clip(a, C.GUNNER); } else this.clip(a, C.STAND); } break; }
      case S.DEAD: this.dead(a, dt); return;
    }
    this.ground(a, dt);
  },
  inOrder(a) { return hyp(a.x - P.x, a.z - P.z) < 45; },
  medicSeek(a) { let b = null, bd = 34; this.each(a.x, a.z, 34, (w, d) => { if (w.st === ST.WOUND && d < bd && !w.heal) { bd = d; b = w; } }); if (!b) return false; if (a.cov) { a.cov.n--; a.cov = null; } a.tgt = b; a.st = ST.MEDIC; a.t = 4; b.t += 25; return true; },
  revive(w) { w.hp = 70; w.st = w.z > 130 && w.z < 150 ? ST.PINNED : ST.COVER; w.t = rand(6, 12); w.tyaw = Math.PI; w.role2 = false; this.clip(w, w.st === ST.PINNED ? CLIP.COWER : CLIP.PRONE); },
  shootBluff(a) { // 절벽 위 기관총/참호를 향한 견제 사격
    let t = null; const o = this.coverOrder; if (o && this.inOrder(a)) t = o.g; else if (chance(.5)) { const g = pick(this.mgs); if (g.a && Math.abs(g.x - a.x) < 110) t = g; } if (!t) { const p = pick(World.posts); if (p.a && Math.abs(p.x - a.x) < 110) t = p; } if (!t) return;
    a.yaw = a.tyaw = Math.atan2(t.x - a.x, t.z - a.z); this.shoot(a, { x: t.x, y: t.y + (t.gy !== undefined ? .1 : .6), z: t.z, clip: CLIP.PRONE }, .011);
  },
  german(a, dt) {
    a.sp = 0; if (a.gun) { const g = a.gun; if (g.a !== a && !g.a) { a.t -= dt; if (a.t < -2.5) { g.b = null; g.a = a; a.x = g.gx; a.z = g.gz; this.clip(a, CLIP.GUNNER); a.t = 0; } } if (g.a === a) { a.yaw = g.aim; a.y = g.gy - (g.sup > 1.2 ? .5 : 0); } let near = null; if (a.tick) { near = this.closeFoe(a, 9); if (near && a.cd < 0) { a.yaw = Math.atan2(near.x - a.x, near.z - a.z); this.shoot(a, near, .045); a.cd = rand(.7, 1.4); } } return; }
    const p = a.post; if (!p) { a.st = ST.CHARGE; return; } const hide = a.sup > 1; a.y = damp(a.y, p.y - (hide ? .75 : 0), 6, dt); if (a.tick && a.cd < 0 && !hide) { const nf = this.closeFoe(a, 22), t = nf || this.seek(a, 235, 7); if (t) { a.yaw = Math.atan2(t.x - a.x, t.z - a.z); const d = hyp(t.x - a.x, t.z - a.z); if (nf && d > 7 && d < 20 && a.gren > 0 && chance(.16)) this.grenade(a, t); else this.shoot(a, t, d < 25 ? .03 : .0085); a.cd = nf ? rand(.9, 2) : rand(2, 4.5); } else a.cd = rand(.5, 1.5); }
  },
  closeFoe(a, r) { let b = null, bd = r; this.each(a.x, a.z, r, (o, d) => { if (o.side !== a.side && o.st !== ST.WOUND && d < bd && Math.abs(o.y - a.y) < 6 && World.los(a.x, a.y + 1.3, a.z, o.x, o.y + 1, o.z)) { bd = d; b = o; } }); if (a.side === GE && P.alive) { const d = hyp(P.x - a.x, P.z - a.z); if (d < bd && World.los(a.x, a.y + 1.3, a.z, P.x, P.eyeY, P.z)) b = P; } return b; },
  assault(a, dt) {
    const ge = a.side === GE; if (a.tick && a.cd < 0 && a.look & 7) { const t = this.seek(a, ge ? 95 : 85, 5); a.tgt = t; if (t) { const d = hyp(t.x - a.x, t.z - a.z); a.yaw = Math.atan2(t.x - a.x, t.z - a.z); if (d > 8 && d < 26 && a.gren > 0 && chance(.12)) { this.grenade(a, t); a.sp = 0; return; } a.sp = 0; if (a.clip !== CLIP.PRONE) this.clip(a, chance(.65) ? CLIP.KNEEL : CLIP.STAND); this.shoot(a, t, d < 25 ? .03 : .022); a.cd = a.look & (LOOK.SMG | LOOK.BAR) ? rand(.18, .8) : rand(.9, 2.1); a.t = rand(.6, 1.8); return; } a.cd = rand(.3, .8); }
    a.t -= dt; if (a.t > 0) { a.sp = 0; return; }
    if (ge) { const c = G.cp; if (!c) return; if (a.sup > 1.5 && chance(.02)) { a.t = rand(1.5, 4); this.clip(a, CLIP.PRONE); return; } const d = hyp(c.x - a.x, c.z - a.z); if (d < 4) { a.t = 2; a.sp = 0; this.clip(a, CLIP.KNEEL); return; } if (this.move(a, d > 40 ? c.x + a.lane : c.x + a.lane * .15, d > 40 ? Math.max(c.z + 32, a.z - 20) : c.z, 3.7, dt, 1) || chance(.0045)) { a.t = rand(.8, 2.6); a.sp = 0; this.clip(a, chance(.5) ? CLIP.PRONE : CLIP.KNEEL); } return; }
    if (a.st === ST.HOLD || G.phase >= PH.COUNTER || this.geTrench < 3) { // 점령한 참호를 지킨다
      if (!a.hold) { a.st = ST.HOLD; let b = null, bs = 1e9; for (const p of World.posts) if (!p.u) { const s = Math.abs(p.x - a.x) + Math.abs(p.x - (G.cp ? G.cp.x : a.x)) * .7 + rand(12); if (s < bs) { bs = s; b = p; } } if (b) { b.u = a; a.hold = b; } else a.hold = { x: a.x + rand(-6, 6), z: World.crest(a.x) + rand(4, 12) }; a.t2 = 0; }
      const hx = a.hold.x, hz = (a.hold.a !== undefined ? World.trenchZ(hx) + 3 : a.hold.z); if (this.move(a, hx, hz, 3.4, dt)) { a.sp = 0; this.clip(a, a.i % 3 ? CLIP.PRONE : CLIP.KNEEL); a.yaw += angDiff(0, a.yaw) * dt * 3; a.t = .4; } return;
    }
    let tx = a.lane, tz = World.crest(a.x); if (!a.goal || !a.goal.a && !a.goal.gx || a.goal.gx && !a.goal.a || a.tick && chance(.05)) { let b = null, bs = 1e9; for (const p of World.posts) if (p.a) { const s = Math.abs(p.x - a.x) + rand(9); if (s < bs) { bs = s; b = p; } } for (const g of this.mgs) if (g.a && g.cas === undefined && !g.usable) { const s = Math.abs(g.gx - a.x) * .8 + rand(9); if (s < bs) { bs = s; b = g; } } a.goal = b; } if (a.goal) { tx = a.goal.x + Math.sign(a.x - a.goal.x) * 5; tz = World.crest(tx) + (a.i % 2 ? 3.4 : -3.4); } if (this.move(a, tx, tz, a.sup > 1.2 ? 2.2 : 3.4, dt, 1)) { a.t = rand(.5, 1.2); a.sp = 0; this.clip(a, CLIP.KNEEL); a.cd = Math.min(a.cd, .3); }
  },
  follow(a, dt) {
    if (!P.alive) { this.dismiss(a); return; } const k = a.slot, r = 2.2 + (k / 5 | 0) * 1.8, an = P.yaw + Math.PI + ((k % 5) - 2) * .55, tx = P.x + Math.sin(an) * r; let tz = P.z + Math.cos(an) * r; if (P.boat) return; const d = hyp(tx - a.x, tz - a.z); if (d > 70) { this.dismiss(a); return; }
    if (d > (a.sp > 0 ? .7 : 2.6)) { this.move(a, tx, tz, clamp(d * 1.1, 2.4, 5.6), dt, P.stance ? 2 : 1); if (a.cd > 0 || d > 7) return; } else { a.sp = 0; this.clip(a, P.stance === 2 || a.sup > 1.4 ? CLIP.PRONE : CLIP.KNEEL); if (a.cd > .4) a.yaw += angDiff(P.yaw, a.yaw) * dt * 3; }
    if (a.role === 1 && a.tick && this.medicSeek(a)) return; if (a.cd < 0 && a.tick && a.look & 7) { const o = this.coverOrder; if (o) { this.shootBluff(a); a.cd = rand(.4, 1); return; } const t = this.seek(a, 110, 4); if (t) { a.yaw = Math.atan2(t.x - a.x, t.z - a.z); this.shoot(a, t, .018); a.cd = a.look & (LOOK.SMG | LOOK.BAR) ? rand(.15, .7) : rand(.8, 1.8); } else { a.cd = rand(.4, 1); if (P.z > 135 && P.z < 160 && chance(.4)) this.shootBluff(a); } }
  },
  dismiss(a) { a.who = null; a.lane = a.x; a.t = 0; a.st = a.z > 205 ? ST.ASSAULT : a.z > 150 ? ST.CLIMB : ST.MOVE; if (a.st === ST.CLIMB) { a.path = a.z < 164 ? 1 : a.z < 196 ? 2 : 3; let b = 0, bd = 1e9; for (const q of World.gaps) { const d = Math.abs(q.x - a.x); if (d < bd) { bd = d; b = q.x; } } a.lane = b; } },
  dead(a, dt) {
    a.t += dt; const g = World.h(a.x, a.z); if (a.fly) { a.vy -= 13 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (a.y <= g) { a.y = g; a.fly = false; } } else if (a.t < 1 || g > -.2) { const u = a.gun === null && Math.abs(a.y - g) < 2.6 && !CASES.some(c => Math.abs(a.x - c.x) < 3.4 && Math.abs(a.z - c.z) < 3.2); if (u) a.y = damp(a.y, g < -.5 ? Math.max(g, World.wave(a.x, a.z, TIME.value) - .3) : g, 9, dt); } if (a.t > .4) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); a.pitch = damp(a.pitch, clamp(-Math.atan2(World.h(a.x + s * .7, a.z + c * .7) - World.h(a.x - s * .7, a.z - c * .7), 1.4), -.7, .7), 6, dt); } if (!a.fly && a.t > 3.4) { const c = { ger: a.side, x: a.x, y: a.y, z: a.z, yaw: a.yaw, f: clipFrame(a.clip, a.ct), p: a.pitch, l: a.look, t: a.tint + Math.floor(a.wet), s: a.scale, w: g < -.25 }; if (this.corpses.length < this.maxCorpse) this.corpses.push(c); else { this.corpses[this.corpseI] = c; this.corpseI = (this.corpseI + 1) % this.maxCorpse; } this.release(a); }
  },

  /* ── 기관총 ── */
  updateGuns(dt) {
    let near = null, nd = 1e9; for (const g of this.mgs) {
      g.sup = Math.max(0, g.sup - dt * .22); const was = g.firing; g.firing = false; if (g.user) { SND.mgLoop(g.id, false); continue; } g.mesh.rotation.y = g.aim; g.mesh.rotation.x = -g.pit;
      if (g.dead || !g.a) { if (was) SND.mgLoop(g.id, false); if (!g.dead && !g.usable && !g.b && this.reserve > 0 && G.phase < PH.COUNTER && (g.re -= dt) < 0) { g.re = rand(14, 24) * (G.phase >= PH.BUNKER ? 2 : 1); let bl = false; this.each(g.x, g.z, 10, a => { if (a.side === US) bl = true; }); if (!bl && hyp(P.x - g.x, P.z - g.z) > 12) { this.reserve--; if (g.cas !== undefined) this.manGun(g, false); else { const a = this.spawn(GE, g.gx + rand(-4, 4), World.crest(g.gx) + 22, ST.RUNPOST); if (a) a.gun = g; } } } continue; }
      if (g.a.st !== ST.POST) continue; g.t -= dt; if (g.swap) { if (g.t < 0) { g.swap = false; g.rounds = 0; g.st = 'scan'; g.t = .3; } if (was) SND.mgLoop(g.id, false); continue; }
      if (g.sup > 1.15) { if (was) SND.mgLoop(g.id, false); g.st = 'scan'; g.t = rand(.5, 1.4); continue; }
      if (g.st === 'scan') { if (g.t < 0) { this.gunTarget(g); if (!g.tgt) g.t = rand(.4, 1); } }
      else { const T = g.tgt, ok = T && (T === P ? P.alive : T.on && T.st !== ST.DEAD && T.st !== ST.WOUND); if (ok) { const k = Math.min(1, dt * 2.6), low = T === P ? P.hgt < .8 : CLIP_H[T.clip] < .7; g.ax = lerp(g.ax, T.x, k); g.ay = lerp(g.ay, T.y + (low ? .25 : .9), k); g.az = lerp(g.az, T.z, k); }
        g.ex *= Math.exp(-dt * 1.5); g.ez *= Math.exp(-dt * 1.5); const X = g.ax + g.ex + Math.sin(G.t * 2.3 + g.id) * .9, Zz = g.az + g.ez, dx = X - g.x, dy = g.ay - g.y, dz = Zz - g.z, L = Math.sqrt(dx * dx + dy * dy + dz * dz); g.aim += angDiff(Math.atan2(dx, dz), g.aim) * Math.min(1, dt * 14); g.pit = Math.asin(dy / L); if (angDiff(g.aim, g.yaw) > g.arc || angDiff(g.aim, g.yaw) < -g.arc) { g.st = 'scan'; g.t = .4; continue; }
        g.firing = true; g.acc += dt * 20; while (g.acc > 1) { g.acc--; g.rounds++; const e = T === P ? .0045 : .0072, ca = Math.cos(g.pit), ox = g.x + Math.sin(g.aim) * .95, oz = g.z + Math.cos(g.aim) * .95; this.fire(ox, g.y, oz, Math.sin(g.aim) * ca + gauss() * e, dy / L + gauss() * e, Math.cos(g.aim) * ca + gauss() * e, GE, { dmg: T === P ? 34 * G.dif.dmg : 88, tracer: g.rounds % 4 === 0, mg: true, src: 'mg' }); if (g.rounds % 2) FX.muzzle(ox, g.y, oz, Math.sin(g.aim), dy / L, Math.cos(g.aim), true); }
        const d = hyp(g.x - P.x, g.z - P.z); if (d < nd) { nd = d; near = g; }
        if (g.rounds > g.limit) { g.swap = true; g.t = rand(5, 7.5); G.barrel(g); } else if (g.t < 0 || !ok && g.t < .5) { g.st = 'scan'; g.t = rand(.25, 1.1); } }
      if (g.firing || was) SND.mgLoop(g.id, g.firing, g.x, g.y, g.z);
    } this.nearGun = near;
  },
  gunTarget(g) {
    let best = null, bs = -1; g.limit = g.limit || irand(140, 240); const test = (t, w) => { const dx = t.x - g.x, dz = t.z - g.z; if (Math.abs(angDiff(Math.atan2(dx, dz), g.yaw)) > g.arc * .95) return; const s = w * rand(.5, 1.5) / (30 + hyp(dx, dz)); if (s < bs) return; const h = t === P ? P.hgt * .8 : CLIP_H[t.clip] * .8, y = Math.max(t.y, -.9) + h; if (FX.blocked(g.x, g.y, g.z, t.x, y, t.z) || !World.los(g.x, g.y, g.z - .8, t.x, y, t.z)) return; bs = s; best = t; };
    for (let k = 0; k < 11; k++) { const a = this.ag[Math.random() * this.cap | 0]; if (a.on && a.side === US && a.st !== ST.WOUND && a.st !== ST.DEAD && a.st !== ST.BOAT) test(a, (a.sp > 0 ? 2.4 : 1) * (CLIP_H[a.clip] < .7 ? .5 : 1) * (a.z > 135 && a.z < 150 ? .35 : 1)); }
    if (P.alive && !(P.boat && P.boat.ramp < .5) && G.t > G.safeT) { let n = 0; for (const o of this.mgs) if (o !== g && o.tgt === P && o.st === 'burst') n++; if (n < G.dif.maxMg) test(P, 1.1 * G.dif.focus * (P.speed > 3 ? 1.6 : 1) * (P.stance === 2 ? .4 : P.stance ? .7 : 1)); }
    if (best) { g.tgt = best; g.st = 'burst'; g.t = rand(.7, 2.2); g.ax = best.x; g.ay = best.y + .5; g.az = best.z; const e = best === P ? 1.5 : 1; g.ex = rand(-4, 4) * e; g.ez = rand(2, 8) * e; g.limit = irand(140, 240); } else g.tgt = null;
  },

  /* ── 상륙정 ── */
  boat(x, z, land, player) { const b = { on: true, x, z, y: 0, st: 'in', t: 0, ramp: 0, land: land ?? Z.LAND + rand(-4, 6), sp: rand(6, 7), men: 0, player }; for (let r = 0; r < 10; r++) for (const lx of [-.9, 0, .9]) { if (player && r === 6 && lx === 0) continue; const a = this.spawn(US, x, z, ST.BOAT); if (!a) break; a.boat = b; a.lx = lx + rand(-.1, .1); a.lz = 3.7 - r * .8 + rand(-.08, .08); this.clip(a, CLIP.BOAT, rand(3)); b.men++; } this.boats.push(b); return b; },
  updateBoats(dt) {
    const M = this._m || (this._m = new THREE.Matrix4()), Q = this._q || (this._q = new THREE.Quaternion()), E = this._e || (this._e = new THREE.Euler()), V = this._v || (this._v = new THREE.Vector3()), O = V3(1, 1, 1); let n = 0, nn = 0, nf = 0; const t = TIME.value;
    for (const b of this.boats) {
      const w = World.wave(b.x, b.z + 3, t), w2 = World.wave(b.x, b.z - 3, t); b.pitch = damp(b.pitch || 0, (w2 - w) * .16, 4, dt); b.roll = Math.sin(t * .9 + b.x) * .035; b.y = damp(b.y, (w + w2) * .45 + .12, 5, dt);
      if (b.st === 'in') { const d = b.land - b.z; b.z += Math.min(b.sp, .8 + d * .5) * dt; if (d < .5) { b.st = 'ramp'; b.t = 0; if (FX.near(b.x, b.z, 90)) SND.at('ramp', b.x, 1, b.z + 5, 1, 1, 10); if (b.player) G.rampDown(b); } if (chance(dt * 9) && FX.near(b.x, b.z, 120)) for (const s of [-1, 1]) FX.add1(b.x + s * 1.9, .3, b.z + 4.5, s * 2, rand(1.5, 3), 1, .7, .3, .9, .66, .69, .68, .6, 0, { grav: 7 }); }
      else if (b.st === 'ramp') { b.t += dt; b.ramp = Math.min(1, b.t / .75); if (b.t > .8) { b.st = 'unload'; b.t = 0; } }
      else if (b.st === 'unload') { b.t += dt; if (b.t > (b.player ? 22 : 9) && !(P.boat === b)) b.st = 'out'; }
      else if (b.st === 'out') { b.ramp = Math.max(0, b.ramp - dt * .5); b.z -= dt * 4.5; if (b.z < -270) b.on = false; } else if (b.st === 'wreck') { b.y = -.4; b.t -= dt; }
      if (n < 46) { Q.setFromEuler(E.set(b.pitch, 0, b.roll)); M.compose(V.set(b.x, b.y, b.z), Q, O); if (hyp(b.x - P.cam.x, b.z - P.cam.z) < (P.boat ? 24 : 44)) this.hullM.setMatrixAt(nn++, M); else this.hullF.setMatrixAt(nf++, M); V.set(0, -.5, 4.85).applyQuaternion(Q); V.x += b.x; V.y += b.y; V.z += b.z; Q.setFromEuler(E.set(b.pitch + b.ramp * 1.78, 0, b.roll)); this.rampM.setMatrixAt(n, M.compose(V, Q, O)); n++; }
    } this.boats = this.boats.filter(b => b.on); { const c = this.boats.filter(b => b.st !== 'wreck').sort((a, b) => hyp(a.x - P.cam.x, a.z - P.cam.z) - hyp(b.x - P.cam.x, b.z - P.cam.z)); World.uBt.forEach((v, i) => c[i] ? v.set(c[i].x, c[i].z) : v.set(0, 9e3)); } this.hullM.count = nn; this.hullF.count = nf; this.rampM.count = n; for (const q of [this.hullM, this.hullF, this.rampM]) { q.visible = q.count > 0; q.instanceMatrix.needsUpdate = true; }
  },
  sinkBoat(b) { this.explode(b.x, .5, b.z + 1, 5.5, 'shell', 'fire'); for (const a of this.ag) if (a.on && a.boat === b && a.st !== ST.DEAD) { this.kill(a, 0, 1, 'blast'); a.boat = null; a.fly = true; a.vx = rand(-5, 5); a.vy = rand(4, 11); a.vz = rand(-4, 4); } b.st = 'wreck'; b.ramp = .5; FX.emit.push({ x: b.x, y: .6, z: b.z, rate: 9, size: 2.2, c: .035, al: .75, fire: true, life: 80 }); },

  /* ── 전차 ── */
  mkTank() { const o = new THREE.Group(), m = pbr({ key: 't' }), h = new THREE.Mesh(World.tankGeo.hull, m), t = new THREE.Mesh(World.tankGeo.turret, m); h.castShadow = t.castShadow = h.receiveShadow = t.receiveShadow = true; o.add(h, t); o.visible = false; o.rotation.order = 'YXZ'; this.scene.add(o); return { on: false, o, t, m, box: { x: 0, y: 0, z: 0, hx: 1.35, hy: 1.4, hz: 2.8, c: 1, s: 0 } }; },
  landTank(x) { const t = this.tanks.find(t => !t.on); if (!t) return; Object.assign(t, { on: true, x, z: -34, yaw: 0, tur: 0, st: 'go', cd: 5, stop: rand(95, 128), hp: rand(50, 130), cov: null }); t.o.visible = true; },
  updateTanks(dt) {
    for (const t of this.tanks) if (t.on) { if (t.st === 'go') { const v = t.wait > 0 ? 0 : 1.9; t.wait = (t.wait || 0) - dt; t.z += v * dt; t.hp -= dt; if (t.wait < -9) t.wait = 5; if (t.z > t.stop) { t.st = 'fire'; } if (t.hp < 0 && t.z > 20) { t.st = 'dead'; this.explode(t.x, World.h(t.x, t.z) + 1.5, t.z, 4, 'shell', 'fire'); t.m.color.set(0x4a4540); FX.emit.push({ x: t.x, y: World.h(t.x, t.z) + 2, z: t.z, rate: 8, size: 2, c: .03, al: .75, fire: true, life: 200 }); World.addBox(t.x, World.h(t.x, t.z) + 1.3, t.z, 1.35, 1.3, 2.9); World.addCover({ x: t.x, z: t.z - 3.7, cap: 8, n: 0, kind: 'tank' }); }
        if ((t.cd -= dt) < 0) { t.cd = rand(6, 11); const g = pick(this.mgs.filter(g => g.a)); if (g) { t.ta = Math.atan2(g.x - t.x, g.z - t.z); FX.q.push({ t: 1.4, f: () => { if (t.st === 'dead') return; const y = World.h(t.x, t.z) + 2.45, s = Math.sin(t.tur), c = Math.cos(t.tur); FX.muzzle(t.x + s * 3.4, y, t.z + c * 3.4, s, .1, c, true); SND.at('gren', t.x, y, t.z, 1.4, .8, 24); FX.q.push({ t: .3, f: () => this.explode(g.x + rand(-7, 7), World.h(g.x, g.z - 4) + .3, g.z - rand(3, 12), 2.6, 'us') }); } }); } } if (t.ta !== undefined) t.tur += clamp(angDiff(t.ta, t.tur), -dt * .7, dt * .7); }
      else if (t.st === 'fire') { t.st = 'go'; t.z -= 0; t.wait = 1e9; }
      const g = World.h(t.x, t.z), g2 = World.h(t.x, t.z + 2.4), g1 = World.h(t.x, t.z - 2.4); t.o.position.set(t.x, Math.max(g, -1.5) - .05, t.z); t.o.rotation.x = -Math.atan2(g2 - g1, 4.8); t.o.children[1].rotation.y = t.tur; t.box.x = t.x; t.box.z = t.z; t.box.y = Math.max(g, -1.5) + 1.4; }
  },

  /* ── 포탄 ── */
  shell(x, z, pow, delay, src = 'shell') { this.shells.push({ x, z, pow, t: delay, src }); if (FX.near(x, z, 55) && delay > .6) SND.at('incoming', x, 6, z, .7, 1.5 / Math.max(delay, .9), 16); },
  updateShells(dt) { for (let i = 0; i < this.shells.length; i++) { const s = this.shells[i]; if ((s.t -= dt) <= 0) { this.shells.splice(i--, 1); this.explode(s.x, World.h(s.x, s.z) + .2, s.z, s.pow, s.src); } } },
  naval(x, z) { G.log('구축함: 수신 완료. 발사!'); for (const s of World.shipGuns) FX.q.push({ t: rand(.2, 1.4), f: () => { FX.add1(s[0], s[1], s[2], 0, 0, 0, .3, 14, 20, 3, 2, 1, .9, 2, { add: 1 }); SND.play('naval', .5); } }); for (let i = 0; i < 9; i++) this.shell(x + gauss() * 8, z + gauss() * 6, 5, 3.4 + i * .42 + rand(.2), 'naval'); },

  /* 전장의 흐름: 증원, 박격포, 예비대 */
  director(dt) {
    const ph = G.phase; this.spT = (this.spT || 0) - dt; this.geTrench = 0; for (const p of World.posts) if (p.a) this.geTrench++;
    if (ph >= PH.BEACH && ph < PH.END && this.spT < 0) { this.spT = 1.3 * 600 / this.scale; const cap = ph >= PH.COUNTER ? .7 : 1; if (this.live[US] < this.scale * cap - 30 && this.free.length > 60 && this.boats.length < Math.min(42, 14 + this.scale / 45)) { let x = 0, ok = false; for (let k = 0; k < 8 && !ok; k++) { x = chance(.62) ? clamp(P.x + gauss() * 95, -205, 205) : rand(-205, 205); ok = this.boats.every(b => Math.abs(b.x - x) > 8 || b.st === 'out' && b.z < -150); } if (ok) { const b = this.boat(x, -240 - rand(20)); if (chance(.07) && Math.abs(x - P.x) > 14) FX.q.push({ t: rand(14, 26), f: () => { if (b.on && b.st === 'in') this.sinkBoat(b); } }); } } }
    this.moT = (this.moT ?? 2) - dt; if (this.moT < 0 && ph < PH.END) { this.moT = rand(.5, 1.7) * (ph >= PH.BUNKER ? 2.4 : 1); if (ph <= PH.BUNKER) { const a = pick(this.ag); let x = rand(-180, 180), z = rand(-30, 138); if (a.on && a.side === US && a.st < ST.CLIMB && a.st !== ST.BOAT) { x = a.x + gauss() * 9; z = a.z + gauss() * 9; } if (P.boat && P.boat.st !== 'out' && hyp(x - P.x, z - P.z) < 14) { x = P.x + rand(14, 26) * (chance(.5) ? 1 : -1); } const d = hyp(x - P.x, z - P.z); if (d < 6 && P.still < 12) { x += 9 * Math.sign(x - P.x || 1); } this.shell(x, Math.min(z, 141), rand(2.6, 4.3), rand(1.1, 1.9)); } }
    if (P.still > 13 && P.z > 5 && P.z < 136 && ph < PH.BLUFF && !this.regT) { this.regT = 1; G.shout(null, '박격포가 조준을 맞추고 있다! 움직여!'); FX.q.push({ t: 3, f: () => { this.regT = 0; if (P.still > 13) for (let i = 0; i < 3; i++) this.shell(P.x + gauss() * 5, P.z + gauss() * 5, 3.4, 1.2 + i * .5); } }); }
    this.nvT = (this.nvT ?? 12) - dt; if (this.nvT < 0 && ph < PH.BLUFF) { this.nvT = rand(9, 20); const x = rand(-190, 190); for (let i = 0; i < 3; i++) this.shell(x + rand(-10, 10), World.crest(x) - rand(8, 40), 4.5, 1 + i * .5, 'naval0'); }
    this.reT = (this.reT ?? 8) - dt; if (this.reT < 0 && this.reserve > 0 && ph < PH.COUNTER) { this.reT = rand(1.5, 3) * (ph >= PH.BLUFF ? 1.8 : 1); const e = World.posts.filter(p => !p.a && !p.u); if (e.length) { const p = pick(e); let bl = hyp(P.x - p.x, P.z - p.z) < 20; this.each(p.x, p.z, 14, a => { if (a.side === US) bl = true; }); if (!bl) { this.reserve--; const a = this.spawn(GE, p.x + rand(-6, 6), p.z + rand(28, 45), ST.RUNPOST); if (a) { a.post = p; p.a = a; } } } }
    this.tkT = (this.tkT ?? 30) - dt; if (this.tkT < 0 && ph >= PH.BEACH && ph < PH.COUNTER) { this.tkT = rand(28, 45); let x; do x = rand(-110, 130); while (Math.abs(x - P.x) < 9 || GULLY.some(g => Math.abs(g - x) < 5)); this.landTank(x); }
    World.uBlood.value = damp(World.uBlood.value, clamp(this.stats.usDead / 260, 0, 1), .3, dt);
  },
  counterWave(n) { for (let i = 0; i < n; i++) { const c = G.cp, L = rand(-75, 75), a = this.spawn(GE, clamp(c.x + L, -200, 200), rand(322, 350), ST.CHARGE); if (a) { a.lane = L; a.t = 0; } } },

  render(cam) {
    const C = this.crowd, t = TIME.value; C.begin(cam, this.Q.lod); for (const a of this.ag) if (a.on) { if (G.state === 'play' && !P.boat && CLIP_H[a.clip] > 1 && Math.abs(a.x - P.cam.x) < .5 && Math.abs(a.z - P.cam.z) < .5) continue; C.put(a.side, a.x, a.y, a.z, a.yaw, clipFrame(a.clip, a.ct), a.pf, a.bl, a.pitch, a.look, a.tint + Math.floor(a.wet), a.scale, a.st === ST.BOAT ? undefined : a.y); }
    for (const n of G.npc || []) C.put(n.ger ? GE : US, n.x, n.y, n.z, n.yaw, clipFrame(n.clip, t + n.o), 0, 0, 0, n.look, n.tint, 1, n.y);
    for (const c of this.corpses) { let y = c.y, x = c.x; if (c.w) { y = Math.max(World.h(c.x, c.z), World.wave(c.x, c.z, t) - .22); x += Math.sin(t * .5 + c.t * 20) * .25; } C.put(c.ger, x, y, c.z, c.yaw, c.f, 0, 0, c.p, c.l, c.t, c.s); } C.end();
  },
};
