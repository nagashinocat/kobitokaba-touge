import { test, expect } from 'vitest';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';

export function arc(radius, angle, n = 60, left = true) {
  // starts at origin heading -z, turns left (toward -x) or right
  const sgn = left ? 1 : -1;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / (n - 1)) * angle;
    return { x: sgn * (-radius + radius * Math.cos(a)), y: 0, z: -radius * Math.sin(a) };
  });
}

test('latLonToLocal: 北へ0.001度で z が約 -111m', () => {
  const p = latLonToLocal([{ lat: 35, lon: 139, ele: 0 }, { lat: 35.001, lon: 139, ele: 10 }]);
  expect(p[0]).toEqual({ x: 0, y: 0, z: 0 });
  expect(p[1].z).toBeCloseTo(-111.2, 0);
  expect(p[1].y).toBe(10);
});

test('latLonToLocal: 東へ進むと x が正', () => {
  const p = latLonToLocal([{ lat: 35, lon: 139, ele: 0 }, { lat: 35, lon: 139.001, ele: 0 }]);
  expect(p[1].x).toBeGreaterThan(90);
});

test('直線コース: length と project の往復', () => {
  const c = buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }]);
  expect(c.length).toBeCloseTo(100, 1);
  expect(c.width).toBe(6.0);
  expect(c.gutterWidth).toBe(0.4);
  const w = c.toWorld(40, 1.5);
  const q = c.project(w.x, w.z, 30);
  expect(q.s).toBeCloseTo(40, 1);
  expect(q.lat).toBeCloseTo(1.5, 2);
});

test('半径20mの左円弧で curvatureAt ≈ +0.05、右円弧で -0.05', () => {
  expect(buildCourse(arc(20, Math.PI / 2, 40)).curvatureAt(15)).toBeCloseTo(0.05, 2);
  expect(buildCourse(arc(20, Math.PI / 2, 40, false)).curvatureAt(15)).toBeCloseTo(-0.05, 2);
});

test('lat 正は進行方向の左', () => {
  const c = buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }]);
  expect(c.toWorld(10, 2).x).toBeCloseTo(-2, 5);
});

test('pointAt は範囲外の s をクランプ、y を補間', () => {
  const c = buildCourse([{ x: 0, y: 10, z: 0 }, { x: 0, y: 0, z: -100 }]);
  expect(c.pointAt(-5).z).toBeCloseTo(0, 5);
  expect(c.pointAt(50).y).toBeCloseTo(5, 1);
  expect(c.pointAt(999).z).toBeCloseTo(-100, 1);
});
