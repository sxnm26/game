/* 봇이 실제 조작 입력만으로 상륙 → 엔딩까지 통과하는지 확인한다.
   사용법: node tests/playthrough.js [병력] [god|easy|normal|hard] [스크린샷 폴더]
   god 외의 난이도는 실제로 죽고 다음 병사로 이어지는 흐름까지 확인한다 */
const { open } = require('./lib.js'); const scale = +(process.argv[2] || 500), mode = process.argv[3] || 'god', shots = process.argv[4];
(async () => {
  const { p, errs, close } = await open();
  await p.evaluate(([sc, mode]) => {
    G.god = mode === 'god'; if (!G.god) G.dif = DIF[mode]; window.deaths = []; const od = G.onDeath; G.onDeath = s => { deaths.push([s, G.phase, Math.round(P.z), Math.round(G.t)]); od.call(G, s); }; G.begin(sc); const K = In.k, draw = G.draw; window.trace = []; let last = -1, tm = 0, tgt = null;
    const face = (x, y, z) => { P.yaw = Math.atan2(x - P.x, z - P.z); P.pitch = Math.atan2(y - P.eyeY, hyp(x - P.x, z - P.z)); };
    const go = (x, z, r = 1) => { P.yaw = Math.atan2(x - P.x, z - P.z); P.pitch = 0; const d = hyp(x - P.x, z - P.z); K.KeyW = d > r; K.ShiftLeft = d > 6; return d <= r; };
    const bot = () => {
      if (G.phase !== last) { last = G.phase; trace.push([last, +G.t.toFixed(1)]); } for (const k in K) K[k] = false; In.fire = false; P.stance = 0; if (!P.alive) return;
      const act = Player.act; if (P.bleed > .4 && P.band && G.phase !== PH.BOAT && !(P.boat)) { K.KeyH = true; P.stance = 2; return; }
      if (!G.god && G.phase >= PH.BLUFF && !P.mg) { if ((tm -= 1 / 30) < 0) { tm = .4; tgt = null; let bd = 38; Battle.each(P.x, P.z, 38, (a, d) => { if (a.side === GE && d < bd && World.los(P.cam.x, P.cam.y, P.cam.z, a.x, a.y + 1.1, a.z)) { bd = d; tgt = a; } }); } if (tgt && tgt.on && tgt.st !== ST.DEAD) { face(tgt.x + gauss() * .5, tgt.y + 1, tgt.z + gauss() * .5); In.ads = true; P.stance = 1; const g = P.guns[P.cur]; if (Player.jam) Player.key('KeyR'); In.fire = Math.random() < .12; if (g.am < 1 && g.res < 1) g.res = 40; return; } In.ads = false; }
      if (P.boat) { if (P.boat.ramp > .9) go(P.boat.x, P.boat.z + 20); return; }
      if (G.phase === PH.BEACH) go(P.x < -20 ? P.x + 2 : P.x, 150);
      else if (G.phase === PH.BREACH) { const m = G.marker()[0]; if (G.bs === 'fuse') go(P.x, 141); else if (act && /뱅갈로르/.test(act.t)) K.KeyF = true; else if (m) go(m[0], G.bs === 'put' ? 156 : m[2], .8); }
      else if (G.phase === PH.BLUFF) { const x = G.bx; if (P.z < 156) go(World.gaps[0].x, 156.5, .4); else go(x, World.crest(x) - 2); }
      else if (G.phase === PH.BUNKER) { const i = G.cases.map((v, i) => [v, Math.abs(CASES[i].x - P.x), i]).filter(v => !v[0]).sort((a, b) => a[1] - b[1])[0]; if (i) { const c = CASES[i[2]], tz = World.crest(c.door) + 5; if (c.fuse) go(P.x, World.crest(P.x) + 14); else if (act && /폭약/.test(act.t)) K.KeyF = true; else if (Math.abs(P.x - c.door) > 1.2) go(c.door, tz, .5); else go(c.door, c.z + 3.6, .5); } }
      else if (G.phase === PH.COUNTER) { if (!P.mg) { const g = Battle.mgs.find(g => g.usable); if (act && /MG42 잡기/.test(act.t)) K.KeyF = true; else go(g.x, g.z - .8, .3); } else { let b = null, bd = 90; for (const a of Battle.ag) if (a.on && a.side === GE && a.st === ST.CHARGE) { const d = hyp(a.x - P.x, a.z - P.z); if (d < bd) { bd = d; b = a; } } if (b) { face(b.x, b.y + .8, b.z); In.fire = true; } } }
    };
    window.step = s => { G.draw = () => { }; for (let i = 0; i < s * 30 && G.state !== 'over'; i++) { if (G.state === 'play') bot(); G.frame(1 / 30); } G.draw = draw; return { t: +G.t.toFixed(1), state: G.state, ph: G.phase, x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: +P.z.toFixed(1), live: [...Battle.live], dead: Battle.stats.usDead, ge: Battle.stats.geDead, act: Player.act && Player.act.t, hold: G.hold, cases: G.cases, mg: !!P.mg }; };
  }, [scale, mode]);
  let s, n = 0, ph = -1; for (let i = 0; i < 130; i++) { s = await p.evaluate(() => step(6)); if (process.env.V && (i % 5 === 0 || s.ph !== ph)) console.log(JSON.stringify(s)); if (shots && (s.ph !== ph || i % 6 === 0)) { await p.evaluate(() => { document.getElementById('card').style.display = 'none'; G.frame(1 / 30); }); await p.screenshot({ path: `${shots}/p${String(n++).padStart(2, '0')}.png` }); } ph = s.ph; if (s.state === 'over') break; }
  const T = await p.evaluate(() => ({ trace, deaths: JSON.stringify(deaths), title: document.getElementById('rT').textContent, grid: document.getElementById('rG').innerText.replace(/\n+/g, ' '), nan: Battle.ag.filter(a => a.on && !(isFinite(a.x) && isFinite(a.y) && isFinite(a.z))).length })); if (shots) await p.screenshot({ path: `${shots}/pend.png` });
  console.log(JSON.stringify(T)); await close(); const ok = s.state === 'over' && (T.title === '해변을 지켜냈다' || mode !== 'god' && T.title) && !T.nan && !errs.length; if (errs.length) console.log('오류:', errs.slice(0, 4).join('\n')); console.log(ok ? '통과' : '실패'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
