import { test, expect } from 'vitest';
import { buildPattern, BPM, loopSeconds, SAMPLED, sampleFor } from '../src/audio/eurobeat.js';

const beat = 60 / BPM;

test('BPM 155、8小節で 12.39秒', () => {
  expect(BPM).toBe(155);
  expect(loopSeconds(8)).toBeCloseTo(12.39, 2);
});

test('ドラム: 4つ打ちキック32、2・4拍のスネアとクラップ、16分のクローズド、裏のオープン、4小節ごとのクラッシュ', () => {
  const p = buildPattern(8, 1);
  const n = (i) => p.filter((e) => e.inst === i);
  expect(n('kick').length).toBe(32);
  n('kick').forEach((k, i) => expect(k.t).toBeCloseTo(i * beat, 6));
  expect(n('snare').length).toBe(16);
  expect(n('clap').length).toBe(16);
  expect(n('chat').length).toBe(128 - 32); // 16分のうち、裏拍はオープン
  expect(n('ohat').length).toBe(32);
  n('ohat').forEach((h) => expect((h.t / beat) % 1).toBeCloseTo(0.5, 6));
  expect(n('crash').length).toBe(2);
});

test('楽器: ベース・ピアノ・ストリングス・ブラス・リード・ギター・オーケストラヒット', () => {
  const p = buildPattern(8, 1);
  const n = (i) => p.filter((e) => e.inst === i).length;
  expect(n('bass')).toBe(64);
  for (const i of ['piano', 'strings', 'brass', 'lead', 'guitar', 'hit']) expect(n(i)).toBeGreaterThan(0);
  const bass = p.filter((e) => e.inst === 'bass');
  expect(Math.abs(bass[1].note - bass[0].note)).toBe(12);
});

test('同じ seed で同じ、違う seed で違うメロディ', () => {
  const lead = (s) => buildPattern(8, s).filter((e) => e.inst === 'lead').map((e) => `${e.t.toFixed(3)}:${e.note}`).join();
  expect(lead(3)).toBe(lead(3));
  expect(lead(3)).not.toBe(lead(4));
});

test('全部のイベントがループに収まり、楽器の音はサンプルの範囲で鳴らせる', () => {
  const L = loopSeconds(8);
  for (const e of buildPattern(8, 7)) {
    expect(e.t).toBeLessThan(L);
    if (SAMPLED[e.inst]) {
      const s = sampleFor(e.inst, e.note);
      expect(Math.abs(s.note - e.note)).toBeLessThanOrEqual(2); // 2半音以内のサンプルを高さを変えて使う
    }
  }
});

import { layersFor } from '../src/audio/eurobeat.js';
test('盛り上がり: 低いときはストリングスとハイハットだけ、上がるほど楽器が増え、最高でぜんぶ鳴る', () => {
  const all = ['strings', 'chat', 'kick', 'bass', 'piano', 'snare', 'clap', 'ohat', 'lead', 'brass', 'guitar', 'hit', 'crash'];
  const low = layersFor(0);
  expect(low.has('strings')).toBe(true);
  expect(low.has('kick')).toBe(false);
  expect(low.has('brass')).toBe(false);
  let prev = 0;
  for (const lv of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const n = layersFor(lv).size;
    expect(n).toBeGreaterThanOrEqual(prev); // 上がると減らない
    prev = n;
  }
  for (const i of all) expect(layersFor(1).has(i)).toBe(true);
  expect(layersFor(0.5).has('lead')).toBe(false);
  expect(layersFor(0.65).has('lead')).toBe(true);
});

import { SONGS } from '../src/audio/eurobeat.js';
import { COURSES } from '../src/courses.js';

test('5つの峠それぞれに曲があり、テンポか調か進行がちがう', () => {
  const keys = new Set();
  for (const c of COURSES) {
    const s = SONGS[c.id];
    expect(s, c.id).toBeTruthy();
    keys.add(`${s.bpm}:${s.chords.map((ch) => ch[0]).join()}`);
    const p = buildPattern(8, s.seed, s);
    const L = loopSeconds(8, s.bpm);
    for (const e of p) expect(e.t).toBeLessThan(L);
    // キックは4つ打ちのまま
    expect(p.filter((e) => e.inst === 'kick').length).toBe(32);
  }
  expect(keys.size).toBe(COURSES.length);
});

test('どの曲も、リードはコードの音と半音でぶつからず、強い拍はコードの音', () => {
  for (const [id, song] of Object.entries(SONGS)) {
    const p = buildPattern(8, song.seed, song);
    const beat = 60 / song.bpm, bar = 4 * beat;
    for (const e of p.filter((x) => x.inst === 'lead')) {
      const chord = song.chords[Math.floor(e.t / bar + 1e-6)];
      for (const c of chord) expect([1, 11], `${id} ${e.t} ${e.note}`).not.toContain(((e.note - c) % 12 + 12) % 12);
      if (Math.round(e.t / beat * 4) % 4 === 0 && Math.floor(e.t / bar + 1e-6) < 7) expect(chord.some((c) => (e.note - c) % 12 === 0), `${id} ${e.t}`).toBe(true);
    }
  }
});

test('リードは後半ほど高く、最後の小節で一番上まで上がりきる', () => {
  for (const song of Object.values(SONGS)) {
    const bar = 4 * 60 / song.bpm;
    const lead = buildPattern(8, song.seed, song).filter((x) => x.inst === 'lead');
    const avg = (b0, b1) => { const n = lead.filter((e) => e.t >= b0 * bar && e.t < b1 * bar).map((e) => e.note); return n.reduce((a, b) => a + b, 0) / n.length; };
    expect(avg(4, 7)).toBeGreaterThan(avg(0, 4));
    const first = lead[0], top = Math.max(...lead.map((e) => e.note));
    expect(first.t).toBe(0);
    expect(first.note).toBe(top); // 駆け上がった先（ループの頭）が一番上の主音
    expect(((first.note - song.key) % 12 + 12) % 12).toBe(0);
    expect(lead.at(-1).note).toBeGreaterThan(top - 6); // 最後の小節で頂上の手前まで上がる
    const run = lead.filter((e) => e.t >= 7 * bar).map((e) => e.note);
    for (let i = 1; i < run.length; i++) expect(run[i]).toBeGreaterThanOrEqual(run[i - 1]);
  }
});
