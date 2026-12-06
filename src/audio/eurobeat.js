// ユーロビート風のオリジナルBGM（自作のメロディと進行）と効果音。
// 楽器はサンプル音源（FluidR3 GM, MIT）を Web Audio で鳴らし、ドラムはドラムマシン風に合成する。
export const BPM = 155;
const BEAT = 60 / BPM;
export const loopSeconds = (bars, bpm = BPM) => bars * 4 * 60 / bpm;

// 峠ごとの曲。テンポ・調・進行・アレンジを変える（どれも自作の進行とメロディ）
// piano: stab シンコペーションの和音 / arp 16分の分散和音 / off 裏拍の8分
// guitar: half 後半だけ刻む / always ずっと刻む。brassEvery: 何小節ごとにブラスのキメ。bass: oct 8分オクターブ / run 16分で走る
export const SONGS = {
  // 箱根七曲り×サイ: A マイナー Am F G Em | Am F G E
  hakone: { key: 57, bpm: 155, seed: 7, piano: 'stab', guitar: 'half', brassEvery: 4, bass: 'oct',
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]] },
  // 赤城山×キリン: 高速コーナー向けの速い D マイナー Dm Bb C A
  akagi: { key: 50, bpm: 160, seed: 21, piano: 'off', guitar: 'half', brassEvery: 4, bass: 'oct',
    chords: [[50, 53, 57], [58, 62, 65], [48, 52, 55], [57, 61, 64], [50, 53, 57], [58, 62, 65], [48, 52, 55], [57, 61, 64]] },
  // いろは坂×ゴリラ: 重く力強い E マイナー Em C D B、ギターずっと、ベースが走る
  irohazaka: { key: 52, bpm: 148, seed: 33, piano: 'stab', guitar: 'always', brassEvery: 2, bass: 'run',
    chords: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54], [52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]] },
  // 碓氷峠×パンダ: せつない C マイナー Cm Ab Bb Gm | Cm Ab Bb G、ピアノの分散和音
  usui: { key: 48, bpm: 152, seed: 48, piano: 'arp', guitar: 'half', brassEvery: 4, bass: 'oct',
    chords: [[48, 51, 55], [56, 60, 63], [58, 62, 65], [55, 58, 62], [48, 51, 55], [56, 60, 63], [58, 62, 65], [55, 59, 62]] },
  // 伝説の夜×白黒のカバ: F# マイナー F#m D E C#、いちばん速く、ブラスとヒットが毎小節
  legend: { key: 54, bpm: 166, seed: 86, piano: 'arp', guitar: 'always', brassEvery: 2, bass: 'run', hitEvery: 2,
    chords: [[54, 57, 61], [50, 54, 57], [52, 56, 59], [49, 53, 56], [54, 57, 61], [50, 54, 57], [52, 56, 59], [49, 53, 56]] },
  // 榛名山×カバ: 最終決戦の B マイナー Bm G A F#、ブラスとヒットが多い
  haruna: { key: 59, bpm: 162, seed: 64, piano: 'stab', guitar: 'always', brassEvery: 2, bass: 'run', hitEvery: 2,
    chords: [[59, 62, 66], [55, 59, 62], [57, 61, 64], [54, 57, 61], [59, 62, 66], [55, 59, 62], [57, 61, 64], [54, 58, 61]] },
};

// サンプルを持つ楽器: フォルダ、収録範囲（3半音おき）、音量、余韻
export const SAMPLED = {
  bass: { folder: 'synth_bass_1', lo: 24, hi: 51, gain: 0.9, release: 0.05 },
  guitar: { folder: 'electric_guitar_muted', lo: 40, hi: 64, gain: 0.55, release: 0.04 },
  piano: { folder: 'acoustic_grand_piano', lo: 48, hi: 84, gain: 0.5, release: 0.25 },
  strings: { folder: 'string_ensemble_1', lo: 45, hi: 81, gain: 0.3, release: 0.25 },
  brass: { folder: 'synth_brass_1', lo: 48, hi: 84, gain: 0.6, release: 0.12 },
  lead: { folder: 'lead_2_sawtooth', lo: 57, hi: 93, gain: 0.42, release: 0.1 },
  hit: { folder: 'orchestra_hit', lo: 48, hi: 72, gain: 0.5, release: 0.3 },
};

