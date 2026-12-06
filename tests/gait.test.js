import { test, expect } from 'vitest';
import { GAITS, strideFreq, legPose, airborne } from '../src/anim/gait.js';
import { PARAMS } from '../src/sim/params.js';

const names = ['kobitokaba', 'rhino', 'giraffe', 'gorilla', 'panda', 'kaba'];

test('最高速でも歩数が多すぎない（トコトコしない）: 1秒に3.5歩以下、大きい動物ほどゆっくり', () => {
  for (const n of names) {
    const f = strideFreq(n, PARAMS[n].topSpeed);
    expect(f).toBeGreaterThan(1.2);
    expect(f).toBeLessThanOrEqual(3.5);
  }
  expect(strideFreq('giraffe', 20)).toBeLessThan(strideFreq('rhino', 20));
  expect(strideFreq('rhino', 20)).toBeLessThan(strideFreq('kobitokaba', 20));
});

test('カバはトロット（対角の脚がいっしょ）', () => {
  for (const n of ['kobitokaba', 'kaba']) {
    const p = GAITS[n].phases;
    expect(p.fl).toBeCloseTo(p.br, 5);
    expect(p.fr).toBeCloseTo(p.bl, 5);
    expect(Math.abs(p.fl - p.fr)).toBeCloseTo(0.5, 5);
  }
});

test('カバは最高速で一瞬宙に浮く（1歩の約15%）、ゆっくりだと浮かない', () => {
  expect(airborne('kobitokaba', PARAMS.kobitokaba.topSpeed)).toBeCloseTo(0.15, 2);
  expect(airborne('kobitokaba', 5)).toBe(0);
});

test('サイは横型のギャロップ、キリンは回転型のギャロップ（後ろ脚→前脚の順に4拍）', () => {
  const r = GAITS.rhino.phases, g = GAITS.giraffe.phases;
  expect(GAITS.rhino.kind).toBe('transverse');
  expect(GAITS.giraffe.kind).toBe('rotary');
  // 横型: 後ろ脚が左→右なら、前脚も左→右
  expect(r.bl).toBeLessThan(r.br); expect(r.fl).toBeLessThan(r.fr);
  // 回転型: 後ろ脚が左→右なら、前脚は右→左
  expect(g.bl).toBeLessThan(g.br); expect(g.fr).toBeLessThan(g.fl);
  expect(GAITS.giraffe.neck).toBeGreaterThan(0); // 首を振る
});

test('パンダ（人型）は左右の脚が交互、腕は反対の脚と一緒', () => {
  const p = GAITS.panda.phases;
  expect(GAITS.panda.kind).toBe('biped');
  expect(Math.abs(p.bl - p.br)).toBeCloseTo(0.5, 5);
  expect(p.fl).toBeCloseTo(p.br, 5);
});

test('脚の動き: 接地中は前から後ろへ、振り出しでは後ろから前へ、膝は振り出しで曲がる', () => {
  const d = 0.4;
  expect(legPose(0, d).angle).toBeGreaterThan(legPose(d * 0.9, d).angle);
  expect(legPose(d + 0.05, d).angle).toBeLessThan(legPose(0.95, d).angle);
  expect(legPose(0.2, d).knee).toBe(0);
  expect(legPose(d + (1 - d) / 2, d).knee).toBeGreaterThan(0.9);
});
