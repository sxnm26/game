/* 봇이 실제 조작 입력만으로 상륙 → 엔딩까지 통과하는지 확인한다.
   사용법: node tests/playthrough.js [병력] [god|easy|normal|hard] [스크린샷 폴더]
   PART=1(상륙~철조망) 2(절벽~토치카) 3(역습~엔딩)을 주면 그 구간만 확인한다. npm 없이 세 구간을 동시에 돌리면 빠르다
   god 외의 난이도는 실제로 죽고 다음 병사로 이어지는 흐름까지 확인한다 */
const { open } = require('./lib.js'); const scale = +(process.argv[2] || 500), mode = process.argv[3] || 'god', shots = process.argv[4];
(async () => {
  const part = +(process.env.PART || 0), stop = part === 1 ? 3 : part === 2 ? 5 : 9; const { p, errs, close } = await open();
  await p.evaluate(([sc, mode, part]) => {
    G.god = mode === 'god'; if (!G.god) G.dif = DIF[mode]; window.deaths = []; window.noway = 0; const od = G.onDeath; G.onDeath = s => { deaths.push([s, G.phase, Math.round(P.z), Math.round(G.t)]); od.call(G, s); }; G.begin(sc); const K = In.k, draw = G.draw; window.trace = []; let last = -1, tm = 0, tgt = null;
    const face = (x, y, z) => { P.yaw = Math.atan2(x - P.x, z - P.z); P.pitch = Math.atan2(y - P.eyeY, hyp(x - P.x, z - P.z)); };
    const go = (x, z, r = 1) => { P.yaw = Math.atan2(x - P.x, z - P.z); P.pitch = 0; const d = hyp(x - P.x, z - P.z); K.KeyW = d > r; K.ShiftLeft = d > 6; return d <= r; };
    const bot = () => {
      if (G.phase !== last) { last = G.phase; trace.push([last, +G.t.toFixed(1)]); } for (const k in K) K[k] = false; In.fire = false; P.stance = 0; if (!P.alive) return;
      const act = Player.act, g = GUIDE.goal; if (act && !P.boat && /붕대/.test(act.t)) { K.KeyF = true; P.stance = 2; return; }
      if (!G.god && G.phase >= PH.BLUFF && !P.mg) { if ((tm -= 1 / 30) < 0) { tm = .4; tgt = null; let bd = 38; Battle.each(P.x, P.z, 38, (a, d) => { if (a.side === GE && d < bd && World.los(P.cam.x, P.cam.y, P.cam.z, a.x, a.y + 1.1, a.z)) { bd = d; tgt = a; } }); } if (tgt && tgt.on && tgt.st !== ST.DEAD) { face(tgt.x + gauss() * .5, tgt.y + 1, tgt.z + gauss() * .5); In.ads = true; P.stance = 1; const w = P.guns[0]; In.fire = Math.random() < .12; if (w.am < 1 && w.res < 1) w.res = 40; return; } In.ads = false; }
      /* 여기부터는 화면의 안내만 믿고 움직인다: 행동이 뜨면 누르고, 아니면 화살표 경로를 따라간다 */
      if (P.boat && P.boat.ramp < .9 || !g) return; if (act && /폭약|MG42 잡기/.test(act.t)) { K.KeyF = true; return; }
      if (P.mg) { if (g.k === 'enemy') { face(g.x, g.y - .7, g.z); In.fire = true; } return; }
      const L = GUIDE.path, n = L.find((q, i) => i === L.length - 1 || hyp(q[0] - P.x, q[1] - P.z) > 1.1); if (n) go(n[0], n[1], .35); else noway++;
    };
    window.step = s => { G.draw = () => { }; for (let i = 0; i < s * 30 && G.state !== 'over'; i++) { if (G.state === 'play') bot(); G.frame(1 / 30); } G.draw = draw; return { t: +G.t.toFixed(1), state: G.state, ph: G.phase, x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: +P.z.toFixed(1), live: [...Battle.live], dead: Battle.stats.usDead, ge: Battle.stats.geDead, act: Player.act && Player.act.t, hold: G.hold, cases: G.cases, mg: !!P.mg }; };
    if (part > 1) { /* 앞 구간을 마친 상태로 시작 */ G.draw = () => { }; for (let i = 0; i < 1500; i++) G.frame(1 / 30); G.left(); const put = (x, z) => { P.boat = null; P.x = x; P.z = z; P.y = World.groundAt(x, z, 99); P.vx = P.vy = P.vz = 0; }; put(-20, 141); G.setPhase(PH.BREACH); World.removeWire(G.bx, 6.5); put(G.bx, 143); G.setPhase(PH.BLUFF);
      if (part === 3) { const c = CASES[0]; put(c.door, World.trenchZ(c.door)); G.setPhase(PH.BUNKER); for (let i = 0; i < 3; i++) G.silence(i); } G.draw = draw; }
  }, [scale, mode, part]);
  let s, n = 0, ph = -1; for (let i = 0; i < 130; i++) { s = await p.evaluate(() => step(6)); if (process.env.V && (i % 5 === 0 || s.ph !== ph)) console.log(JSON.stringify(s)); if (shots && (s.ph !== ph || i % 6 === 0)) { await p.evaluate(() => { document.getElementById('card').style.display = 'none'; G.frame(1 / 30); }); await p.screenshot({ path: `${shots}/p${String(n++).padStart(2, '0')}.png` }); } ph = s.ph; if (s.state === 'over' || s.ph >= stop) break; }
  const T = await p.evaluate(() => ({ trace, deaths: JSON.stringify(deaths), title: document.getElementById('rT').textContent, grid: document.getElementById('rG').innerText.replace(/\n+/g, ' '), noway, nan: Battle.ag.filter(a => a.on && !(isFinite(a.x) && isFinite(a.y) && isFinite(a.z))).length })); if (shots) await p.screenshot({ path: `${shots}/pend.png` });
  console.log(JSON.stringify(T)); await close(); const ok = (stop < 9 ? s.ph >= stop : s.state === 'over' && (T.title === '해변을 지켜냈다' || mode !== 'god' && T.title)) && !T.nan && !errs.length; if (errs.length) console.log('오류:', errs.slice(0, 4).join('\n')); console.log(ok ? '통과' : '실패'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
