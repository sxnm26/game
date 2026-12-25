'use strict';
/* 병사 모델 + 동작을 텍스처에 구워 GPU에서 수천 명을 한 번에 그린다 */
const BONES = { HIP: 0, CHEST: 1, HEAD: 2, UAL: 3, FAL: 4, UAR: 5, FAR: 6, THL: 7, SHL: 8, THR: 9, SHR: 10, WPN: 11 }, NB = 12, NF = 24;
const CLIP = {}; ['KNEEL', 'RUN', 'CROUCH', 'PRONE', 'CRAWL', 'STAND', 'WADE', 'BOAT', 'DIEF', 'DIEB', 'DIES', 'WOUND', 'COWER', 'THROW', 'GUNNER', 'HEAL', 'CHARGE'].forEach((n, i) => CLIP[n] = i);
const CLIP_N = 17, ONESHOT = new Set([CLIP.DIEF, CLIP.DIEB, CLIP.DIES, CLIP.THROW]);
const CLIP_DUR = [2.4, .62, .72, 2.6, 1.3, 2.4, 1.15, 3, .85, .8, 1, 3.2, 1.1, .9, .3, 1.2, .56];
const CLIP_H = [1.2, 1.7, 1.3, .5, .5, 1.75, 1.7, 1.6, .4, .4, .4, .45, .9, 1.7, 1.55, 1.1, 1.7];   // 피격 높이
const LOOK = { RIFLE: 1, SMG: 2, BAR: 4, MEDIC: 8, HELMET: 16, RADIO: 32, BANGA: 64, PACK: 128, NOWPN: 0 };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function buildFar(ger) { // 100m 밖: 실루엣만 남긴 초경량 모델
  const g = new GB(['bone', 'part']), B = BONES, coat = ger ? 0x545a50 : 0x66624a, pant = ger ? 0x474d47 : 0x5f5640;
  g.cyl(.2, .16, .62, 5, { at: [0, .16, 0], s: [1, 1, .72], c: coat, bone: B.CHEST }); g.box(.29, .36, .15, { at: [0, .24, -.18], c: ger ? 0x3a3a30 : 0x6d684a, bone: B.CHEST, part: 8 });
  g.sph(.13, 5, 3, { at: [0, .15, 0], s: [1, 1.15, 1.1], c: ger ? 0x4a4c42 : 0x5a563c, bone: B.HEAD });
  for (const [b, L, w, c] of [[3, .29, .1, coat], [4, .27, .085, coat], [5, .29, .1, coat], [6, .27, .085, coat], [7, .43, .15, pant], [8, .47, .12, pant], [9, .43, .15, pant], [10, .47, .12, pant]]) g.cyl(w * .6, w * .5, L, 3, { at: [0, -L / 2, 0], c, bone: b });
  g.box(.05, .07, 1.05, { at: [0, 0, .2], c: 0x2e241c, bone: B.WPN }); return g;
}
function buildSoldier(ger, lod) {
  if (lod === 2) return buildFar(ger);
  const g = new GB(['bone', 'part']), B = BONES, hi = lod === 0, s8 = hi ? 9 : 5, s4 = hi ? 6 : 3;
  const coat = ger ? 0x5d6459 : 0x6e6a4e, pant = ger ? 0x4f5650 : 0x665c44, web = ger ? 0x26231f : 0x86805f, skin = 0xb48c70, boot = ger ? 0x1d1a17 : 0x4a3424, metal = 0x2a2a2a, wood = 0x5a3820;
  const lim = (bone, L, r1, r2, c, o = {}) => g.cyl(r1, r2, L, o.seg || (hi ? 8 : 5), { at: [o.x || 0, -L / 2, o.z || 0], s: [1, 1, o.fz || 1], c, bone, part: o.part || 0, vary: .14 });
  /* 몸통 */
  if (hi) {
    g.lathe([[.001, -.12], [.15, -.12], [.168, -.03], [.155, .09], [.001, .1]], 10, { s: [1, 1, .74], c: pant, bone: B.HIP });
    g.lathe([[.001, -.06], [.158, -.05], [.172, .1], [.196, .28], [.17, .41], [.075, .47], [.001, .48]], 11, { s: [1, 1, .68], c: coat, bone: B.CHEST });
    g.cyl(.056, .064, .1, 7, { at: [0, .49, .012], c: skin, bone: B.CHEST });
    g.cyl(.171, .171, .055, 10, { at: [0, .0, 0], s: [1, 1, .77], c: web, bone: B.CHEST });
    for (const x of [-.12, -.045, .045, .12]) g.box(.065, .09, .045, { at: [x, .005, .13 - Math.abs(x) * .3], c: web, bone: B.CHEST });
    for (const x of [-.095, .095]) g.box(.035, .42, .02, { at: [x, .23, .128], rot: [-.06, 0, x * -.6], c: web, bone: B.CHEST });
    if (!ger) g.box(.17, .15, .07, { at: [0, .27, .15], c: 0x7c7657, bone: B.CHEST });         // 방독면 주머니
  } else { g.cyl(.17, .15, .2, 6, { s: [1, 1, .74], at: [0, -.02, 0], c: pant, bone: B.HIP }); g.cyl(.17, .165, .46, 6, { s: [1, 1, .72], at: [0, .2, 0], c: coat, bone: B.CHEST }); }
  g.box(.3, .36, .14, { at: [0, .24, -.18], c: ger ? 0x3a3a30 : 0x777150, bone: B.CHEST, part: 8, vary: .2 });
  if (hi) { g.cyl(.055, .055, .36, 7, { at: [0, .45, -.18], rot: [0, 0, Math.PI / 2], c: ger ? 0x4c4f42 : 0x5c5a3e, bone: B.CHEST, part: 8 }); g.box(.05, .44, .02, { at: [.05, .22, -.27], c: wood, bone: B.CHEST, part: 8 }); }
  g.box(.32, .44, .19, { at: [0, .26, -.21], c: 0x3d4030, bone: B.CHEST, part: 6 }); if (hi) g.beam([.12, .4, -.2], [.16, 1.35, -.24], .008, .008, { c: 0x222, bone: B.CHEST, part: 6 });
  /* 머리 + 철모 */
  g.add(new THREE.SphereGeometry(.098, hi ? 10 : 6, hi ? 8 : 4), { s: [.88, 1.16, 1], at: [0, .1, .012], c: skin, bone: B.HEAD, vary: .06 });
  if (hi) { g.box(.024, .035, .03, { at: [0, .092, .115], c: 0xa87e63, bone: B.HEAD }); for (const x of [-.034, .034]) g.box(.024, .01, .01, { at: [x, .117, .1], c: 0x221a16, bone: B.HEAD }); g.box(.045, .009, .01, { at: [0, .052, .103], c: 0x7a4a40, bone: B.HEAD }); }
  g.add(new THREE.SphereGeometry(.101, hi ? 9 : 5, hi ? 5 : 3, 0, TAU, 0, 1.6), { s: [.92, 1.1, 1.05], at: [0, .104, -.01], rot: [-.75, 0, 0], c: 0x3a2a1c, bone: B.HEAD });
  const hel = ger ? 0x4b5049 : 0x4d5038;
  if (ger) { g.lathe([[.163, .072], [.139, .112], [.134, .165], [.112, .222], [.062, .255], [.001, .264]], hi ? 14 : 7, { s: [.95, 1, 1.1], c: hel, bone: B.HEAD, part: 5 }); }
  else { g.lathe([[.158, .118], [.139, .134], [.137, .18], [.115, .235], [.064, .267], [.001, .276]], hi ? 14 : 7, { s: [.95, 1, 1.1], c: hel, bone: B.HEAD, part: 5 }); }
  g.box(.075, .075, .012, { at: [0, .195, .141], rot: [-.16, 0, 0], c: 0xd8d4c8, bone: B.HEAD, part: 4 }); g.box(.055, .018, .016, { at: [0, .195, .143], rot: [-.16, 0, 0], c: 0xa02018, bone: B.HEAD, part: 4 }); g.box(.018, .055, .016, { at: [0, .195, .143], rot: [-.16, 0, 0], c: 0xa02018, bone: B.HEAD, part: 4 });
  /* 팔다리 (관절 기준, -Y로 뻗음) */
  for (const [u, f] of [[B.UAL, B.FAL], [B.UAR, B.FAR]]) {
    lim(u, .29, .061, .05, coat); if (hi) g.sph(.066, 7, 5, { c: coat, bone: u }); lim(f, .22, .049, .038, coat); if (hi) g.sph(.049, 6, 4, { c: coat, bone: f });
    g.box(.055, .1, .07, { at: [0, -.26, 0], c: skin, bone: f });
  }
  g.cyl(.064, .062, .09, s8, { at: [0, -.14, 0], c: 0xd8d4c8, bone: B.UAL, part: 4 }); g.box(.02, .05, .03, { at: [.055, -.14, 0], c: 0xa02018, bone: B.UAL, part: 4 });
  for (const [t, s] of [[B.THL, B.SHL], [B.THR, B.SHR]]) {
    lim(t, .43, .092, .066, pant); if (hi) g.sph(.069, 7, 5, { c: pant, bone: s });
    lim(s, .28, .066, .052, ger ? boot : pant); g.cyl(.054, .05, .17, hi ? 8 : 5, { at: [0, -.34, 0], c: ger ? boot : 0x9a9270, bone: s });
    g.box(.092, .085, .27, { at: [0, -.445, .05], c: boot, bone: s });
  }
  /* 무기 (총구 +Z, 손잡이 원점) */
  const W = (o) => ({ bone: B.WPN, ...o });
  if (ger) { g.box(.045, .06, .62, W({ at: [0, -.01, .2], c: wood, part: 1 })); g.box(.042, .11, .3, W({ at: [0, -.05, -.22], rot: [-.16, 0, 0], c: wood, part: 1 })); g.cyl(.011, .012, .4, s4, W({ at: [0, .018, .65], rot: [Math.PI / 2, 0, 0], c: metal, part: 1 })); }
  else { g.box(.046, .062, .6, W({ at: [0, -.012, .2], c: wood, part: 1 })); g.box(.042, .115, .3, W({ at: [0, -.055, -.22], rot: [-.18, 0, 0], c: wood, part: 1 })); g.cyl(.011, .012, .34, s4, W({ at: [0, .014, .62], rot: [Math.PI / 2, 0, 0], c: metal, part: 1 })); if (hi) g.box(.038, .03, .17, W({ at: [0, .03, .02], c: metal, part: 1 })); }
  g.box(.045, .07, .3, W({ at: [0, 0, .06], c: metal, part: 2 })); g.box(.035, .22, .05, W({ at: [0, -.13, .12], c: metal, part: 2 })); g.cyl(.013, .013, .28, s4, W({ at: [0, .01, .34], rot: [Math.PI / 2, 0, 0], c: metal, part: 2 })); g.box(.035, .1, .24, W({ at: [0, -.05, -.18], rot: [-.2, 0, 0], c: ger ? metal : wood, part: 2 }));
  g.box(.055, .08, .42, W({ at: [0, 0, .1], c: metal, part: 3 })); g.box(.035, .17, .07, W({ at: [0, -.11, .12], c: metal, part: 3 })); g.box(.045, .11, .32, W({ at: [0, -.05, -.24], rot: [-.14, 0, 0], c: wood, part: 3 })); g.cyl(.014, .014, .52, s4, W({ at: [0, .015, .56], rot: [Math.PI / 2, 0, 0], c: metal, part: 3 })); for (const s of [-1, 1]) g.beam([0, 0, .78], [s * .07, -.16, .9], .012, .012, W({ c: metal, part: 3 }));
  g.cyl(.03, .03, 1.5, hi ? 8 : 5, W({ at: [0, .1, .25], rot: [Math.PI / 2, 0, 0], c: 0x54583a, part: 7 }));
  return g;
}

