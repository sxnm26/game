'use strict';
/* 병사 모델 + 동작. 옷·얼굴·손은 거리 함수로 빚은 곡면이고, 동작은 텍스처에 구워 GPU에서 수천 명을 한 번에 그린다 */
const BONES = { HIP: 0, CHEST: 1, HEAD: 2, UAL: 3, FAL: 4, UAR: 5, FAR: 6, THL: 7, SHL: 8, THR: 9, SHR: 10, WPN: 11 }, NB = 12, NF = 24;
const CLIP = {}; ['KNEEL', 'RUN', 'CROUCH', 'PRONE', 'CRAWL', 'STAND', 'WADE', 'BOAT', 'DIEF', 'DIEB', 'DIES', 'WOUND', 'COWER', 'THROW', 'GUNNER', 'HEAL', 'CHARGE'].forEach((n, i) => CLIP[n] = i);
const CLIP_N = 17, ONESHOT = new Set([CLIP.DIEF, CLIP.DIEB, CLIP.DIES, CLIP.THROW]);
const CLIP_DUR = [2.4, .62, .72, 2.6, 1.3, 2.4, 1.15, 3, .85, .8, 1, 3.2, 1.1, .9, .3, 1.2, .56];
const CLIP_H = [1.2, 1.7, 1.3, .5, .5, 1.75, 1.7, 1.6, .4, .4, .4, .45, .9, 1.7, 1.55, 1.1, 1.7];   // 피격 높이
const LOOK = { RIFLE: 1, SMG: 2, BAR: 4, MEDIC: 8, HELMET: 16, RADIO: 32, BANGA: 64, PACK: 128, NOWPN: 0 };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/* 기준 자세(팔을 조금 벌리고 선 자세): 모형은 전부 이 공간에서 만들고, 관절 두 개까지 섞어 구부린다 */
const ARM = [Math.sin(.5), -Math.cos(.5), 0], LEG = (() => { const l = Math.hypot(.03, 1); return [.03 / l, -1 / l, 0]; })();
const J = { sh: [.185, 1.41, 0], hip: [.095, .89, 0] }; J.el = J.sh.map((v, k) => v + ARM[k] * .29); J.wr = J.el.map((v, k) => v + ARM[k] * .27); J.kn = J.hip.map((v, k) => v + LEG[k] * .43); J.an = J.kn.map((v, k) => v + LEG[k] * .42);
const BIND = (() => {
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), B = [T(0, .93, 0), T(0, 1.01, 0), T(0, 1.53, .01)], fr = (o, d, sx, f) => { const y = V3(-d[0] * sx, -d[1], 0), x = new THREE.Vector3().crossVectors(y, f).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(o[0] * sx, o[1], o[2]); };
  for (const s of [1, -1]) B.push(fr(J.sh, ARM, s, V3(0, 0, -1)), fr(J.el, ARM, s, V3(0, 0, -1))); for (const s of [1, -1]) B.push(fr(J.hip, LEG, s, V3(0, 0, 1)), fr(J.kn, LEG, s, V3(0, 0, 1))); B.push(new THREE.Matrix4()); return B;
})(), BINV = BIND.map(m => m.clone().invert());
/* 관절 가중치 */
const WT = {
  arm(x, i, p) { const X = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], s = X > 0 ? 0 : 2, ax = Math.abs(X), t = (ax - J.sh[0]) * ARM[0] + (y - J.sh[1]) * ARM[1], q = Math.hypot(ax - J.sh[0] - ARM[0] * t, y - J.sh[1] - ARM[1] * t, z), on = sstep(-.075, .085, t) * sstep(.125, .07, q) * (ax > .1 ? 1 : 0); if (on > .001) { const e = sstep(.29 - .055, .29 + .055, t); if (e > 0) { x.b1.push(3 + s); x.b2.push(4 + s); x.bw.push(e); } else { x.b1.push(1); x.b2.push(3 + s); x.bw.push(on); } } else { x.b1.push(0); x.b2.push(1); x.bw.push(sstep(.93, 1.09, y)); } },
  leg(x, i, p) { const X = p[i * 3], y = p[i * 3 + 1], s = X > 0 ? 0 : 2, ax = Math.abs(X), t = (ax - J.hip[0]) * LEG[0] + (y - J.hip[1]) * LEG[1], h = sstep(-.075, .1, t) * (t < .17 ? sstep(0, .045, ax) : 1), k = sstep(.43 - .065, .43 + .065, t); if (k > 0) { x.b1.push(7 + s); x.b2.push(8 + s); x.bw.push(k); } else { x.b1.push(0); x.b2.push(7 + s); x.bw.push(h); } },
  shin(x, i, p) { x.b1.push(p[i * 3] > 0 ? 8 : 10); x.b2.push(0); x.bw.push(0); }, hand(x, i, p) { x.b1.push(p[i * 3] > 0 ? 4 : 6); x.b2.push(0); x.bw.push(0); },
  head(x, i, p) { x.b1.push(1); x.b2.push(2); x.bw.push(sstep(1.49, 1.555, p[i * 3 + 1])); },
};
class SGB extends GB {
  constructor() { super(['b1', 'b2', 'bw', 'part']); }
  add(geo, o = {}) { o = { ...this.d, ...o }; if (o.bone !== undefined) o = { ...o, pm: o.lm ? BIND[o.bone].clone().multiply(o.lm) : BIND[o.bone], b1: o.bone }; return super.add(geo, o); }
}
function cloth(ger, st) { // 옷과 살의 거리 함수를 곡면으로
  const C = SD.cap, E = SD.ell, mn = SD.smin, mx = SD.smax, wr2 = J.wr.map((v, k) => v - ARM[k] * .055), kn = J.kn, an = J.an, G = {};
  const jac = (x, y, z) => {
    const ax = Math.abs(x); let t = E(x, y, z, [0, 1.29, -.004], [.176, .2, .118]); t = mn(t, E(x, y, z, [0, 1.11, .002], [.16, .17, .118]), .08); t = mn(t, C(ax, y, z, [0, 1.435, -.014], [.165, 1.405, -.004], .066, .064), .07);
    const u = clamp((1.08 - y) / .22, 0, 1), rx = .158 + (ger ? .045 : .032) * u, rz = .116 + .03 * u + Math.sin(Math.atan2(x, z) * 7) * .006 * u; let s = (Math.hypot(x / rx, z / rz) - 1) * rz; s = mx(s, y - 1.12, .03); s = mx(s, (ger ? .775 : .845) - y, .012); t = mn(t, s, .05); t += Math.sin(y * 62 + Math.sin(x * 21) * 1.6) * .0035 * sstep(.13, .03, Math.abs(y - 1.1));
    if (ax > .1) { const k = (ax - J.sh[0]) * ARM[0] + (y - J.sh[1]) * ARM[1], an = Math.atan2(z, (ax - J.sh[0]) * -ARM[1] + (y - J.sh[1]) * ARM[0]); let a = mn(C(ax, y, z, J.sh, J.el, .070, .058), C(ax, y, z, J.el, wr2, .058, .047), .015); a += Math.sin(k * 95 + an * 1.7) * .0042 * sstep(.13, .02, Math.abs(k - .29)) + Math.sin(k * 60 + an * 2.6) * .0028; t = mn(t, a, .05); }
    const c = Math.hypot(Math.hypot(x * .95, z + .012) - .066, y - 1.478 - z * .1) - .0175; return Math.min(t, c); };
  G.jacket = SD.mesh(jac, [-.55, .74, -.2], [.55, 1.55, .2], st);
  const tr = (x, y, z) => { const ax = Math.abs(x); let t = E(x, y, z, [0, .905, -.012], [.156, .125, .122]), l = C(ax, y, z, [.092, .87, -.004], [kn[0], kn[1], .008], .1, .073); l = mn(l, C(ax, y, z, [kn[0], kn[1], .008], [an[0] - .004, ger ? .33 : .225, -.012], .074, ger ? .062 : .066), .02); const a = Math.atan2(ax - .1, z); l += Math.sin(y * 74 + a * 1.4) * .0048 * sstep(.13, .02, Math.abs(y - .47)) + Math.sin(y * 45 + a * 2.2) * .0032 + (ger ? 0 : Math.sin(a * 6) * .004 * sstep(.33, .24, y)); return mn(t, l, .045); };
  G.pants = SD.mesh(tr, [-.23, .13, -.17], [.23, 1.06, .17], st);
  const shin = (x, y, z) => { const ax = Math.abs(x); let l = C(ax, y, z, [an[0] - .006, ger ? .37 : .29, -.006], [an[0], .06, -.014], ger ? .070 : .0665, .05); l += ger ? Math.sin(y * 90 + ax * 30) * .003 * sstep(.22, .1, y) : Math.sin(y * 60) * .001; return mx(l, y - (ger ? .4 : .275), .008); }, foot = (x, y, z) => { const ax = Math.abs(x); let f = C(ax, y, z, [an[0], .022, -.045], [an[0] + .012, .008, .118], .045, .042); f = mn(f, C(ax, y, z, [an[0], .11, -.014], [an[0], .03, -.01], .049, .05), .03); return mx(f, -.028 - y, .01); };
  if (ger) G.boots = SD.mesh((x, y, z) => mn(shin(x, y, z), foot(x, y, z), .03), [-.2, -.06, -.12], [.2, .45, .19], st * .92); else { G.legs = SD.mesh(shin, [-.2, .02, -.1], [.2, .32, .1], st); G.boots = SD.mesh(foot, [-.2, -.06, -.12], [.2, .19, .19], st * .9); }
  const hy = 1.53, hz = .01, hd = (x, y, z) => { y -= hy; z -= hz; const ax = Math.abs(x); let d = E(x, y, z, [0, .137, -.01], [.076, .105, .096]); d = mn(d, E(x, y, z, [0, .066, .026], [.054, .056, .062]), .035); d = mn(d, E(x, y, z, [0, .032, .066], [.024, .019, .022]), .02); d = mn(d, C(ax, y, z, [.0, .127, .087], [.042, .129, .07], .0115, .010), .012); d = mn(d, C(ax, y, z, [.044, .092, .062], [.03, .088, .078], .012, .010), .014); d = mx(d, -(Math.hypot(ax - .031, (y - .112) * 1.25, z - .100) - .0165), .012); d = mn(d, C(ax, y, z, [.0, .12, .089], [0, .083, .106], .0078, .0118), .009); d = mn(d, C(ax, y, z, [.0, .082, .1], [.011, .080, .092], .008, .0068), .006); d = mn(d, C(ax, y, z, [0, .052, .0835], [.016, .053, .077], .0062, .004), .006); d = mn(d, E(ax, y, z, [.078, .1, -.008], [.011, .031, .019]), .006); return mn(d, C(x, y, z, [0, -.075, -.03], [0, .035, -.012], .062, .054), .025); };
  G.head = SD.mesh(hd, [-.11, 1.43, -.13], [.11, 1.79, .15], Math.max(.0115, st * .52));
  const w = J.wr, H = (x, y, z) => { const ax = Math.abs(x), t = (ax - w[0]) * ARM[0] + (y - w[1]) * ARM[1], u = (ax - w[0]) * -ARM[1] + (y - w[1]) * ARM[0]; let d = C(u, t, z, [0, -.09, 0], [0, -.03, 0], .031, .03); d = mn(d, SD.box(u, t, z, [0, .012, 0], [.021, .042, .037], .015), .025); for (let i = 0; i < 4; i++) { const q = -.028 + i * .0185; d = mn(d, C(u, t, z, [.004, .045, q], [-.012, .068, q], .0105, .0095), .006); d = mn(d, C(u, t, z, [-.012, .068, q], [-.034, .048, q], .0095, .0085), .006); } return mn(d, C(u, t, z, [-.006, -.004, -.036], [-.03, .03, -.04], .013, .0095), .012); };
  G.hands = SD.mesh(H, [w[0] - .16, w[1] - .12, -.075], [w[0] + .12, w[1] + .13, .075], Math.max(.011, st * .5)); return G;
}
const mirror = g => { const m = g.clone(), P = m.attributes.position, N = m.attributes.normal, I = m.index; for (let k = 0; k < P.count; k++) { P.setX(k, -P.getX(k)); N.setX(k, -N.getX(k)); } for (let k = 0; k < I.count; k += 3) { const t = I.getX(k); I.setX(k, I.getX(k + 1)); I.setX(k + 1, t); } return m; };
function helmetG(ger, nu, nv) { // u: 둘레(0 = 뒤), v: 테두리 → 꼭대기
  return surfG((u, v) => { const a = u * TAU, sx = -Math.sin(a), cz = -Math.cos(a), f = Math.max(0, cz), side = 1 - sstep(.25, .72, cz), t = Math.max(0, (v - .12) / .88) * Math.PI / 2, c = Math.pow(Math.cos(t), .82), lip = v < .12 ? 1 - v / .12 : 0;
    if (ger) { const sk = sstep(.45, .0, v) * side, R = .1335 * c + sk * .017 + lip * (.004 + f * f * .024), y = lerp(.122 - side * .058, .272, Math.pow(Math.sin(t), .92)) - lip * (.012 + f * .004); return [sx * R * .96, y, cz * R * 1.12 - .006]; }
    const R = .1375 * c + lip * (.005 + f * f * f * .020), y = lerp(.126 - side * .016, .279, Math.pow(Math.sin(t), .9)) - lip * (.009 + f * f * .005); return [sx * R * .965, y, cz * R * 1.11 - .006]; }, nu, nv).scale(.945, .945, .965).translate(0, .027, 0);
}
const SOLG = {}; // 진영·정밀도별로 한 번만 만든다
function buildFar(ger) { // 먼 거리: 실루엣만 남긴 초경량 모델
  const g = new SGB(), B = BONES, coat = ger ? 0x6a7264 : 0x8a8260, pant = ger ? 0x5a605a : 0x74684a; g.set({ mt: MT.PLAIN });
  g.cyl(.2, .165, .62, 6, { at: [0, .16, 0], s: [1, 1, .7], c: coat, bone: B.CHEST }); g.box(.29, .38, .16, { at: [0, .25, -.19], c: ger ? 0x4c4a3a : 0x8a8258, bone: B.CHEST, part: 8 });
  g.sph(.13, 6, 4, { at: [0, .16, 0], s: [1, 1.1, 1.12], c: ger ? 0x4c534a : 0x545a3b, bone: B.HEAD }); g.sph(.075, 5, 3, { at: [0, .07, .03], c: 0xb98a6c, bone: B.HEAD });
  for (const [b, L, w, c] of [[3, .3, .12, coat], [4, .29, .1, coat], [5, .3, .12, coat], [6, .29, .1, coat], [7, .45, .17, pant], [8, .49, .13, pant], [9, .45, .17, pant], [10, .49, .13, pant]]) g.cyl(w * .55, w * .46, L, 4, { at: [0, -L / 2, 0], c, bone: b });
  g.box(.05, .07, 1.08, { at: [0, 0, .2], c: 0x3a2c20, bone: B.WPN }); return g;
}
function buildSoldier(ger, lod) {
  if (lod === 3) return buildFar(ger); const hi = lod === 0, md = lod < 2, st = [.025, .05, .078][lod], K = cloth(ger, st), g = new SGB(), B = BONES, CH = B.CHEST;
  const coat = ger ? 0x66705f : 0x8d8562, pant = ger ? 0x5b625b : 0x75664a, web = ger ? 0x1f1b18 : 0xa0986c, skin = 0xc49072, rb = (w, h, d, r, o) => md ? g.rbox(w, h, d, r, o) : g.box(w, h, d, o);
  g.set({ mt: MT.CLOTH }); g.add(K.jacket, { c: coat, wf: WT.arm }); g.add(K.pants, { c: pant, wf: WT.leg }); if (K.legs) g.add(K.legs, { c: 0xa49c74, wf: WT.shin }); g.add(K.boots, { c: ger ? 0x231d19 : 0x5b3b24, mt: MT.LEATHER, wf: WT.shin }); g.add(K.head, { c: skin, mt: MT.SKIN, wf: WT.head }); g.add(K.hands, { c: skin, mt: MT.SKIN, wf: WT.hand }); g.add(mirror(K.hands), { c: skin, mt: MT.SKIN, wf: WT.hand });
  if (hi) g.add(SD.mesh((x, y, z) => { y -= 1.53; z -= .01; return SD.smax(SD.ell(x, y, z, [0, .137, -.012], [.0795, .109, .0995]), z - .045 - (y - .14) * .6, .01); }, [-.1, 1.56, -.13], [.1, 1.8, .11], .016), { c: 0x3b2a1b, mt: MT.CLOTH, wf: WT.head });
  /* 철모 */
  const hc = ger ? 0x4c544a : 0x565c3b, H = { bone: B.HEAD, part: 5, c: hc, mt: MT.LEATHER }; g.add(helmetG(ger, hi ? 28 : md ? 14 : 9, hi ? 11 : md ? 5 : 4), H); if (md) g.add(new THREE.CircleGeometry(.12, 14), { ...H, at: [0, .15, -.004], rot: [Math.PI / 2, 0, 0], c: 0x14120e, mt: MT.PLAIN }); if (hi) { g.add(new THREE.TorusGeometry(.1285, .003, 5, 30), { ...H, at: [0, ger ? .172 : .168, -.006], rot: [Math.PI / 2, 0, 0], s: [.98, 1.13, 1], c: ger ? 0x3d443c : 0x6b6a48 }); }
  if (hi) for (const s of [-1, 1]) { g.beam([s * .084, .13, .012], [s * .05, .028, .062], .013, .0035, { ...H, mt: MT.LEATHER, c: ger ? 0x2b1d14 : 0x9b9067 }); g.beam([s * .05, .028, .062], [0, .013, .085], .013, .0035, { ...H, mt: MT.LEATHER, c: ger ? 0x2b1d14 : 0x9b9067 }); }
  rb(.074, .074, .012, .003, { at: [0, .222, .135], rot: [-.22, 0, 0], c: 0xe2ddd0, bone: B.HEAD, part: 4 }); for (const q of [[.055, .018], [.018, .055]]) g.box(q[0], q[1], .016, { at: [0, .222, .136], rot: [-.22, 0, 0], c: 0xb02018, bone: B.HEAD, part: 4 }); g.cyl(.075, .073, .09, hi ? 14 : 7, { at: [0, -.14, 0], c: 0xe2ddd0, bone: B.UAL, part: 4 });
  /* 군장 */
  const bk = { bone: CH, part: 8 }; if (ger) { rb(.24, .2, .07, .02, { ...bk, at: [0, .3, -.155], c: 0x5b6052 }); g.cyl(.06, .06, .25, hi ? 14 : 7, { ...bk, at: [-.05, .08, -.165], rot: [0, 0, 1.2], c: 0x49513f, mt: MT.PAINT }); rb(.15, .17, .07, .025, { ...bk, at: [.12, .0, -.12], c: 0x6f7058 }); }
  else { rb(.27, .33, .125, .035, { ...bk, at: [0, .245, -.18], c: 0x8f8759 }); if (md) { g.add(SD.mesh((x, y, z) => { const a = Math.abs(x), r = Math.min(C2(x, y, z), 9); return r; function C2() { const k = x < -.2 ? 1 : 0; return SD.smin(SD.cap(a, y, z, [0, .44, -.185], [.165, .33, -.18], .055, .05), SD.cap(a, y, z, [.165, .33, -.18], [.17, .12, -.17], .05, .048), .03); } }, [-.25, .04, -.26], [.25, .52, -.1], hi ? .02 : .034), { ...bk, c: 0x7b7a55 }); rb(.2, .13, .04, .012, { ...bk, at: [0, .33, -.255], c: 0x99905f }); g.beam([.075, .2, -.262], [.075, -.09, -.262], .024, .024, { ...bk, round: hi ? 10 : 5, mt: MT.WOOD, c: 0x8a6237 }); g.slab([[-.02, .2], [-.02, .33], [.02, .33], [.02, .2]], .13, .005, { ...bk, at: [.075, .0, -.268], c: 0x55593b, mt: MT.PAINT }, 1); } }
  rb(.33, .46, .2, .03, { at: [0, .27, -.21], c: 0x59603f, bone: CH, part: 6, mt: MT.PAINT }); if (md) g.beam([.12, .5, -.2], [.17, 1.35, -.24], .006, .004, { round: 5, c: 0x1c1c1c, bone: CH, part: 6, mt: MT.PLAIN });
  if (md) {
    const n = hi ? 22 : 11, belt = [], r = 1.045; g.add(surfG((u, v) => { const a = u * TAU; return [Math.sin(a) * .172 * r, (v - .5) * .052, Math.cos(a) * .127 * r]; }, n, 1), { at: [0, .035, 0], bone: CH, c: web, mt: ger ? MT.LEATHER : MT.CLOTH });
    for (const x of ger ? [-.115, -.07, .07, .115] : [-.145, -.1, -.055, .055, .1, .145]) { const a = Math.asin(clamp(x / .182, -1, 1)); rb(ger ? .04 : .041, ger ? .07 : .075, .038, .008, { at: [x, .03, Math.cos(a) * .142], rot: [0, a, 0], c: ger ? 0x2a221c : 0x958c5f, bone: CH, mt: ger ? MT.LEATHER : MT.CLOTH }); }
    for (const s of [-1, 1]) { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * Math.PI, q = [s * (.085 + Math.sin(a) * .025), .05 + Math.sin(a) * .405, t > .5 ? -.158 * Math.min(1, -Math.cos(a) * 1.7) : Math.cos(a) * .137 + .004]; if (p) g.beam(p, q, hi ? .032 : .034, .007, { c: web, bone: CH, mt: ger ? MT.LEATHER : MT.CLOTH }); p = q; } }
    if (hi) { g.rbox(.05, .036, .012, .004, { at: [0, .035, .139], c: ger ? 0x8c8c86 : 0x6a5a30, mt: MT.GUN, bone: CH }); for (let k = 0; k < 6; k++) g.sph(.0065, 7, 5, { at: [0, .1 + k * .058, .124 - Math.abs(k - 2) * .0028], s: [1, 1, .5], c: ger ? 0x8d8f88 : 0x4e4a30, bone: CH, mt: MT.GUN }); for (const s of [-1, 1]) g.rbox(.085, .085, .014, .005, { at: [s * .083, .27, .112], rot: [-.1, s * .42, 0], c: coat, bone: CH }); if (!ger) { g.cyl(.018, .016, .21, 8, { at: [.178, -.05, -.02], rot: [0, 0, .1], c: 0x3c3a2a, bone: CH, mt: MT.LEATHER }); } else for (const s of [-1, 1]) g.rbox(.05, .022, .012, .004, { at: [s * .034, .462, .058], rot: [-.5, s * .5, 0], c: 0x26332a, bone: CH }); }
    if (!ger) { g.add(SD.mesh((x, y, z) => SD.ell(x, y, z, [0, 0, 0], [.05, .075, .032]), [-.07, -.09, -.05], [.07, .09, .05], hi ? .018 : .03), { at: [-.15, -.045, -.07], rot: [0, .9, 0], c: 0x8b8356, bone: CH }); rb(.16, .15, .065, .02, { at: [.15, -.04, .02], rot: [0, 1.4, 0], c: 0x8c845a, bone: CH }); }
  }
  /* 무기 */
  const put = (id, part, dy, dz) => { const o = { bone: B.WPN, part, lm: new THREE.Matrix4().makeTranslation(0, dy, dz) }; const m = { rbox: (...a) => (g.rbox(...a.slice(0, 4), { ...o, ...a[4] }), m), cyl: (...a) => (g.cyl(...a.slice(0, 4), { ...o, ...a[4] }), m), set: () => m }; GUNS[id].f(g, m, o, false); };
  if (md) { put(ger ? 'kar98' : 'garand', 1, .012, .05); put(ger ? 'mp40' : 'thompson', 2, .055, -.02); put('bar', 3, .06, -.01); } else { const W = o => ({ bone: B.WPN, mt: MT.PLAIN, ...o }); g.box(.045, .07, .75, W({ at: [0, -.02, .12], c: 0x55381f, part: 1 })); g.cyl(.011, .012, .4, 4, W({ at: [0, .014, .62], rot: rotZ, c: 0x222222, part: 1 })); g.box(.04, .07, .5, W({ at: [0, 0, .06], c: 0x252525, part: 2 })); g.box(.03, .2, .05, W({ at: [0, -.12, .12], c: 0x222222, part: 2 })); g.box(.05, .08, .7, W({ at: [0, 0, .0], c: 0x33291f, part: 3 })); g.cyl(.013, .013, .5, 4, W({ at: [0, .015, .6], rot: rotZ, c: 0x222222, part: 3 })); }
  g.cyl(.03, .03, 1.5, hi ? 14 : 6, { bone: B.WPN, at: [0, .1, .25], rot: rotZ, c: 0x6b7048, part: 7, mt: MT.PAINT }); return g;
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
  for (let b = 0; b < NB; b++) { const e = M[b].multiply(BINV[b]).elements; for (let r = 0; r < 3; r++) { const k = off + (b * 3 + r) * 4; out[k] = e[r]; out[k + 1] = e[r + 4]; out[k + 2] = e[r + 8]; out[k + 3] = e[r + 12]; } }
}
function bakeClips() {
  const w = NB * 3, h = CLIP_N * NF, a = new Float32Array(w * h * 4);
  for (let c = 0; c < CLIP_N; c++) for (let f = 0; f < NF; f++) poseMatrices(c, ONESHOT.has(c) ? f / (NF - 1) : f / NF, a, (c * NF + f) * w * 4);
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
/* 클립 + 시간 → 프레임 번호(실수). 루프 클립은 셰이더에서 끝→처음 보간 */
const clipFrame = (c, t) => c * NF + (ONESHOT.has(c) ? Math.min(t / CLIP_DUR[c], 1) * (NF - 1.01) : (t / CLIP_DUR[c] % 1) * NF);

const SKIN_GLSL = (two) => `
attribute float b1,b2,bw,part; attribute vec4 iPos,iAnim,iMisc; uniform highp sampler2D uPose; varying vec4 vInst;
mat4 boneAt(float f,float n){ int r=int(f),b=int(n+.5)*3; return transpose(mat4(texelFetch(uPose,ivec2(b,r),0),texelFetch(uPose,ivec2(b+1,r),0),texelFetch(uPose,ivec2(b+2,r),0),vec4(0.,0.,0.,1.))); }
mat4 boneMix(float n){ float fr=fract(iAnim.x); mat4 m=boneAt(iAnim.x,n)*(1.-fr)+boneAt(iAnim.y,n)*fr; if(iAnim.w>.01) m=m*(1.-iAnim.w)+boneAt(iAnim.z,n)*iAnim.w; return m; }
mat4 skinM(){ ${two ? 'if(bw<.004) return boneMix(b1); if(bw>.996) return boneMix(b2); return boneMix(b1)*(1.-bw)+boneMix(b2)*bw;' : 'return boneMix(bw>.5?b2:b1);'} }
mat3 rootM(){ float c=cos(iPos.w),s=sin(iPos.w),cp=cos(iMisc.x),sp=sin(iMisc.x); return mat3(c,0.,-s, 0.,1.,0., s,0.,c)*mat3(1.,0.,0., 0.,cp,sp, 0.,-sp,cp); }
float shown(){ if(part<.5) return 1.; int k=int(part+.5)-1; return ((int(iMisc.y+.5)>>k)&1)==1?1.:0.; }
vec3 posed(mat4 S,mat3 R){ return R*((S*vec4(position,1.)).xyz*iMisc.w)*shown()+iPos.xyz; }`;
const BODY_F = `
 { float tn=fract(vInst.z), wet=floor(vInst.z)/8.; vec4 a=texture2D(uNoise,vO.xy*1.6+vO.z+tn), b=texture2D(uNoise,vO.xy*.45+tn*3.+vO.z*.3); bool sk=abs(vMt-9.)<.5, clo=abs(vMt-4.)<.5;
   diffuseColor.rgb*=sk?vec3(.86+tn*.22):(.74+tn*.42)*mix(vec3(1.05,.98,.88),vec3(.94,1.,1.),fract(tn*7.3));
   #ifdef FACE
   vec3 h=vO-vec3(0.,1.53,.01); if(sk&&h.y>-.05&&h.z>.02){ vec2 e=vec2(abs(h.x)-.031,h.y-.1125); float d=length(e*vec2(1.,1.75)); vec3 c=diffuseColor.rgb; c=mix(c,vec3(.33,.16,.115),smoothstep(.022,.0,length((h.xy-vec2(0.,.051))*vec2(1.,2.9)))*.75); c*=1.-.32*smoothstep(.09,.05,h.y)*(.6+.5*a.g); c*=1.-.5*smoothstep(.030,.012,d); c=mix(c,vec3(.42,.40,.37),smoothstep(.0125,.0105,d)); c=mix(c,vec3(.03,.024,.02),smoothstep(.0062,.0048,length(e))); c=mix(c,vec3(.05,.03,.022),smoothstep(.0045,.002,abs(e.y-.0165-e.x*.12))*smoothstep(.024,.018,abs(e.x-.002))*.85); c*=mix(1.,.55,smoothstep(.115,.14,h.y)); diffuseColor.rgb=c; }
   #endif
   float mud=smoothstep(.42,.74,b.r+smoothstep(.75,.0,vO.y)*.24); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.092,.062)*(.6+.8*a.r),mud*(sk?.45:.62)); gR=mix(gR,.95,mud*.5); diffuseColor.rgb*=1.-min(wet,.5)*1.05; if(wet<.8) gR=mix(gR,.42,min(1.,wet*2.2)); if(wet>.8&&vInst.x<10.5){ float bl=smoothstep(.54,.68,b.g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.010,.007),bl*.62); gR=mix(gR,.32,bl); } }`;

class Crowd {
  constructor(scene, cap, Q) {
    this.pose = bakeClips(); this.sets = []; this.Q = Q; const big = Q.lod > 9;
    for (const ger of [0, 1]) for (const lod of [0, 1, 2, 3]) {
      const geo = buildSoldier(!!ger, lod).build(true), n = [big ? 110 : 60, 320, Math.min(900, cap), cap][lod], mk = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; };
      const S = { pos: mk('iPos'), anim: mk('iAnim'), misc: mk('iMisc'), n: 0, max: n, geo }, two = lod < 2, fine = lod < 2;
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), G2 = SKIN_GLSL(two);
      mat.onBeforeCompile = s => {
        s.uniforms.uPose = { value: this.pose }; s.uniforms.uNoise = { value: NOISE }; s.uniforms.uMat = U_MAT;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + MAT_V + G2).replace('#include <beginnormal_vertex>', 'mat4 SM=skinM(); mat3 RM=rootM(); vec3 objectNormal=RM*(mat3(SM)*normal);').replace('#include <begin_vertex>', 'vec3 transformed=posed(SM,RM); vO=position; vON=normal; vMt=mt; vSd=fract(iMisc.z); vWo=transformed; vInst=vec4(b1,iMisc.yzw);');
        s.fragmentShader = (lod === 0 ? '#define FACE\n' : '') + s.fragmentShader.replace('#include <common>', '#include <common>' + MAT_F + ' varying vec4 vInst; uniform sampler2D uNoise;').replace('#include <color_fragment>', '#include <color_fragment>\n' + (fine ? 'surf(diffuseColor.rgb,vMt,vO,vON);' : 'gR=.88; gM=0.; gB=gX=gY=vec2(0.);') + BODY_F)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (fine ? '\nnormal=bumpN(normal,gB,gX,gY);' : ''));
      }; mat.customProgramCacheKey = () => 'crowd' + lod;
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = lod < 3; scene.add(m); S.mesh = m;
      if (Q.shadow && lod < 2) { m.castShadow = true; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = s => { s.uniforms.uPose = { value: this.pose }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_GLSL(false)).replace('#include <begin_vertex>', 'vec3 transformed=posed(skinM(),rootM()); vInst=iMisc;'); }; d.customProgramCacheKey = () => 'crowdD'; m.customDepthMaterial = d; }
      this.sets.push(S);
    }
    /* 발밑 그늘 */
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.sh = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.sh.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', this.sh);
    this.shM = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 iS; varying vec2 q; varying float d; void main(){ q=position.xz; vec3 w=iS.xyz+position*iS.w; vec4 v=viewMatrix*vec4(w,1.); d=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: `varying vec2 q; varying float d; void main(){ float r=dot(q,q); gl_FragColor=vec4(.03,.03,.025,${Q.shadow ? '.4' : '.55'}*(1.-smoothstep(.05,1.,r))*exp(-d*.012)); }` }));
    this.shM.frustumCulled = false; this.shM.renderOrder = 2; scene.add(this.shM); this.cap = cap; this.shGeo = g;
  }
  begin(cam, D) { for (const s of this.sets) s.n = 0; this.ns = 0; this.cx = cam.position.x; this.cy = cam.position.y; this.cz = cam.position.z; const e = cam.matrixWorld.elements; this.fx = -e[8]; this.fy = -e[9]; this.fz = -e[10]; const z = Math.pow(Math.tan(34 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360), 2); this.l0 = D * D * z; this.l1 = this.l0 * 16; this.l2 = this.l0 * 170; if (P.boat) { this.l0 *= .16; this.l1 *= .22; this.l2 *= .4; } /* 배 안은 빽빽하므로 바로 앞사람만 최고 품질 */ this.cosLim = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .12)); }
  put(ger, x, y, z, yaw, f, pf, bl, pitch, look, tint, scale, ground) {
    const dx = x - this.cx, dy = y + .8 - this.cy, dz = z - this.cz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 64) { const c = (dx * this.fx + dy * this.fy + dz * this.fz) / Math.sqrt(d2); if (c < this.cosLim && !(d2 < 900 && c > this.cosLim - .5)) return; }
    let l = d2 < this.l0 ? 0 : d2 < this.l1 ? 1 : d2 < this.l2 ? 2 : 3, S = this.sets[ger * 4 + l]; while (S.n >= S.max) { if (++l > 3) return; S = this.sets[ger * 4 + l]; }
    const k = S.n++ * 4, P = S.pos.array, A = S.anim.array, M = S.misc.array, cl = Math.floor(f / NF), nf = Math.floor(f) + 1;
    P[k] = x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = yaw; A[k] = f; A[k + 1] = nf >= (cl + 1) * NF ? (ONESHOT.has(cl) ? nf - 1 : cl * NF) : nf; A[k + 2] = pf; A[k + 3] = bl; M[k] = pitch; M[k + 1] = look; M[k + 2] = tint; M[k + 3] = scale;
    if (ground !== undefined && d2 < 14400 && this.ns < this.cap) { const q = this.ns++ * 4, a = this.sh.array; a[q] = x; a[q + 1] = ground + .05; a[q + 2] = z; a[q + 3] = .62; }
  }
  end() { for (const s of this.sets) { s.geo.instanceCount = s.n; s.mesh.visible = s.n > 0; for (const a of [s.pos, s.anim, s.misc]) { a.clearUpdateRanges(); a.addUpdateRange(0, s.n * 4); a.needsUpdate = true; } } this.shGeo.instanceCount = this.ns; this.sh.clearUpdateRanges(); this.sh.addUpdateRange(0, this.ns * 4); this.sh.needsUpdate = true; }
}
