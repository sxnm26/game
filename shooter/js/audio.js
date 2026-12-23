// WebAudio 로 합성한 소리 (파일 없음)
const VOLUME = 0.55;
const MIN_GAP = { hit: 0.035, kill: 0.045, clank: 0.06, hurt: 0.14, arrowHit: 0.08, oob: 0.22, auto: 0.04 };

export function createAudio() {
  let ac = null, master = null, noise = null, march = null, muted = false, hoofTimer = 0;
  const last = {};

  function loop(freq, gain) {
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(master);
    src.start();
    return g;
  }

  function unlock() {
    if (!ac) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ac = new Context();
        master = ac.createGain();
        master.gain.value = muted ? 0 : VOLUME;
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -15;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.18;
        master.connect(comp).connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        loop(380, 0.045);      // 바람
        march = loop(130, 0);  // 대군의 발소리
      } catch {
        ac = null;
        return;
      }
    }
    if (ac.state !== 'running') ac.resume()?.catch(() => {});
  }

  // 탭을 벗어나면 바람·발소리도 멈춘다
  document.addEventListener('visibilitychange', () => {
    if (ac) (document.hidden ? ac.suspend() : ac.resume())?.catch(() => {});
  });

  function envelope(peak, dur, delay) {
    const t = ac.currentTime + delay;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.004 + dur);
    g.connect(master);
    return { g, t };
  }
  function burst(type, freq, gain, dur, { q = 1, delay = 0, to } = {}) {
    const { g, t } = envelope(gain, dur, delay);
    const src = ac.createBufferSource();
    src.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    src.connect(f).connect(g);
    src.start(t, Math.random(), dur + 0.05);
  }
  function tone(wave, f0, f1, gain, dur, delay = 0) {
    const { g, t } = envelope(gain, dur, delay);
    const o = ac.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const click = (delay, freq = 2400, gain = 0.22) => {
    burst('bandpass', freq, gain, 0.035, { q: 4, delay });
    tone('square', freq / 6, 0, gain * 0.25, 0.025, delay);
  };
  const horn = (freq, delay, dur, gain = 0.13) => {
    tone('sawtooth', freq * 0.96, freq, gain, dur, delay);
    tone('sawtooth', freq * 1.49, freq * 1.5, gain * 0.55, dur, delay);
  };

  const SOUNDS = {
    auto() {
      burst('lowpass', 3200, 0.5, 0.08);
      burst('highpass', 2600, 0.14, 0.035);
      tone('sine', 170, 55, 0.42, 0.08);
    },
    semi() {
      burst('lowpass', 2100, 0.8, 0.2);
      burst('bandpass', 750, 0.35, 0.42, { q: 0.6 });
      tone('sine', 130, 34, 0.75, 0.2);
    },
    hit() { burst('lowpass', 750, 0.22, 0.07); },
    kill() { burst('lowpass', 520, 0.34, 0.11); tone('sine', 150, 60, 0.18, 0.1); },
    clank() { tone('triangle', 1150 + Math.random() * 300, 700, 0.2, 0.14); burst('bandpass', 3600, 0.2, 0.06, { q: 6 }); },
    empty() { click(0, 1700, 0.3); },
    switch() { click(0, 2000); click(0.14, 2800); },
    reload() { click(0.05, 1500); burst('lowpass', 900, 0.2, 0.1, { delay: 0.3 }); click(1.15, 1900, 0.3); click(1.7, 3000, 0.28); },
    reloaded() { click(0, 2600, 0.3); },
    dodge() { burst('bandpass', 500, 0.3, 0.24, { q: 1.5, to: 1700 }); },
    shove() { burst('bandpass', 260, 0.8, 0.32, { q: 1, to: 1100 }); tone('sine', 95, 38, 0.6, 0.3); },
    hurt() { tone('sawtooth', 210, 90, 0.24, 0.16); burst('lowpass', 600, 0.35, 0.12); },
    volley() { burst('bandpass', 1900, 0.2, 0.9, { q: 1.4, to: 600 }); for (let i = 0; i < 4; i++) click(i * 0.04, 900 + i * 90, 0.1); },
    arrowHit() { for (let i = 0; i < 6; i++) burst('lowpass', 700 + Math.random() * 500, 0.2, 0.06, { delay: Math.random() * 0.14 }); },
    oob() { burst('bandpass', 2600, 0.2, 0.3, { q: 3, to: 900 }); burst('lowpass', 600, 0.3, 0.08, { delay: 0.28 }); },
    horn() { horn(147, 0, 0.55); horn(196, 0.42, 1.1, 0.15); burst('lowpass', 300, 0.3, 0.4); },
    clear() { [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, 0, 0.16, 0.35, i * 0.09)); },
    over() { horn(196, 0, 0.7); horn(165, 0.55, 0.7); horn(110, 1.1, 1.8, 0.16); },
    hoof() { burst('lowpass', 320, 0.3, 0.05); burst('lowpass', 260, 0.24, 0.05, { delay: 0.09 }); },
  };

  function play(name) {
    if (!ac || muted || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (now - (last[name] ?? -9) < (MIN_GAP[name] || 0)) return;
    last[name] = now;
    SOUNDS[name]?.();
  }

  const EVENT_SOUNDS = {
    empty: 'empty', switch: 'switch', reload: 'reload', reloaded: 'reloaded', dodge: 'dodge', shove: 'shove',
    volleyLaunch: 'volley', volleyImpact: 'arrowHit', oobArrow: 'oob', waveStart: 'horn', waveClear: 'clear', gameOver: 'over',
  };

  return {
    unlock,
    handle(events) {
      for (const ev of events) {
        if (ev.type === 'shot') play(ev.mode);
        else if (ev.type === 'hit') play(ev.kind === 'shield' ? 'clank' : ev.killed ? 'kill' : 'hit');
        else if (ev.type === 'playerHit') play('hurt');
        else if (EVENT_SOUNDS[ev.type]) play(EVENT_SOUNDS[ev.type]);
      }
    },
    update(game, dt, playing) {
      if (!ac) return;
      const p = game.player;
      let near = 0, rider = Infinity;
      if (playing) {
        for (const e of game.enemies) {
          const d = Math.hypot(e.x - p.x, e.z - p.z);
          if (d < 45) near++;
          if (e.type === 'cavalry' && e.moving > 0) rider = Math.min(rider, d);
        }
      }
      march?.gain.setTargetAtTime(Math.min(0.22, near * 0.0024), ac.currentTime, 0.3);
      hoofTimer -= dt;
      if (rider < 28 && hoofTimer <= 0) {
        hoofTimer = 0.24;
        play('hoof');
      }
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : VOLUME;
    },
    get muted() { return muted; },
  };
}
