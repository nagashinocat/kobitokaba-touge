import { test, expect } from 'vitest';
import { classifyBones } from '../src/anim/rig.js';
import hippo from './fixtures/hippo-bones.json';
import rhino from './fixtures/rhino-bones.json';

test.each([
  ['コビトカバ', hippo, { fl: 'Bone_031', fr: 'Bone_026', bl: 'Bone_017', br: 'Bone_012' }, 'Bone_019'],
  ['サイ', rhino, { fl: 'Bone_033', fr: 'Bone_028', bl: 'Bone_020', br: 'Bone_006' }, 'Bone_022'],
])('%s: 脚4本・頭・向きが判定できる', (_, f, legRoots, head) => {
  const r = classifyBones(f.bones, f.bbox);
  for (const k of ['fl', 'fr', 'bl', 'br']) {
    expect(r.legs[k].length).toBeGreaterThanOrEqual(3);
    expect(r.legs[k][0]).toBe(legRoots[k]); // 鎖の根元
  }
  expect(r.head).toBe(head);
  expect(r.forward).toBe(1);
});

test('サイのしっぽ（地面に届かない鎖）は脚にならない', () => {
  const r = classifyBones(rhino.bones, rhino.bbox);
  const all = Object.values(r.legs).flat();
  expect(all).not.toContain('Bone_010');
  expect(all).not.toContain('Bone_015');
});
