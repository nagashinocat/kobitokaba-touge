import { test, expect } from 'vitest';
import { buildPattern, BPM, loopSeconds } from '../src/audio/eurobeat.js';

test('BPM 155、8小節で 12.39秒', () => {
  expect(BPM).toBe(155);
  expect(loopSeconds(8)).toBeCloseTo(12.39, 2);
});

test('4つ打ちのキックが拍ごとに32個', () => {
  const kicks = buildPattern(8, 1).filter((e) => e.inst === 'kick');
  expect(kicks.length).toBe(32);
  const beat = 60 / BPM;
  kicks.forEach((k, i) => expect(k.t).toBeCloseTo(i * beat, 6));
});

test('裏打ちのハイハット、オクターブで跳ねるベース、リードがある', () => {
  const p = buildPattern(8, 1);
  const beat = 60 / BPM;
  const hats = p.filter((e) => e.inst === 'hat');
  expect(hats.length).toBe(32);
  hats.forEach((h) => expect(((h.t / beat) % 1)).toBeCloseTo(0.5, 6));
  const bass = p.filter((e) => e.inst === 'bass');
  expect(bass.length).toBe(64); // 8分音符
  expect(Math.abs(bass[1].note - bass[0].note)).toBe(12);
  expect(p.filter((e) => e.inst === 'lead').length).toBeGreaterThan(40);
});

test('同じ seed で同じ、違う seed で違うメロディ', () => {
  const lead = (s) => buildPattern(8, s).filter((e) => e.inst === 'lead').map((e) => `${e.t.toFixed(3)}:${e.note}`).join();
  expect(lead(3)).toBe(lead(3));
  expect(lead(3)).not.toBe(lead(4));
});

test('全部のイベントがループの長さに収まる', () => {
  const L = loopSeconds(8);
  for (const e of buildPattern(8, 2)) expect(e.t).toBeLessThan(L);
});
