import { test, expect } from 'vitest';
import { classifyBones } from '../src/anim/rig.js';
import hippo from './fixtures/hippo-bones.json';
import rhino from './fixtures/rhino-bones.json';
import kaba from './fixtures/kaba-bones.json';
import gorilla from './fixtures/gorilla-bones.json';
import giraffe from './fixtures/giraffe-bones.json';
import panda from './fixtures/panda-bones.json';

test.each([
  ['コビトカバ', hippo, { fl: 'Bone_031', fr: 'Bone_026', bl: 'Bone_017', br: 'Bone_012' }, 'Bone_019'],
  ['サイ', rhino, { fl: 'Bone_033', fr: 'Bone_028', bl: 'Bone_020', br: 'Bone_006' }, 'Bone_022'],
  ['カバ', kaba, { fl: 'Bone_032', fr: 'Bone_039', bl: 'Bone_022', br: 'Bone_015' }, 'Bone_024'],
  ['ゴリラ（指が枝分かれした足）', gorilla, { fl: 'Bone_026', fr: 'Bone_021', bl: 'Bone_009', br: 'Bone_013' }, 'Bone_015'],
  ['キリン（脚の付け根が体の中心）', giraffe, { fl: 'Bone_038', fr: 'Bone_032', bl: 'Bone_021', br: 'Bone_015' }, 'Bone_023'],
  ['パンダ（人型の骨組み）', panda, { fl: 'mixamorig:LeftShoulder', fr: 'mixamorig:RightShoulder', bl: 'mixamorig:LeftUpLeg', br: 'mixamorig:RightUpLeg' }, 'mixamorig:Head'],
])('%s: 脚4本・頭・向きが判定できる', (_, f, legRoots, head) => {
  const r = classifyBones(f.bones, f.bbox);
  for (const k of ['fl', 'fr', 'bl', 'br']) {
    expect(r.legs[k].length).toBeGreaterThanOrEqual(3);
    expect(r.legs[k].length).toBeLessThanOrEqual(6);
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

test('パンダ: 読み込み時に骨の名前から「:」が消えても（three.js の仕様）人型と分かる', () => {
  const ren = (n) => n && n.replace(':', '');
  const bones = panda.bones.map((b) => ({ ...b, name: ren(b.name), parent: ren(b.parent) }));
  const r = classifyBones(bones, panda.bbox);
  expect(r.head).toBe('mixamorigHead');
  expect(r.legs.bl[0]).toBe('mixamorigLeftUpLeg');
  expect(r.legs.fr[0]).toBe('mixamorigRightShoulder');
});

test.each([
  ['コビトカバ', hippo, 'Bone_002'], ['サイ', rhino, 'Bone_010'], ['キリン', giraffe, 'Bone_005'], ['パンダ', panda, 'Bone_002'],
])('%s: しっぽの先が分かる（テールランプ用）', (_, f, tip) => {
  expect(classifyBones(f.bones, f.bbox).tail).toBe(tip);
});
test('ゴリラ（しっぽなし）は tail が null', () => {
  expect(classifyBones(gorilla.bones, gorilla.bbox).tail).toBeNull();
});
