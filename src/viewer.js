// 確認用: ?view=animals で2匹を並べる
import * as THREE from 'three';
import { loadAnimal, animateGait, MODEL_INFO } from './anim/rig.js';
import { attachEyes, updateEyes } from './anim/eyes.js';

export async function animalViewer({ renderer, scene, camera }) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ color: 0x3a3c42 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const p = new URLSearchParams(location.search);
  const mode = p.get('mode') || 'run';
  if (p.get('bright')) scene.add(new THREE.AmbientLight(0xffffff, 2.5));
  const views = [];
  const names = (p.get('animals') || 'kobitokaba,rhino').split(',');
  for (const [i, n] of names.entries()) {
    const v = await loadAnimal(n);
    v.root.position.set((names.length - 1) * 1.4 - i * 2.8, 0, 0);
    v.root.rotation.y = Number(p.get('rot') || 0.6);
    attachEyes(v, MODEL_INFO[n].eyeColor, { withLight: i === 0 });
    scene.add(v.root);
    views.push(v);
  }
  camera.position.set(Number(p.get('cx') || 3.5), Number(p.get('cy') || 2.2), Number(p.get('cz') || 5));
  camera.lookAt(0, 0.7, 0);
  const t0 = performance.now();
  (function loop(now) {
    const t = (now - t0) / 1000;
    for (const v of views) { animateGait(v, { speed: 14, mode, slip: 0.5, steer: 1 }, t); updateEyes(v); }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })(t0);
}
