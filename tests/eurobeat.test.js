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
