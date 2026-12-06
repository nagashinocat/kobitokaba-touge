import * as THREE from 'three';
import { createScene } from './view/scene.js';
import { buildRoadMesh } from './view/road.js';
import { buildCourse } from './course/course.js';
import { latLonToLocal } from './course/geo.js';
import { createRunner, stepRunner } from './sim/runner.js';
import { loadAnimal, animateGait, MODEL_INFO } from './anim/rig.js';
import { attachEyes, updateEyes } from './anim/eyes.js';
import { createControls } from './input/controls.js';
import { createHud } from './ui/hud.js';
import hakone from './course/data/hakone.json';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = createScene(canvas);
const { renderer, scene, camera } = ctx;

if (params.get('view') === 'animals') {
  import('./viewer.js').then((m) => m.animalViewer(ctx));
} else {
  start();
}

/** 走者の見た目を、コース上の状態に合わせて置く */
export function placeRunner(view, st, course) {
  const p = course.toWorld(st.s, st.lat);
  const t = course.tangentAt(st.s);
  const a = st.yaw + st.slip; // 体の向き（道に対して、左が正）
  const c = Math.cos(a), s = Math.sin(a);
  const dx = t.x * c + t.z * s, dz = -t.x * s + t.z * c;
  view.root.position.set(p.x, p.y, p.z);
  view.root.rotation.y = Math.atan2(dx, dz);
}

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
export function followCamera(st, course, dt, snap = false) {
  const back = 4.5, up = 2.0;
  const sb = Math.max(0, st.s - back);
  // ドリフトの横滑りの 40% だけカメラを外へ振る
  const p = course.toWorld(sb, st.lat * 0.7 - st.slip * 0.4 * back * 0.5);
  const target = new THREE.Vector3(p.x, p.y + up, p.z);
  const ahead = course.toWorld(Math.min(st.s + 8, course.length), st.lat * 0.5);
  const look = new THREE.Vector3(ahead.x, ahead.y + 0.6, ahead.z);
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  camPos.lerp(target, k);
  camLook.lerp(look, k);
  if (snap) { camPos.copy(target); camLook.copy(look); }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
}

async function start() {
  const course = buildCourse(latLonToLocal(hakone.points));
  scene.add(buildRoadMesh(course));
  const hud = createHud(document.getElementById('ui'));
  const controls = createControls(canvas);
  const player = await loadAnimal('kobitokaba');
  attachEyes(player, MODEL_INFO.kobitokaba.eyeColor, { withLight: true });
  scene.add(player.root);

  const game = { course, hud, controls, player, st: createRunner('kobitokaba', 2, 0), paused: false, running: false };
  window.__game = game; // デバッグ用

  addEventListener('resize', ctx.resize);
  addEventListener('orientationchange', () => setTimeout(ctx.resize, 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) game.paused = true; else { game.paused = false; last = performance.now(); } });

  placeRunner(player, game.st, course);
  followCamera(game.st, course, 0, true);
  game.running = !params.has('noauto');

  let last = performance.now();
  let prevMode = 'run';
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!game.paused && game.running) {
      const input = controls.read(now / 1000);
      hud.setBrace(input.brace);
      game.st = stepRunner(game.st, input, course, dt);
      if (game.st.mode !== prevMode && (game.st.mode === 'drift' || game.st.mode === 'mizo')) hud.trick(game.st.mode);
      prevMode = game.st.mode;
      game.input = input;
    }
    placeRunner(player, game.st, course);
    animateGait(player, { ...game.st, steer: game.input?.steer ?? 0 }, now / 1000);
    updateEyes(player);
    followCamera(game.st, course, dt);
    hud.setTop(`${Math.round(game.st.speed * 3.6)} km/h ・ 残り ${Math.round(course.length - game.st.s)} m`);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
