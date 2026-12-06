import { test, expect } from 'vitest';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';
import { countHairpins, minSelfDistance } from './helpers.js';
import akagi from '../src/course/data/akagi.json';
import irohazaka from '../src/course/data/irohazaka.json';
import usui from '../src/course/data/usui.json';
import haruna from '../src/course/data/haruna.json';

const C = Object.fromEntries(Object.entries({ akagi, irohazaka, usui, haruna }).map(([k, d]) => [k, buildCourse(latLonToLocal(d.points))]));

test.each(Object.keys(C))('%s: 1600〜2400m・下り・重ならない', (k) => {
  const c = C[k];
  expect(c.length).toBeGreaterThan(1600);
  expect(c.length).toBeLessThan(2400);
  expect(c.pointAt(c.length).y).toBeLessThan(c.pointAt(0).y);
  expect(minSelfDistance(c, 60)).toBeGreaterThan(c.width * 2);
});

test('いろは坂: ヘアピン10個以上', () => {
  expect(countHairpins(C.irohazaka, 1 / 15)).toBeGreaterThanOrEqual(10);
});
test('碓氷峠: カーブ区間(|k|>1/40)が20以上', () => {
  expect(countHairpins(C.usui, 1 / 40)).toBeGreaterThanOrEqual(20);
});
test('榛名山: ヘアピン5個以上', () => {
  expect(countHairpins(C.haruna, 1 / 15)).toBeGreaterThanOrEqual(5);
});
test('赤城山: ヘアピン3個以上、半径40m以上(|k|<1/40)の区間が40%以上', () => {
  const c = C.akagi;
  expect(countHairpins(c, 1 / 15)).toBeGreaterThanOrEqual(3);
  let fast = 0;
  for (let s = 0; s < c.length; s++) if (Math.abs(c.curvatureAt(s)) < 1 / 40) fast++;
  expect(fast / c.length).toBeGreaterThan(0.4);
});