/** その音に使うサンプル（いちばん近い収録音） */
export function sampleFor(inst, note) {
  const s = SAMPLED[inst];
  const m = Math.max(s.lo, Math.min(s.hi, s.lo + Math.round((note - s.lo) / 3) * 3));
  return { folder: s.folder, note: m, rate: 2 ** ((note - m) / 12) };
}

// 盛り上がり（0〜1）ごとに鳴らす楽器。小節の頭で切り替わるので、曲として自然に厚くなる
const LAYERS = [
  [0, ['strings', 'chat']],
  [0.2, ['kick', 'bass']],
  [0.4, ['piano', 'snare', 'clap', 'ohat']],
  [0.6, ['lead']],
  [0.8, ['brass', 'guitar', 'hit', 'crash']],
];
export function layersFor(level) {
  const set = new Set();
  for (const [lv, insts] of LAYERS) if (level >= lv) for (const i of insts) set.add(i);
  return set;
}

function rng(seed) {
  let x = (seed * 2654435761) >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

/** 純粋関数。{t 秒, note MIDI, dur 秒, inst, vel?} の並びを返す */
// 自然的短音階。V がメジャーのときは、その音（導音）に入れかえる
const MINOR = [0, 2, 3, 5, 7, 8, 10];
// 小節ごとのメロディの高さ（主音からの半音）。後半ほど上がる
const CLIMB = [0, 0, 2, -2, 3, 5, 7, 9];
const pc = (n) => ((n % 12) + 12) % 12;

/** そのコードの上で鳴らしてよいリードの音（コードと半音でぶつかる音は入れない） */
export function leadTones(key, chord) {
  const cpc = chord.map(pc);
  let scale = MINOR.map((i) => pc(key + i));
  for (const c of cpc) if (!scale.includes(c)) scale = scale.filter((x) => pc(x - c) !== 11 && pc(x - c) !== 1).concat(c);
  const ok = scale.filter((x) => cpc.includes(x) || cpc.every((c) => pc(x - c) !== 1 && pc(x - c) !== 11));
  const out = [];
  for (let n = 55; n <= 93; n++) if (ok.includes(pc(n))) out.push(n);
  return out;
}
/** リードの高さ: base は 66 以上で一番低い主音、peak はその1オクターブ上 */
export function leadRange(key) {
  let base = key; while (base < 66) base += 12;
  return { base, peak: base + 12 };
}

export function buildPattern(bars, seed, song = SONGS.hakone) {
  const out = [];
  const lead = leadRange(song.key);
  const r = rng(seed);
  const BEAT = 60 / song.bpm;
  const CHORDS = song.chords;
  const s16 = BEAT / 4;
  const motif = [];
  for (let i = 0; i < 32; i++) {
    const on = i % 4 === 0 ? r() < 0.9 : i % 2 === 0 ? r() < 0.6 : r() < 0.35;
    motif.push(on ? { step: Math.floor(r() * 5) - 1, len: r() < 0.3 ? 2 : 1 } : null);
  }
  for (let bar = 0; bar < bars; bar++) {
    const chord = CHORDS[bar % CHORDS.length];
    const t0 = bar * 4 * BEAT;
    const half = bar % 8 >= 4; // 後半は盛り上げる
    // ドラム
    if (bar % 4 === 0) out.push({ t: t0, note: 0, dur: 1.5, inst: 'crash' });
    for (let b = 0; b < 4; b++) {
      const tb = t0 + b * BEAT;
      out.push({ t: tb, note: 36, dur: 0.25, inst: 'kick' });
      if (b % 2 === 1) { out.push({ t: tb, note: 0, dur: 0.18, inst: 'snare' }); out.push({ t: tb, note: 0, dur: 0.2, inst: 'clap' }); }
    }
    for (let i = 0; i < 16; i++) out.push({ t: t0 + i * s16, note: 0, dur: i % 4 === 2 ? 0.16 : 0.04, inst: i % 4 === 2 ? 'ohat' : 'chat', vel: i % 2 ? 0.6 : 1 });
    // ベース: 8分でオクターブを跳ねる
    if (song.bass === 'run') for (let i = 0; i < 16; i++) out.push({ t: t0 + i * s16, note: chord[0] - 24 + (i % 4 === 2 ? 12 : i % 4 === 3 ? 7 : 0), dur: s16 * 0.85, inst: 'bass' });
    else for (let i = 0; i < 8; i++) out.push({ t: t0 + i * BEAT / 2, note: chord[0] - 24 + (i % 2) * 12, dur: BEAT / 2 * 0.85, inst: 'bass' });
    // ストリングス: 小節いっぱいの和音
    for (const n of chord) out.push({ t: t0, note: n, dur: 4 * BEAT, inst: 'strings' });
    // ピアノ: シンコペーションの和音
    if (song.piano === 'arp') for (let i = 0; i < 16; i++) out.push({ t: t0 + i * s16, note: chord[[0, 1, 2, 1][i % 4]] + 12 + (i % 8 >= 4 ? 12 : 0), dur: s16 * 1.2, inst: 'piano', vel: i % 4 === 0 ? 1 : 0.7 });
    else if (song.piano === 'off') for (let i = 0; i < 4; i++) for (const n of chord) out.push({ t: t0 + (i + 0.5) * BEAT, note: n + 12, dur: s16 * 1.4, inst: 'piano' });
    else for (const i of [2, 6, 10, 13]) for (const n of chord) out.push({ t: t0 + i * s16, note: n + 12, dur: s16 * 1.5, inst: 'piano' });
    // ブラス: 決まった小節ごとのキメ
    if (bar % song.brassEvery === song.brassEvery - 1) for (const i of [0, 6, 12]) for (const n of chord) out.push({ t: t0 + i * s16, note: n + 12, dur: s16 * 1.6, inst: 'brass' });
    // オーケストラヒット: 区切りの頭
    if (bar % (song.hitEvery ?? 4) === 0) out.push({ t: t0, note: chord[0] + 12, dur: 0.6, inst: 'hit' });
    // ギター: 後半（または、ずっと）16分の刻み
    if (half || song.guitar === 'always') for (let i = 0; i < 16; i++) out.push({ t: t0 + i * s16, note: chord[0] - 12, dur: s16 * 0.8, inst: 'guitar', vel: i % 4 === 0 ? 1 : 0.7 });
    // リード: 調の音だけで、強い拍はコードの音。8小節かけて上がっていき、最後の小節で一番上まで駆け上がる
    const tones = leadTones(song.key, chord);
    if (bar === bars - 1) {
      // 駆け上がり: 16分でコードと調の音を上へ。最後はコードの一番高い音で、次の頭の一番上の主音へつながる
      const run = tones.filter((n) => n >= lead.peak - 12 && n < lead.peak);
      const topChord = Math.max(...run.filter((n) => chord.some((c) => (n - c) % 12 === 0)));
      const up = run.filter((n) => n <= topChord);
      for (let i = 0; i < 16; i++) {
        const n = i === 15 ? topChord : up[Math.min(up.length - 1, Math.floor(i * up.length / 15))];
        out.push({ t: t0 + i * s16, note: n, dur: s16 * (i === 15 ? 2 : 0.95), inst: 'lead', vel: i % 4 === 0 ? 1 : 0.8 });
      }
      continue;
    }
    const center = lead.base + CLIMB[bar % CLIMB.length];
    let off = 0;
    // 曲の頭は、駆け上がった先の一番上の主音から
    if (bar === 0) out.push({ t: t0, note: lead.peak, dur: s16 * 3.8, inst: 'lead' });
    for (let i = bar === 0 ? 4 : 0; i < 16; i++) {
      const m = motif[(bar % 2) * 16 + i];
      if (!m) continue;
      off = Math.max(-5, Math.min(5, off + m.step * 2));
      const want = center + off;
      const pool = i % 4 === 0 ? tones.filter((n) => chord.some((c) => (n - c) % 12 === 0)) : tones;
      const note = pool.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
      out.push({ t: t0 + i * s16, note: Math.min(note, lead.peak), dur: s16 * m.len * 0.95, inst: 'lead' });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const BASE = import.meta.env?.BASE_URL ?? '/';

/** opts.context: 試聴用に OfflineAudioContext を渡せる */
export function createAudio(opts = {}) {
  let ac = null, master = null, bgmGain = null, noiseBuf = null, delay = null, reverb = null;
  let timer = null, loopStart = 0, nextIdx = 0, loopN = 0;
  let level = 0.3, barLayers = layersFor(level), lastBar = -1;
  let song = SONGS.hakone, songId = 'hakone';
  let BAR = 4 * 60 / song.bpm;
  let pattern = buildPattern(8, song.seed, song);
  let L = loopSeconds(8, song.bpm);
  const samples = new Map(); // "folder/note" → AudioBuffer
  let loading = null;

  function init() {
    if (ac) return;
    if (opts.context) ac = opts.context;
    else {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
    }
    master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);
    bgmGain = ac.createGain(); bgmGain.gain.value = 0.55;
    if (ac.createDynamicsCompressor) {
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      bgmGain.connect(comp); comp.connect(master);
    } else bgmGain.connect(master);
    // 短いディレイ（リード用）と、合成した残響（ホールの広がり）
    delay = ac.createDelay(1); delay.delayTime.value = BEAT * 0.75;
    const fb = ac.createGain(); fb.gain.value = 0.25;
    const wet = ac.createGain(); wet.gain.value = 0.25;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(bgmGain);
    if (ac.createConvolver) {
      reverb = ac.createConvolver();
      const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
      reverb.buffer = ir;
      const rv = ac.createGain(); rv.gain.value = 0.18;
      reverb.connect(rv); rv.connect(bgmGain);
    }
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // 楽器のサンプルを読み込む（失敗した音は鳴らないだけ）
  function loadSamples() {
    if (loading || !ac) return loading;
    const jobs = [];
    for (const s of Object.values(SAMPLED)) {
      for (let m = s.lo; m <= s.hi; m += 3) {
        const key = `${s.folder}/${m}`;
        jobs.push(fetch(`${BASE}assets/sounds/${key}.mp3`)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
          .then((b) => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
          .then((buf) => samples.set(key, buf))
          .catch(() => {}));
      }
    }
    loading = Promise.all(jobs);
    return loading;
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
  function osc(t, type, freq, dur, peak, { cutoff = 4000, out = bgmGain, attack = 0.005 } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = freq;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = ac.createGain(); env(g, t, attack, peak, dur);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return { o, g };
  }
  function sampled(e, t) {
    const spec = SAMPLED[e.inst];
    const s = sampleFor(e.inst, e.note);
    const buf = samples.get(`${s.folder}/${s.note}`);
    if (!buf) return;
    const src = ac.createBufferSource();
    src.buffer = buf; src.playbackRate.value = s.rate;
    const g = ac.createGain();
    const peak = spec.gain * (e.vel ?? 1);
    g.gain.setValueAtTime(peak, t);
    g.gain.setValueAtTime(peak, t + e.dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + e.dur + spec.release);
    src.connect(g); g.connect(bgmGain);
    if (e.inst === 'lead') g.connect(delay);
    if (reverb && (e.inst === 'strings' || e.inst === 'piano' || e.inst === 'brass' || e.inst === 'hit' || e.inst === 'lead')) g.connect(reverb);
    src.start(t); src.stop(t + e.dur + spec.release + 0.05);
  }
  // ドラムマシン風（ユーロビートのドラムは本来ドラムマシン）
  function drum(e, t) {
    const v = e.vel ?? 1;
    switch (e.inst) {
      case 'kick': {
        const { o } = osc(t, 'sine', 160, 0.3, 1.0, { cutoff: 900 });
        o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
        noise(t, 0.012, 'highpass', 3000, 0.35); // アタックのクリック
        break;
      }
      case 'snare': noise(t, 0.2, 'bandpass', 1900, 0.4); osc(t, 'triangle', 185, 0.09, 0.28); break;
      case 'clap': for (const d of [0, 0.011, 0.022]) noise(t + d, d === 0.022 ? 0.18 : 0.012, 'bandpass', 1300, 0.22); break;
      case 'chat': noise(t, 0.035, 'highpass', 8500, 0.06 * v); break;
      case 'ohat': noise(t, 0.16, 'highpass', 7500, 0.09); break;
      case 'crash': noise(t, 1.4, 'highpass', 5000, 0.12); break;
    }
  }
  function play(e, t) {
    if (SAMPLED[e.inst]) sampled(e, t); else drum(e, t);
  }
  function schedule() {
    const ahead = ac.currentTime + 0.15;
    for (;;) {
      if (nextIdx >= pattern.length) { nextIdx = 0; loopN++; }
      const e = pattern[nextIdx];
      const t = loopStart + loopN * L + e.t;
      if (t > ahead) break;
      // 小節が変わったら、そのときの盛り上がりで鳴らす楽器を決め直す
      const bar = Math.floor((t - loopStart) / BAR + 1e-6);
      if (bar !== lastBar) { lastBar = bar; barLayers = layersFor(level); }
      if (t >= ac.currentTime - 0.01 && barLayers.has(e.inst)) play(e, t);
      nextIdx++;
    }
  }

  const sfxTable = {
    drift: () => { const f = noise(ac.currentTime, 0.45, 'bandpass', 2400, 0.25, master); f.Q.value = 3; f.frequency.exponentialRampToValueAtTime(900, ac.currentTime + 0.45); },
    mizo: () => { const t = ac.currentTime; noise(t, 0.12, 'lowpass', 600, 0.6, master); osc(t, 'square', 90, 0.1, 0.3, { out: master, cutoff: 500 }); noise(t + 0.09, 0.1, 'lowpass', 500, 0.4, master); },
    bump: () => { const t = ac.currentTime; noise(t, 0.25, 'lowpass', 400, 0.7, master); osc(t, 'sine', 70, 0.2, 0.5, { out: master }); },
    // 速度警告のキンコン（ベルのような2つの音）
    kinkon: () => {
      const t = ac.currentTime;
      for (const [f, d] of [[1568, 0], [1175, 0.2]]) {
        osc(t + d, 'sine', f, 0.7, 0.22, { out: master, cutoff: 8000, attack: 0.002 });
        osc(t + d, 'sine', f * 2.76, 0.25, 0.05, { out: master, cutoff: 9000, attack: 0.002 });
      }
    },
    boost: () => { const t = ac.currentTime; const { o } = osc(t, 'sawtooth', 220, 0.45, 0.12, { out: master, cutoff: 2500 }); o.frequency.exponentialRampToValueAtTime(660, t + 0.4); noise(t, 0.4, 'bandpass', 1800, 0.15, master); },
    count: () => osc(ac.currentTime, 'square', 880, 0.12, 0.2, { out: master }),
    go: () => osc(ac.currentTime, 'square', 1760, 0.35, 0.22, { out: master }),
    win: () => [72, 76, 79, 84].forEach((n, i) => osc(ac.currentTime + i * 0.12, 'sawtooth', mtof(n), 0.3, 0.15, { out: master })),
    lose: () => [64, 60, 57].forEach((n, i) => osc(ac.currentTime + i * 0.18, 'triangle', mtof(n), 0.35, 0.18, { out: master })),
  };

  return {
    /** 最初のタップで呼ぶ（iPhone は操作がないと音を出せない）。失敗してもゲームは進む */
    async unlock() {
      try { init(); if (ac && ac.state !== 'running' && !opts.context) await ac.resume(); loadSamples(); } catch (e) { console.warn('audio unlock failed', e); }
    },
    /** 試聴用: サンプルの読み込みを待って、seconds 秒ぶんを先に全部予約する */
    async scheduleAll(seconds, levelAt = () => 1) {
      init(); await loadSamples();
      loopStart = 0.05;
      for (let n = 0; n * L < seconds; n++) for (const e of pattern) {
        const t = n * L + e.t;
        if (t < seconds && layersFor(levelAt(Math.floor(t / BAR + 1e-6))).has(e.inst)) play(e, loopStart + t);
      }
    },
    /** iPhone のロック・着信のあとは interrupted になる。次のタップで unlock し直す */
    needsUnlock() { return !ac || ac.state !== 'running'; },
    startBgm() {
      if (!ac || timer) return;
      loopStart = ac.currentTime + 0.1; nextIdx = 0; loopN = 0; lastBar = -1;
      bgmGain.gain.cancelScheduledValues(ac.currentTime);
      bgmGain.gain.setValueAtTime(0.55, ac.currentTime);
      timer = setInterval(schedule, 25);
      schedule();
    },
    /** 峠ごとの曲に切りかえる（鳴っていれば、すぐ新しい曲の頭から） */
    setSong(id) {
      const next = SONGS[id] ?? SONGS.hakone;
      if (next === song) return;
      song = next; songId = id;
      BAR = 4 * 60 / song.bpm; pattern = buildPattern(8, song.seed, song); L = loopSeconds(8, song.bpm);
      if (delay) delay.delayTime.value = 0.75 * 60 / song.bpm;
      if (ac && timer) { loopStart = ac.currentTime + 0.08; nextIdx = 0; loopN = 0; lastBar = -1; }
    },
    get song() { return songId; },
    /** 盛り上がり 0〜1（次の小節から反映） */
    setIntensity(v) { level = Math.max(0, Math.min(1, v)); },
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