/* 동작 하나의 한 프레임: 골반/가슴/머리 회전 + 총 위치 + 발 위치 → 역운동학으로 팔다리 */
function poseMatrices(clip, u, out, off) {
  const C = CLIP, s = Math.sin(u * TAU), c = Math.cos(u * TAU), s2 = Math.sin(u * TAU * 2), P = { hip: [0, .93, 0], hr: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], w: [-.12, 1.12, .2], wr: [0, 0, 0], fl: [.1, .09, 0], fr: [-.1, .09, 0], kl: [.1, 0, 1], kr: [-.1, 0, 1], gl: [0, -.03, .3], gr: [0, -.05, -.02], el: [.5, -.8, -.3], er: [-.6, -.7, -.3], fa: [0, 0] };
  const run = (lean, hipY, stride, lift, bob) => {
    P.hip = [0, hipY + bob * Math.abs(s), 0]; P.hr = [lean * .5, s * .12, 0]; P.ch = [lean, -s * .2, 0]; P.hd = [-lean * .75, 0, 0];
    P.fl = [.09, .1 + Math.max(0, c) * lift, s * stride - .05]; P.fr = [-.09, .1 + Math.max(0, -c) * lift, -s * stride - .05]; P.fa = [Math.max(0, -s) * .9 - .1, Math.max(0, s) * .9 - .1];
  };
  switch (clip) {
    case C.STAND: P.hip = [0, .9, 0]; P.hr = [0, -.35, 0]; P.ch = [.12 + s * .01, -.1, 0]; P.hd = [.05, .4, -.12]; P.w = [-.13, 1.39 + s * .004, .2]; P.fl = [.13, .09, .2]; P.fr = [-.14, .09, -.2]; break;
    case C.KNEEL: P.hip = [0, .5, -.05]; P.hr = [0, -.4, 0]; P.ch = [.16 + s * .01, -.05, 0]; P.hd = [.05, .4, -.12]; P.w = [-.13, .97 + s * .004, .17]; P.fl = [.13, .09, .33]; P.fr = [-.13, .12, -.42]; P.kr = [-.2, -1, .6]; P.fa = [0, 1.2]; break;
    case C.RUN: run(.42, .86, .42, .3, .05); P.w = [-.05, 1.08 + s2 * .02, .2]; P.wr = [-.5, 1.05, .2]; break;
    case C.CHARGE: run(.36, .87, .46, .32, .05); P.w = [-.13, 1.12 + s2 * .02, .24]; P.wr = [-.05, .1, 0]; break;
    case C.CROUCH: run(.95, .68, .36, .22, .04); P.hip[2] = -.12; P.w = [-.05, .82 + s2 * .02, .32]; P.wr = [-.3, .95, .2]; break;
    case C.WADE: run(.22, .88, .24, .12, .03); P.w = [-.02 + s * .03, 1.5 + s2 * .02, .2]; P.wr = [0, 1.45, 0]; P.gl = [0, -.03, .34]; P.gr = [0, -.03, -.12]; P.el = [.9, -.4, .2]; P.er = [-.9, -.4, .2]; break;
    case C.BOAT: P.hip = [s * .015, .82, -.03]; P.hr = [.1, 0, s * .03]; P.ch = [.36 + s2 * .015, 0, 0]; P.hd = [.02 + s * .06, s2 * .05, 0]; P.w = [-.1, .98, .26]; P.wr = [-1.25, .2, 0]; P.fl = [.15, .09, .08]; P.fr = [-.15, .09, -.1]; break;
    case C.PRONE: case C.CRAWL: { const k = clip === C.CRAWL ? s : 0; P.hip = [k * .03, .17, -.35]; P.hr = [1.45, 0, k * .12]; P.ch = [1.22, k * .1, 0]; P.hd = [-1.12, 0, 0]; P.w = clip === C.CRAWL ? [-.05, .16, .42 + k * .05] : [-.1, .3 + s * .003, .42]; P.wr = clip === C.CRAWL ? [0, .8, 0] : [0, 0, 0]; P.fl = [.2, .1, -1.12 + k * .2]; P.fr = [-.2, .1, -1.12 - k * .2]; P.kl = [1, .1, 0]; P.kr = [-1, .1, 0]; P.el = [.8, -.6, 0]; P.er = [-.8, -.6, 0]; P.fa = [1.4, 1.4]; break; }
    case C.COWER: P.hip = [0, .2, -.02]; P.hr = [-.2, 0, 0]; P.ch = [.75 + s * .03, .1, 0]; P.hd = [.5, s2 * .08, 0]; P.w = [-.12, .5, .22]; P.wr = [-1.2, .4, 0]; P.fl = [.13, .09, .42]; P.fr = [-.14, .09, .36]; P.kl = [.2, 1, .4]; P.kr = [-.2, 1, .4]; break;
    case C.WOUND: { const k = s * .5 + .5; P.hip = [s * .02, .14, 0]; P.hr = [-1.5, 0, s * .12]; P.ch = [-1.4 + k * .16, 0, s * .1]; P.hd = [.3 + s2 * .15, s * .5, 0]; P.w = [-.55, .05, -.2]; P.wr = [0, .5, 1.5]; P.fl = [.15, .08, .55 + k * .28]; P.fr = [-.2, .08, .78]; P.kl = [.2, 1, 0]; P.kr = [-.3, 1, 0]; P.hands = [[.05, .3, -.12 + s * .04], [-.08, .3, -.1]]; P.el = [.9, .2, 0]; P.er = [-.9, .2, 0]; break; }
    case C.DIEF: { const t = sstep(0, .75, u), k = Math.sin(t * Math.PI); P.hip = [0, lerp(.88, .13, t * t), lerp(0, .25, t)]; P.hr = [lerp(.3, 1.52, t), 0, t * .2]; P.ch = [lerp(.5, 1.55, t), t * .25, 0]; P.hd = [lerp(-.2, .1, t), t * .8, 0]; P.w = [lerp(-.1, -.35, t), lerp(1.05, .06, t * t), lerp(.3, .95, t)]; P.wr = [0, t * 1.1, t * 1.3]; P.fl = [.12, .09, lerp(.2, -.62, t)]; P.fr = [-.2, .09, lerp(-.3, -.5, t)]; P.kl = [.4, -.5, .6]; P.kr = [-.8, -.3, .4]; P.hands = t > .35 ? [[lerp(.2, .42, t), lerp(.9, .06, t), lerp(.4, .95, t)], [-.3, lerp(.9, .06, t), lerp(.3, .55, t)]] : null; P.fa = [t * 1.3, t]; break; }
    case C.DIEB: { const t = sstep(0, .8, u); P.hip = [0, lerp(.88, .13, t * t), lerp(0, -.35, t)]; P.hr = [lerp(0, -1.52, t), 0, -t * .15]; P.ch = [lerp(-.1, -1.52, t), t * .2, 0]; P.hd = [lerp(.3, -.05, t), t * -.7, 0]; P.w = [lerp(-.12, -.7, t), lerp(1.15, .05, t * t), lerp(.25, -.3, t)]; P.wr = [lerp(0, .1, t), t * 1.5, t * 1.4]; P.fl = [.14, .08, lerp(.2, .42, t)]; P.fr = [-.22, .08, lerp(0, .3, t)]; P.kl = [.3, 1, .3]; P.kr = [-.9, .6, .2]; P.hands = [[lerp(.35, .62, t), lerp(1.3, .06, t), lerp(.2, -.8, t)], [lerp(-.35, -.58, t), lerp(1.2, .06, t), lerp(.1, -.55, t)]]; break; }
    case C.DIES: { const t = sstep(0, .85, u); P.hip = [lerp(0, -.2, t), lerp(.88, .15, t * t), 0]; P.hr = [t * .3, t * .9, -t * 1.4]; P.ch = [t * .5, t * .9, -t * 1.45]; P.hd = [t * .4, 0, 0]; P.w = [lerp(-.12, .3, t), lerp(1.1, .05, t * t), lerp(.25, .5, t)]; P.wr = [0, t * -.7, t * 1.5]; P.fl = [lerp(.1, .25, t), lerp(.09, .12, t), lerp(.1, .5, t)]; P.fr = [lerp(-.1, .3, t), .08, lerp(-.1, -.35, t)]; P.kl = [0, .3, 1]; P.kr = [.2, .2, 1]; P.hands = t > .3 ? [[lerp(.1, -.5, t), lerp(.9, .1, t), .4], [-.6, lerp(.9, .06, t), .3]] : null; break; }
    case C.THROW: { const t = u, w = t < .5 ? sstep(0, .5, t) : 1 - sstep(.5, .72, t); P.hip = [0, .88, 0]; P.hr = [0, -w * .7, 0]; P.ch = [.1 - w * .35 + (t > .5 ? .35 * sstep(.5, .7, t) : 0), -w * .4, 0]; P.hd = [0, w * .9, 0]; P.w = [.16, 1.0, .22]; P.wr = [-.9, .3, 0]; P.fl = [.12, .09, .25]; P.fr = [-.14, .09, -.25]; P.hands = [null, [-.36 - w * .08, 1.35 + w * .35, .3 - w * .75]]; break; }
    case C.GUNNER: P.hip = [0, .84, -.12]; P.ch = [.42 + s * .02, 0, 0]; P.hd = [-.3, 0, 0]; P.w = [0, 1.28 + s * .008, .3]; P.fl = [.17, .09, .1]; P.fr = [-.17, .09, -.3]; P.gl = [.05, .02, .04]; break;
    case C.HEAL: P.hip = [0, .42, -.1]; P.ch = [.75, s * .08, 0]; P.hd = [.2, 0, 0]; P.w = [-.4, .1, -.3]; P.fl = [.15, .09, .3]; P.fr = [-.15, .12, -.4]; P.kr = [-.2, -1, .6]; P.hands = [[.1 + s * .06, .32, .5], [-.1, .3 + s * .06, .46 + c * .04]]; break;
  }
  const E = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), one = V3(1, 1, 1), M = [];
  const hip = V3(...P.hip), hq = E(P.hr); M[0] = new THREE.Matrix4().compose(hip, hq, one);
  const cq = E(P.ch), chO = hip.clone().add(V3(0, .08, 0).applyQuaternion(hq)); M[1] = new THREE.Matrix4().compose(chO, cq, one);
  const hO = V3(0, .52, .01).applyMatrix4(M[1]); M[2] = new THREE.Matrix4().compose(hO, cq.clone().multiply(E(P.hd)), one);
  const wq = E(P.wr); M[11] = new THREE.Matrix4().compose(V3(...P.w), wq, one);
  const limb = (S, T, L1, L2, pole, a, b, foot) => {
    let d = T.clone().sub(S), L = d.length(); const mx = (L1 + L2) * .999; if (L > mx) { d.multiplyScalar(mx / L); L = mx; T = S.clone().add(d); } if (L < .08) { d.set(0, -.08, .01); L = d.length(); }
    d.divideScalar(L); const ca = clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), pl = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))); if (pl.lengthSq() < 1e-5) pl.set(1, 0, 0); pl.normalize();
    const K = S.clone().add(d.clone().multiplyScalar(ca * L1)).add(pl.clone().multiplyScalar(Math.sqrt(1 - ca * ca) * L1));
    const mk = (A, B2, fwd) => { const y = A.clone().sub(B2).normalize(); let x = new THREE.Vector3().crossVectors(y, fwd); if (x.lengthSq() < 1e-5) x.set(1, 0, 0); x.normalize(); const z = new THREE.Vector3().crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(A); };
    M[a] = mk(S, K, pl); M[b] = mk(K, T, foot === undefined ? pl : V3(0, -Math.sin(foot) * .5, Math.cos(foot)).applyQuaternion(E([0, P.hr[1], 0])));
  };
  const g1 = P.hands && P.hands[0] ? V3(...P.hands[0]) : V3(...P.gl).applyMatrix4(M[11]), g2 = P.hands && P.hands[1] ? V3(...P.hands[1]) : V3(...P.gr).applyMatrix4(M[11]);
  limb(V3(.185, .4, 0).applyMatrix4(M[1]), g1, .29, .27, V3(...P.el), 3, 4); limb(V3(-.185, .4, 0).applyMatrix4(M[1]), g2, .29, .27, V3(...P.er), 5, 6);
  limb(V3(.095, -.04, 0).applyMatrix4(M[0]), V3(...P.fl), .43, .42, V3(...P.kl), 7, 8, P.fa[0]); limb(V3(-.095, -.04, 0).applyMatrix4(M[0]), V3(...P.fr), .43, .42, V3(...P.kr), 9, 10, P.fa[1]);
  for (let b = 0; b < NB; b++) { const e = M[b].elements; for (let r = 0; r < 3; r++) { const k = off + (b * 3 + r) * 4; out[k] = e[r]; out[k + 1] = e[r + 4]; out[k + 2] = e[r + 8]; out[k + 3] = e[r + 12]; } }
}
function bakeClips() {
  const w = NB * 3, h = CLIP_N * NF, a = new Float32Array(w * h * 4);
  for (let c = 0; c < CLIP_N; c++) for (let f = 0; f < NF; f++) poseMatrices(c, ONESHOT.has(c) ? f / (NF - 1) : f / NF, a, (c * NF + f) * w * 4);
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
/* 클립 + 시간 → 프레임 번호(실수). 루프 클립은 셰이더에서 끝→처음 보간 */
const clipFrame = (c, t) => c * NF + (ONESHOT.has(c) ? Math.min(t / CLIP_DUR[c], 1) * (NF - 1.01) : (t / CLIP_DUR[c] % 1) * NF);

const SKIN_GLSL = `
attribute float bone,part; attribute vec4 iPos,iAnim,iMisc; uniform highp sampler2D uPose; varying vec3 vLoc; varying vec4 vInst;
mat4 boneAt(float f){ int r=int(f),b=int(bone+.5)*3; return transpose(mat4(texelFetch(uPose,ivec2(b,r),0),texelFetch(uPose,ivec2(b+1,r),0),texelFetch(uPose,ivec2(b+2,r),0),vec4(0.,0.,0.,1.))); }
mat4 skinM(){ float fr=fract(iAnim.x); mat4 m=boneAt(iAnim.x)*(1.-fr)+boneAt(iAnim.y)*fr; if(iAnim.w>.01) m=m*(1.-iAnim.w)+boneAt(iAnim.z)*iAnim.w; return m; }
mat3 rootM(){ float c=cos(iPos.w),s=sin(iPos.w),cp=cos(iMisc.x),sp=sin(iMisc.x); return mat3(c,0.,-s, 0.,1.,0., s,0.,c)*mat3(1.,0.,0., 0.,cp,sp, 0.,-sp,cp); }
float shown(){ if(part<.5) return 1.; int k=int(part+.5)-1; return ((int(iMisc.y+.5)>>k)&1)==1?1.:0.; }`;

class Crowd {
  constructor(scene, cap, shadow) {
    this.pose = bakeClips(); this.sets = [];
    for (const ger of [0, 1]) for (const lod of [0, 1, 2]) {
      const geo = buildSoldier(!!ger, lod).build(true), n = lod === 0 ? 220 : lod === 1 ? Math.min(900, cap) : cap, mk = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; };
      const S = { pos: mk('iPos'), anim: mk('iAnim'), misc: mk('iMisc'), n: 0, max: n, geo };
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), U = s => { s.uniforms.uPose = { value: this.pose }; s.uniforms.uNoise = { value: NOISE }; };
      const inj = '#include <begin_vertex>\nmat4 SM=skinM(); mat3 RM=rootM(); transformed=RM*((SM*vec4(position,1.)).xyz*iMisc.w)*shown()+iPos.xyz; vLoc=position+bone*.7; vInst=vec4(bone,iMisc.yzw);';
      mat.onBeforeCompile = s => {
        U(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_GLSL).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=rootM()*(mat3(skinM())*normal);').replace('#include <begin_vertex>', inj);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec4 vInst; uniform sampler2D uNoise;').replace('#include <color_fragment>', `#include <color_fragment>
         { float tn=fract(vInst.z), wet=floor(vInst.z)/8.; vec4 a=texture2D(uNoise,vLoc.xy*1.6+vLoc.z+tn), b=texture2D(uNoise,vLoc.xy*.45+tn*3.);
           diffuseColor.rgb*=(.72+tn*.38)*(.72+.56*a.g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.115)*(.7+.6*a.r),smoothstep(.45,.75,b.r)*.5); diffuseColor.rgb*=1.-min(wet,.5); if(wet>.8&&vInst.x<10.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.007,.006),smoothstep(.52,.68,b.g)*.85); }`);
      };
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); S.mesh = m;
      if (shadow && lod === 0) { m.castShadow = true; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = s => { U(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_GLSL).replace('#include <begin_vertex>', inj); }; m.customDepthMaterial = d; }
      this.sets.push(S);
    }
    /* 발밑 그림자 */
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.sh = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.sh.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', this.sh);
    this.shM = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 iS; varying vec2 q; varying float d; void main(){ q=position.xz; vec3 w=iS.xyz+position*iS.w; vec4 v=viewMatrix*vec4(w,1.); d=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 q; varying float d; void main(){ float r=dot(q,q); gl_FragColor=vec4(.03,.03,.025,.5*(1.-smoothstep(.1,1.,r))*exp(-d*.012)); }' }));
    this.shM.frustumCulled = false; this.shM.renderOrder = 2; scene.add(this.shM); this.cap = cap; this.shGeo = g;
  }
  begin(cam, lodDist) { for (const s of this.sets) s.n = 0; this.ns = 0; this.cx = cam.position.x; this.cy = cam.position.y; this.cz = cam.position.z; const e = cam.matrixWorld.elements; this.fx = -e[8]; this.fy = -e[9]; this.fz = -e[10]; this.ld = lodDist * lodDist; this.cosLim = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .12)); }
  put(ger, x, y, z, yaw, f, pf, bl, pitch, look, tint, scale, ground) {
    const dx = x - this.cx, dy = y + .8 - this.cy, dz = z - this.cz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 36) { const c = (dx * this.fx + dy * this.fy + dz * this.fz) / Math.sqrt(d2); if (c < this.cosLim) return; }
    let l = d2 < this.ld ? 0 : d2 < this.ld * 11 ? 1 : 2, S = this.sets[ger * 3 + l]; while (S.n >= S.max) { if (++l > 2) return; S = this.sets[ger * 3 + l]; }
    const k = S.n++ * 4, P = S.pos.array, A = S.anim.array, M = S.misc.array, cl = Math.floor(f / NF), nf = Math.floor(f) + 1;
    P[k] = x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = yaw; A[k] = f; A[k + 1] = nf >= (cl + 1) * NF ? (ONESHOT.has(cl) ? nf - 1 : cl * NF) : nf; A[k + 2] = pf; A[k + 3] = bl; M[k] = pitch; M[k + 1] = look; M[k + 2] = tint; M[k + 3] = scale;
    if (ground !== undefined && d2 < 14400 && this.ns < this.cap) { const q = this.ns++ * 4, a = this.sh.array; a[q] = x; a[q + 1] = ground + .05; a[q + 2] = z; a[q + 3] = .62; }
  }
  end() { for (const s of this.sets) { s.geo.instanceCount = s.n; s.mesh.visible = s.n > 0; for (const a of [s.pos, s.anim, s.misc]) { a.clearUpdateRanges(); a.addUpdateRange(0, s.n * 4); a.needsUpdate = true; } } this.shGeo.instanceCount = this.ns; this.sh.clearUpdateRanges(); this.sh.addUpdateRange(0, this.ns * 4); this.sh.needsUpdate = true; }
}
