import { test, expect } from 'vitest';
import * as THREE from 'three';
import { latLonToLocal } from '../src/course/geo.js';
import { buildCourse } from '../src/course/course.js';
import { terrainHeights } from '../src/view/terrain.js';
import { disposeGroup } from '../src/view/dispose.js';
import { loadProgress, saveCleared } from '../src/progress.js';
import akagi from '../src/course/data/akagi.json';

test('地形の高さ計算は速い（赤城で 300ms 未満）', () => {
  const c = buildCourse(latLonToLocal(akagi.points));
  const t0 = performance.now();
  const h = terrainHeights(c, []);
  expect(performance.now() - t0).toBeLessThan(300);
  // 道の真下は道より少し低い
  const p = c.pointAt(500);
  expect(h.heightAt(p.x, p.z)).toBeLessThan(p.y);
  expect(h.heightAt(p.x, p.z)).toBeGreaterThan(p.y - 2);
  // 道から遠い隅も含め、すべての点が有限（NaN や無限大で面が壊れない）
  expect(h.h.every(Number.isFinite)).toBe(true);
});

test('峠を切り替えるとき、木（InstancedMesh）も解放し、共有の材質は残す', () => {
  const g = new THREE.Group();
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
  let instDisposed = false;
  inst.addEventListener('dispose', () => { instDisposed = true; });
  const shared = new THREE.MeshBasicMaterial();
  shared.userData.shared = true;
  let sharedDisposed = false;
  shared.addEventListener('dispose', () => { sharedDisposed = true; });
  g.add(inst, new THREE.Mesh(new THREE.BoxGeometry(), shared));
  new THREE.Scene().add(g);
  disposeGroup(g);
  expect(instDisposed).toBe(true);
  expect(sharedDisposed).toBe(false);
  expect(g.parent).toBeNull();
});

const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
test('保存できなくても、その場では解放状況を覚えている', () => {
  let p = loadProgress(broken);
  p = saveCleared(broken, 'hakone', p);
  expect(p.cleared).toEqual(['hakone']);
  p = loadProgress(broken, p);
  expect(p.cleared).toEqual(['hakone']);
  p = saveCleared(broken, 'akagi', p);
  expect(p.cleared).toEqual(['hakone', 'akagi']);
});
