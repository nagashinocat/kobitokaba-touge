import { test, expect } from 'vitest';
import { stepTrail, TRAIL_LIFE } from '../src/anim/trail.js';

test('ドリフト中だけ光の点が増え、時間がたつと消える', () => {
  let pts = [];
  for (let i = 0; i < 10; i++) pts = stepTrail(pts, { x: i, y: 1, z: 0 }, true, 1 / 30);
  expect(pts.length).toBe(10);
  expect(pts[0].age).toBeGreaterThan(pts[9].age); // 古い点ほど年をとる
  // ドリフトをやめると、増えずに消えていく
  for (let t = 0; t < TRAIL_LIFE + 0.1; t += 1 / 30) pts = stepTrail(pts, { x: 99, y: 1, z: 0 }, false, 1 / 30);
  expect(pts.length).toBe(0);
});

test('点の数には上限がある（重くならない）', () => {
  let pts = [];
  for (let i = 0; i < 500; i++) pts = stepTrail(pts, { x: i, y: 1, z: 0 }, true, 0.001);
  expect(pts.length).toBeLessThanOrEqual(64);
});
