import { test, expect } from 'vitest';
import hakone from '../src/course/data/hakone.json';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';
import { countHairpins, minSelfDistance } from './helpers.js';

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
