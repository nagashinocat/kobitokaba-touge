import { test, expect } from 'vitest';
import hakone from '../src/course/data/hakone.json';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';
import { createRunner, stepRunner } from '../src/sim/runner.js';
import { rivalInput } from '../src/sim/ai.js';

const course = buildCourse(latLonToLocal(hakone.points));

function drive(animal, skill) {
  let st = createRunner(animal, 0, 0);
  let t = 0, bumps = 0, prev = 'run';
  const dt = 1 / 60;
  while (!st.finished && t < 300) {
    st = stepRunner(st, rivalInput(st, course, skill), course, dt);
    if (st.mode === 'bump' && prev !== 'bump') bumps++;
    prev = st.mode;
    t += dt;
  }
  return { t, bumps, finished: st.finished };
}

test('サイ(AI)は箱根を 60〜120秒、壁5回以内でゴール', () => {
  const r = drive('rhino', 0.85);
  expect(r.finished).toBe(true);
  expect(r.t).toBeGreaterThan(60);
  expect(r.t).toBeLessThan(120);
  expect(r.bumps).toBeLessThanOrEqual(5);
});

test('うまく走ったコビトカバはサイ(skill 0.85)より速い（勝てるバランス）', () => {
  const rhino = drive('rhino', 0.85);
  const hippo = drive('kobitokaba', 1.0);
  expect(hippo.finished).toBe(true);
  expect(hippo.t).toBeLessThan(rhino.t);
});
