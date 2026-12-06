import { test, expect } from 'vitest';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';
import { createRunner, stepRunner } from '../src/sim/runner.js';
import { rivalInput, resetAi } from '../src/sim/ai.js';
import { COURSES } from '../src/courses.js';

function drive(course, animal, skill, abilities = {}) {
  resetAi();
  let st = createRunner(animal, 0, 0);
  let t = 0, bumps = 0, prev = 'run', mizo = 0, grab = 0;
  const dt = 1 / 60;
  while (!st.finished && t < 300) {
    st = stepRunner(st, rivalInput(st, course, skill, abilities), course, dt);
    if (st.mode === 'bump' && prev !== 'bump') bumps++;
    if (st.mode === 'mizo' && prev !== 'mizo') mizo++;
    if (st.mode === 'grab' && prev !== 'grab') grab++;
    prev = st.mode;
    t += dt;
  }
  return { t, bumps, mizo, grab, finished: st.finished };
}

for (const c of COURSES) {
  const course = buildCourse(latLonToLocal(c.data.points));
  test(`${c.id}: ${c.label}(AI)は 60〜120秒・壁5回以内でゴール、うまいコビトカバが勝てる`, () => {
    const r = drive(course, c.rival, c.skill, c.abilities);
    expect(r.finished).toBe(true);
    expect(r.t).toBeGreaterThan(60);
    expect(r.t).toBeLessThan(120);
    expect(r.bumps).toBeLessThanOrEqual(5);
    const hippo = drive(course, 'kobitokaba', 0.97, { mizo: true });
    expect(hippo.finished).toBe(true);
    expect(hippo.t).toBeLessThan(r.t);
    if (c.abilities.grab) expect(r.grab).toBeGreaterThan(0);
    if (c.abilities.mizo) expect(r.mizo).toBeGreaterThan(0);
  });
}
