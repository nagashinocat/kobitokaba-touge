import { test, expect } from 'vitest';
import hakone from '../src/course/data/hakone.json';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';

function countHairpins(c, kMin) {
  let n = 0, inside = false;
  for (let s = 0; s < c.length; s += 1) {
    const hot = Math.abs(c.curvatureAt(s)) > kMin;
    if (hot && !inside) n++;
    inside = hot;
  }
  return n;
}

function minSelfDistance(c, gap) {
  // コースが自分自身と重ならない（離れた区間同士の最短距離）
  let min = Infinity;
  for (let a = 0; a < c.length; a += 4) {
    const pa = c.pointAt(a);
    for (let b = a + gap; b < c.length; b += 4) {
      const pb = c.pointAt(b);
      min = Math.min(min, Math.hypot(pa.x - pb.x, pa.z - pb.z));
    }
  }
  return min;
}

const c = buildCourse(latLonToLocal(hakone.points));

test('箱根: 長さ 1600〜2400m、下り、ヘアピン（|曲率|>1/15）が6個以上', () => {
  expect(c.length).toBeGreaterThan(1600);
  expect(c.length).toBeLessThan(2400);
  expect(c.pointAt(c.length).y).toBeLessThan(c.pointAt(0).y);
  expect(countHairpins(c, 1 / 15)).toBeGreaterThanOrEqual(6);
});

test('箱根: 道が自分自身と重ならない（離れた区間が道幅の2倍以上離れている）', () => {
  expect(minSelfDistance(c, 60)).toBeGreaterThan(c.width * 2);
});
