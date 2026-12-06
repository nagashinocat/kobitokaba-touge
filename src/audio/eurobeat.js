// ユーロビート風のオリジナルBGM（Web Audio で合成）と効果音。
// メロディは seed から自動で作る自作のもの。既存曲のメロディや音源は使わない。
export const BPM = 155;
const BEAT = 60 / BPM;
export const loopSeconds = (bars) => bars * 4 * BEAT;

// A マイナー。コード進行: Am F G Em | Am F G E（短調の走り屋らしい進行）
const CHORDS = [
  [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59],
  [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59],
];
const SCALE = [0, 2, 3, 5, 7, 8, 10, 11]; // ハーモニックマイナー寄り

function rng(seed) {
  let x = (seed * 2654435761) >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

/** 純粋関数。{t 秒, note MIDI, dur 秒, inst} の並びを返す */
export function buildPattern(bars, seed) {
  const out = [];
  const r = rng(seed);
  const s16 = BEAT / 4;
  // メロディの「型」を2小節ぶん作り、繰り返しながら少し変える（覚えやすさ）
  const motif = [];
  for (let i = 0; i < 32; i++) {
    const on = i % 4 === 0 ? r() < 0.9 : i % 2 === 0 ? r() < 0.6 : r() < 0.35;
    motif.push(on ? { step: Math.floor(r() * 5) - 1, len: r() < 0.3 ? 2 : 1 } : null);
  }
  for (let bar = 0; bar < bars; bar++) {
    const chord = CHORDS[bar % CHORDS.length];
    const t0 = bar * 4 * BEAT;
    for (let b = 0; b < 4; b++) {
      const tb = t0 + b * BEAT;
      out.push({ t: tb, note: 36, dur: 0.18, inst: 'kick' });
      out.push({ t: tb + BEAT / 2, note: 0, dur: 0.12, inst: 'hat' });
      if (b % 2 === 1) out.push({ t: tb, note: 0, dur: 0.15, inst: 'snare' });
      // ベース: 8分でオクターブを跳ねる
      out.push({ t: tb, note: chord[0] - 24, dur: BEAT / 2 * 0.9, inst: 'bass' });
      out.push({ t: tb + BEAT / 2, note: chord[0] - 12, dur: BEAT / 2 * 0.9, inst: 'bass' });
    }
    // コードのシンセ（裏で短く）
    for (const n of chord) out.push({ t: t0 + BEAT * 0.5, note: n, dur: BEAT * 0.4, inst: 'pad' }), out.push({ t: t0 + BEAT * 2.5, note: n, dur: BEAT * 0.4, inst: 'pad' });
    // リード: 型をなぞりつつ、コードの音から音階で上下
    let deg = 0;
    for (let i = 0; i < 16; i++) {
      const m = motif[(bar % 2) * 16 + i];
      if (!m) continue;
      const vary = bar >= 4 && r() < 0.25 ? (r() < 0.5 ? 1 : -1) : 0;
      deg = Math.max(-3, Math.min(9, deg + m.step + vary));
      const root = chord[0] + 12;
      const oct = Math.floor(deg / SCALE.length);
      const note = root + oct * 12 + SCALE[((deg % SCALE.length) + SCALE.length) % SCALE.length];
      out.push({ t: t0 + i * s16, note, dur: s16 * m.len * 0.95, inst: 'lead' });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

export function createAudio() {
  let ac = null, master = null, bgmGain = null, noiseBuf = null, delay = null;
  let timer = null, loopStart = 0, nextIdx = 0, loopN = 0;
  const pattern = buildPattern(8, 7);
  const L = loopSeconds(8);

  function init() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
    bgmGain = ac.createGain(); bgmGain.gain.value = 0.55; bgmGain.connect(master);
    // リード用の短いディレイ（ユーロビートらしい広がり）
    delay = ac.createDelay(1); delay.delayTime.value = BEAT * 0.75;
    const fb = ac.createGain(); fb.gain.value = 0.28;
    const wet = ac.createGain(); wet.gain.value = 0.3;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(bgmGain);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const env = (g, t, a, peak, dur) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  };
  function noise(t, dur, type, freq, peak, out = bgmGain) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ac.createGain(); env(g, t, 0.002, peak, dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
    return f;
  }
  function osc(t, type, freq, dur, peak, { cutoff = 4000, out = bgmGain, detune = 0, attack = 0.005 } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = ac.createGain(); env(g, t, attack, peak, dur);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return { o, g };
  }
  function play(e, t) {
    switch (e.inst) {
      case 'kick': {
        const { o } = osc(t, 'sine', 150, 0.22, 0.9, { cutoff: 800 });
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        break;
      }
      case 'snare': noise(t, 0.16, 'highpass', 1500, 0.35); osc(t, 'triangle', 190, 0.08, 0.2); break;
      case 'hat': noise(t, 0.09, 'highpass', 7500, 0.18); break;
      case 'bass': osc(t, 'sawtooth', mtof(e.note), e.dur, 0.32, { cutoff: 700 }); break;
      case 'pad': osc(t, 'square', mtof(e.note), e.dur, 0.05, { cutoff: 2200 }); break;
      case 'lead': {
        for (const dt of [-9, 9]) {
          const { g } = osc(t, 'sawtooth', mtof(e.note), e.dur, 0.09, { cutoff: 3800, detune: dt });
          g.connect(delay);
        }
        break;
      }
    }
  }
  function schedule() {
    const ahead = ac.currentTime + 0.15;
    for (;;) {
      if (nextIdx >= pattern.length) { nextIdx = 0; loopN++; }
      const e = pattern[nextIdx];
      const t = loopStart + loopN * L + e.t;
      if (t > ahead) break;
      if (t >= ac.currentTime - 0.01) play(e, t);
      nextIdx++;
    }
  }

  const sfxTable = {
    drift: () => { const f = noise(ac.currentTime, 0.45, 'bandpass', 2400, 0.25, master); f.Q.value = 3; f.frequency.exponentialRampToValueAtTime(900, ac.currentTime + 0.45); },
    mizo: () => { const t = ac.currentTime; noise(t, 0.12, 'lowpass', 600, 0.6, master); osc(t, 'square', 90, 0.1, 0.3, { out: master, cutoff: 500 }); noise(t + 0.09, 0.1, 'lowpass', 500, 0.4, master); },
    bump: () => { const t = ac.currentTime; noise(t, 0.25, 'lowpass', 400, 0.7, master); osc(t, 'sine', 70, 0.2, 0.5, { out: master }); },
    count: () => osc(ac.currentTime, 'square', 880, 0.12, 0.2, { out: master }),
    go: () => osc(ac.currentTime, 'square', 1760, 0.35, 0.22, { out: master }),
    win: () => [72, 76, 79, 84].forEach((n, i) => osc(ac.currentTime + i * 0.12, 'sawtooth', mtof(n), 0.3, 0.15, { out: master })),
    lose: () => [64, 60, 57].forEach((n, i) => osc(ac.currentTime + i * 0.18, 'triangle', mtof(n), 0.35, 0.18, { out: master })),
  };

  return {
    /** 最初のタップで呼ぶ（iPhone は操作がないと音を出せない）。失敗してもゲームは進む */
    async unlock() {
      try { init(); if (ac && ac.state !== 'running') await ac.resume(); } catch (e) { console.warn('audio unlock failed', e); }
    },
    /** iPhone のロック・着信のあとは interrupted になる。次のタップで unlock し直す */
    needsUnlock() { return !ac || ac.state !== 'running'; },
    startBgm() {
      if (!ac || timer) return;
      loopStart = ac.currentTime + 0.1; nextIdx = 0; loopN = 0;
      bgmGain.gain.cancelScheduledValues(ac.currentTime);
      bgmGain.gain.setValueAtTime(0.55, ac.currentTime);
      timer = setInterval(schedule, 25);
      schedule();
    },
    stopBgm() {
      if (!ac || !timer) return;
      clearInterval(timer); timer = null;
      bgmGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.15);
    },
    sfx(name) { try { if (ac && ac.state === 'running') sfxTable[name]?.(); } catch { /* 音は鳴らなくてもよい */ } },
    suspend() { ac?.suspend()?.catch?.(() => {}); },
    resume() { ac?.resume()?.catch?.(() => {}); },
  };
}
